import { splitArtistTitle } from "./parse-input";
import type { TrackHint } from "./types";

/** Palavras que indicam "ruído" em títulos de vídeo: (Official Video), [Clipe Oficial], etc. */
const NOISE =
  /\b(official|oficial|video|vídeo|clipe|clip|audio|áudio|lyrics?|letra|visualizer|hd|hq|4k|remaster(ed)?|mv|m\/v|ao vivo|live|legendado|tradução)\b/i;

/** Remove trechos entre parênteses/colchetes que contenham ruído e sufixos após "|". */
export function cleanVideoTitle(title: string): string {
  return title
    .replace(/[([{【]([^)\]}】]*)[)\]}】]/g, (whole, inner: string) => (NOISE.test(inner) ? "" : whole))
    .replace(/\s*[|｜].*$/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** "Radiohead - Topic" / "RadioheadVEVO" / "Radiohead Oficial" → "Radiohead" */
export function cleanChannelName(channel: string): string {
  return channel
    .replace(/\s*-\s*Topic$/i, "")
    .replace(/VEVO$/i, "")
    .replace(/\s+(official|oficial)$/i, "")
    .trim();
}

/** Remove participações do título, que atrapalham a busca: "Song (feat. X)" → "Song" */
export function stripFeaturing(title: string): string {
  return title
    .replace(/\s*[([](feat\.?|ft\.?|featuring|part\.?|participação)\s[^)\]]*[)\]]/gi, "")
    .replace(/\s+(feat\.?|ft\.?|featuring)\s.+$/i, "")
    .trim();
}

/** Transforma título + canal de um vídeo em artista e música. */
export function hintFromVideo(title: string, channel: string): TrackHint {
  const cleaned = cleanVideoTitle(title);
  const split = splitArtistTitle(cleaned);
  if (split) return { artist: split.artist, title: stripFeaturing(split.title) };
  return { artist: cleanChannelName(channel) || undefined, title: stripFeaturing(cleaned) };
}
