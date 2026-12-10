import type { ParsedInput } from "./types";

const SHORT_LINK_HOSTS = new Set([
  "spotify.link",
  "spotify.app.link",
  "link.deezer.com",
  "deezer.page.link",
]);

/**
 * Classifica a entrada: link de Spotify/YouTube/Deezer ou texto livre.
 * Função pura (sem rede), para ser fácil de testar.
 */
export function parseInput(raw: string): ParsedInput {
  const input = raw.trim();

  const spotifyUri = input.match(/^spotify:track:([A-Za-z0-9]{22})$/);
  if (spotifyUri) return { kind: "spotify", trackId: spotifyUri[1] };

  const url = toUrl(input);
  if (!url) return parseText(input);

  const host = url.hostname.replace(/^www\./, "").toLowerCase();

  if (SHORT_LINK_HOSTS.has(host)) return { kind: "short-link", url: url.toString() };

  if (host === "open.spotify.com" || host === "play.spotify.com") {
    // Aceita /track/ID e /intl-pt/track/ID
    const match = url.pathname.match(/\/(track|album|playlist|artist|episode)\/([A-Za-z0-9]{22})/);
    if (!match) return { kind: "unsupported", reason: "Link do Spotify não reconhecido." };
    if (match[1] !== "track") {
      return {
        kind: "unsupported",
        reason: "Por enquanto só links de música (faixa) são suportados, não álbuns ou playlists.",
      };
    }
    return { kind: "spotify", trackId: match[2] };
  }

  if (host === "youtu.be") {
    const id = url.pathname.slice(1).split("/")[0];
    return isYoutubeId(id) ? { kind: "youtube", videoId: id } : invalidYoutube();
  }

  if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
    const fromQuery = url.searchParams.get("v");
    if (fromQuery && isYoutubeId(fromQuery)) return { kind: "youtube", videoId: fromQuery };
    const fromPath = url.pathname.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})/);
    if (fromPath) return { kind: "youtube", videoId: fromPath[1] };
    return invalidYoutube();
  }

  if (host === "deezer.com") {
    // Aceita /track/ID e /br/track/ID
    const match = url.pathname.match(/\/(track|album|playlist|artist)\/(\d+)/);
    if (!match) return { kind: "unsupported", reason: "Link do Deezer não reconhecido." };
    if (match[1] !== "track") {
      return {
        kind: "unsupported",
        reason: "Por enquanto só links de música (faixa) são suportados, não álbuns ou playlists.",
      };
    }
    return { kind: "deezer", trackId: match[2] };
  }

  return {
    kind: "unsupported",
    reason: "Links suportados: Spotify, YouTube e Deezer. Você também pode digitar o nome da música.",
  };
}

/** Separa "Artista - Música" quando o usuário usa um traço como divisor. */
function parseText(input: string): ParsedInput {
  const parts = splitArtistTitle(input);
  if (parts) return { kind: "text", query: input, artist: parts.artist, title: parts.title };
  return { kind: "text", query: input };
}

export function splitArtistTitle(text: string): { artist: string; title: string } | null {
  const match = text.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (!match) return null;
  const artist = match[1].trim();
  const title = match[2].trim();
  return artist && title ? { artist, title } : null;
}

function toUrl(input: string): URL | null {
  const looksLikeUrl = /^https?:\/\//i.test(input) || /^[\w-]+(\.[\w-]+)+\/\S*/.test(input);
  if (!looksLikeUrl || /\s/.test(input)) return null;
  try {
    return new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
  } catch {
    return null;
  }
}

function isYoutubeId(id: string | undefined): id is string {
  return !!id && /^[A-Za-z0-9_-]{11}$/.test(id);
}

function invalidYoutube(): ParsedInput {
  return { kind: "unsupported", reason: "Link do YouTube não reconhecido." };
}
