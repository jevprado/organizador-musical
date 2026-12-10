import { cacheLife } from "next/cache";
import type { RawTag } from "../types";
import { fetchJson, UpstreamError } from "./http";

/** https://www.last.fm/api — chave gratuita em https://www.last.fm/api/account/create */
const API = "https://ws.audioscrobbler.com/2.0/";

/** Códigos do Last.fm que significam "não encontrado", e não falha. */
const NOT_FOUND_CODES = new Set([6, 7]);

type TopTagsResponse = {
  toptags?: { tag?: { name: string; count: number | string }[] };
  error?: number;
  message?: string;
};

export function hasLastfmKey(): boolean {
  return Boolean(process.env.LASTFM_API_KEY);
}

async function getTopTags(params: Record<string, string>): Promise<RawTag[]> {
  const apiKey = process.env.LASTFM_API_KEY;
  if (!apiKey) return [];

  const url = new URL(API);
  for (const [k, v] of Object.entries({ ...params, autocorrect: "1", format: "json", api_key: apiKey })) {
    url.searchParams.set(k, v);
  }

  const body = await fetchJson<TopTagsResponse>("Last.fm", url.toString());
  if (body.error) {
    if (NOT_FOUND_CODES.has(body.error)) return [];
    throw new UpstreamError("Last.fm", body.message ?? `erro ${body.error}`);
  }
  return (body.toptags?.tag ?? []).map((t) => ({ name: t.name, count: Number(t.count) || 0 }));
}

/** Tags que os usuários do Last.fm deram para a música. */
export async function getTrackTags(artist: string, track: string): Promise<RawTag[]> {
  "use cache";
  cacheLife("days");
  return getTopTags({ method: "track.gettoptags", artist, track });
}

/** Tags do artista: mais estáveis, usadas para completar músicas com poucas tags. */
export async function getArtistTags(artist: string): Promise<RawTag[]> {
  "use cache";
  cacheLife("days");
  return getTopTags({ method: "artist.gettoptags", artist });
}
