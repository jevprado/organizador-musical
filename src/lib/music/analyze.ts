import { stripFeaturing } from "./clean-title";
import { equalGenres, rankGenres } from "./genres";
import { parseInput } from "./parse-input";
import { getDeezerAlbumGenres, getDeezerTrack, hintQuery, searchDeezerTrack } from "./sources/deezer";
import { getArtistTags, getTrackTags, hasLastfmKey } from "./sources/lastfm";
import { getMusicBrainzGenres } from "./sources/musicbrainz";
import { getSpotifyHint, getYoutubeHint, resolveShortLink } from "./sources/links";
import type { AnalysisResponse, GenreScore, GenreSource, ParsedInput, TrackHint, TrackInfo } from "./types";

const MAX_INPUT_LENGTH = 500;

/**
 * Fluxo completo: entrada → artista/título → faixa canônica (Deezer) → gêneros
 * (MusicBrainz, ou Last.fm se houver chave; gênero do álbum no Deezer como reserva).
 */
export async function analyze(rawInput: string): Promise<AnalysisResponse> {
  const input = rawInput.trim().slice(0, MAX_INPUT_LENGTH);
  if (!input) return fail("EMPTY_INPUT", "Digite o nome de uma música ou cole um link.");

  try {
    const track = await resolveTrack(parseInput(input));
    if ("error" in track) return track.error;

    const { genres, source, warnings } = await findGenres(track);
    if (genres.length === 0) {
      return fail("NOT_FOUND", `Encontrei "${track.title}" de ${track.artist}, mas sem informação de gênero.`);
    }
    return { ok: true, track, genres, source, warnings };
  } catch (err) {
    // Erros que saem de funções 'use cache' são reconstruídos (perdem classe e, em produção, a
    // mensagem), então aqui só registramos e devolvemos uma mensagem genérica.
    console.error("[analyze]", err);
    return fail("UPSTREAM", "Não foi possível consultar os serviços de música agora. Tente novamente em instantes.");
  }
}

type Resolved = TrackInfo | { error: AnalysisResponse };

async function resolveTrack(parsed: ParsedInput, depth = 0): Promise<Resolved> {
  switch (parsed.kind) {
    case "unsupported":
      return { error: fail("UNSUPPORTED", parsed.reason) };

    case "short-link": {
      const finalUrl = depth === 0 ? await resolveShortLink(parsed.url) : null;
      const next = finalUrl ? parseInput(finalUrl) : null;
      if (!next || next.kind === "short-link") {
        return { error: fail("UNSUPPORTED", "Não consegui abrir esse link curto. Tente o link completo.") };
      }
      return resolveTrack(next, depth + 1);
    }

    case "deezer": {
      const track = await getDeezerTrack(parsed.trackId);
      return track ?? { error: fail("NOT_FOUND", "Essa música não existe no Deezer.") };
    }

    case "spotify":
      return fromHint(await getSpotifyHint(parsed.trackId), "Não consegui ler essa música no Spotify.");

    case "youtube":
      return fromHint(await getYoutubeHint(parsed.videoId), "Não consegui ler esse vídeo do YouTube.");

    case "text": {
      const hint: TrackHint = parsed.title
        ? { artist: parsed.artist, title: parsed.title }
        : { title: parsed.query };
      const track = await searchDeezerTrack(hintQuery(hint), hint.artist);
      if (track) return track;
      if (hint.artist) return { title: hint.title, artist: hint.artist };
      return { error: fail("NOT_FOUND", `Não encontrei nenhuma música para "${parsed.query}".`) };
    }
  }
}

/** Com artista e título em mãos, busca a versão canônica no Deezer (capa, álbum, prévia). */
async function fromHint(hint: TrackHint | null, notFoundMessage: string): Promise<Resolved> {
  if (!hint) return { error: fail("NOT_FOUND", notFoundMessage) };
  const searchHint = { ...hint, title: stripFeaturing(hint.title) };
  const track = await searchDeezerTrack(hintQuery(searchHint), hint.artist);
  if (track) return track;
  // Sem Deezer, seguimos só com o que o link informou.
  if (hint.artist) return { title: hint.title, artist: hint.artist };
  return { error: fail("NOT_FOUND", notFoundMessage) };
}

type GenreLookup = { genres: GenreScore[]; source: GenreSource; warnings: string[] };

/** Tenta as fontes da mais rica para a mais genérica, parando na primeira com resultado. */
async function findGenres(track: TrackInfo): Promise<GenreLookup> {
  const title = stripFeaturing(track.title);
  const warnings: string[] = [];

  // Last.fm é opcional: desde dez/2026 a API exige assinatura Pro.
  if (hasLastfmKey()) {
    try {
      const [trackTags, artistTags] = await Promise.all([
        getTrackTags(track.artist, title),
        getArtistTags(track.artist),
      ]);
      const genres = rankGenres([
        { tags: trackTags, weight: 1 },
        { tags: artistTags, weight: 0.5 },
      ]);
      if (genres.length > 0) return { genres, source: "lastfm", warnings };
    } catch (err) {
      console.error("[analyze] Last.fm", err);
    }
  }

  try {
    const mb = await getMusicBrainzGenres(track.artist, title, track.isrc);
    const genres = rankGenres([
      { tags: mb.recording, weight: 1, trusted: true },
      { tags: mb.artist, weight: 0.5, trusted: true },
    ]);
    if (genres.length > 0) return { genres, source: "musicbrainz", warnings };
    warnings.push("O MusicBrainz ainda não tem gêneros para essa música; usando o gênero do álbum no Deezer.");
  } catch (err) {
    // Falhas não ficam no cache: a próxima busca tenta o MusicBrainz de novo.
    console.error("[analyze] MusicBrainz", err);
    warnings.push("O MusicBrainz está sobrecarregado agora; usando o gênero do álbum no Deezer (mais genérico).");
  }

  if (track.deezerAlbumId) {
    const genres = equalGenres(await getDeezerAlbumGenres(track.deezerAlbumId));
    if (genres.length > 0) return { genres, source: "deezer", warnings };
  }
  return { genres: [], source: "none", warnings };
}

function fail(code: Extract<AnalysisResponse, { ok: false }>["code"], message: string): AnalysisResponse {
  return { ok: false, code, message };
}
