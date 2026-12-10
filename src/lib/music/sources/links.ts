import { cacheLife } from "next/cache";
import { hintFromVideo } from "../clean-title";
import type { TrackHint } from "../types";
import { fetchOrNull } from "./http";

/** YouTube: o oEmbed público devolve título do vídeo e nome do canal, sem chave. */
export async function getYoutubeHint(videoId: string): Promise<TrackHint | null> {
  "use cache";
  cacheLife("days");
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const res = await fetchOrNull(
    "YouTube",
    `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl)}`,
  );
  if (!res) return null;
  const data = (await res.json()) as { title: string; author_name: string };
  return hintFromVideo(data.title, data.author_name);
}

/**
 * Spotify: a página pública da faixa traz título e artista em meta tags, o que
 * evita depender da Web API (que exige credenciais e tem cota restrita).
 */
export async function getSpotifyHint(trackId: string): Promise<TrackHint | null> {
  "use cache";
  cacheLife("days");
  const res = await fetchOrNull("Spotify", `https://open.spotify.com/track/${trackId}`, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; organizador-musical/0.1)" },
  });
  if (!res) return null;
  const html = await res.text();

  const title = readMeta(html, "og:title");
  if (!title) return null;
  // "music:musician_description" = "Radiohead"; og:description = "Radiohead · Pablo Honey · Song · 1993"
  const artist =
    readMeta(html, "music:musician_description") ?? readMeta(html, "og:description")?.split(" · ")[0];
  return { title, artist: artist || undefined };
}

/** Segue o redirecionamento de links curtos (spotify.link, link.deezer.com) e devolve a URL final. */
export async function resolveShortLink(url: string): Promise<string | null> {
  "use cache";
  cacheLife("days");
  const res = await fetchOrNull("Link", url, { redirect: "follow" });
  return res?.url ?? null;
}

function readMeta(html: string, name: string): string | undefined {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`<meta[^>]+(?:property|name)="${escaped}"[^>]+content="([^"]*)"`, "i");
  const value = html.match(re)?.[1];
  return value ? decodeEntities(value).trim() : undefined;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)));
}
