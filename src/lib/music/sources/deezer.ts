import { cacheLife } from "next/cache";
import { normalizeName } from "../genres";
import type { TrackHint, TrackInfo } from "../types";
import { fetchJson, UpstreamError } from "./http";

/** API pública do Deezer: não precisa de chave. https://developers.deezer.com/api */
const API = "https://api.deezer.com";

type DeezerTrack = {
  id: number;
  title: string;
  link: string;
  isrc?: string;
  preview?: string;
  artist: { name: string };
  album: { id: number; title: string; cover_medium?: string; cover_big?: string };
};

type DeezerError = { error?: { code: number; message: string } };

function toTrackInfo(t: DeezerTrack): TrackInfo {
  return {
    title: t.title,
    artist: t.artist.name,
    album: t.album.title,
    coverUrl: t.album.cover_big ?? t.album.cover_medium,
    previewUrl: t.preview || undefined,
    deezerUrl: t.link,
    deezerAlbumId: t.album.id,
    isrc: t.isrc || undefined,
  };
}

/** Deezer responde HTTP 200 mesmo com erro; "no data" (800) significa não encontrado. */
function checkError(body: DeezerError): "not-found" | null {
  if (!body.error) return null;
  if (body.error.code === 800) return "not-found";
  throw new UpstreamError("Deezer", body.error.message);
}

export async function getDeezerTrack(id: string): Promise<TrackInfo | null> {
  "use cache";
  cacheLife("days");
  const body = await fetchJson<DeezerTrack & DeezerError>("Deezer", `${API}/track/${encodeURIComponent(id)}`);
  if (checkError(body)) return null;
  return toTrackInfo(body);
}

/**
 * Busca a faixa "canônica" no Deezer. Quando sabemos o artista, prioriza o
 * resultado cujo artista bate com ele (evita covers e versões karaokê).
 */
export async function searchDeezerTrack(query: string, artistHint?: string): Promise<TrackInfo | null> {
  "use cache";
  cacheLife("days");
  const body = await fetchJson<{ data?: DeezerTrack[] } & DeezerError>(
    "Deezer",
    `${API}/search?limit=10&q=${encodeURIComponent(query)}`,
  );
  if (checkError(body)) return null;
  const results = body.data ?? [];
  if (results.length === 0) return null;

  if (artistHint) {
    const hint = normalizeName(artistHint);
    const match = results.find((t) => {
      const name = normalizeName(t.artist.name);
      return name === hint || name.includes(hint) || hint.includes(name);
    });
    if (match) return toTrackInfo(match);
  }
  return toTrackInfo(results[0]);
}

export function hintQuery(hint: TrackHint): string {
  return [hint.artist, hint.title].filter(Boolean).join(" ");
}

/** Gêneros do álbum no Deezer: poucos e genéricos, usados só como reserva. */
export async function getDeezerAlbumGenres(albumId: number): Promise<string[]> {
  "use cache";
  cacheLife("days");
  const body = await fetchJson<{ genres?: { data: { name: string }[] } } & DeezerError>(
    "Deezer",
    `${API}/album/${albumId}`,
  );
  if (checkError(body)) return [];
  return body.genres?.data.map((g) => g.name) ?? [];
}
