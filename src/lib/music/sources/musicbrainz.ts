import { cacheLife } from "next/cache";
import { normalizeName } from "../genres";
import type { RawTag } from "../types";
import { UpstreamError } from "./http";

/**
 * MusicBrainz: base aberta, gratuita e sem chave. https://musicbrainz.org/doc/MusicBrainz_API
 * Regras de uso: no máximo 1 requisição/segundo por IP e um User-Agent que identifique o app.
 */
const API = "https://musicbrainz.org/ws/2";
const MIN_INTERVAL_MS = 1100;
const MAX_ATTEMPTS = 3;
const TIMEOUT_MS = 8000;

function userAgent(): string {
  // O MusicBrainz pede um contato (URL ou email) no User-Agent; configure em produção.
  const contact = process.env.MUSICBRAINZ_CONTACT?.trim();
  return `organizador-musical/0.1${contact ? ` ( ${contact} )` : ""}`;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Fila simples: garante o intervalo mínimo entre requisições deste processo. */
let nextSlot = 0;
async function waitForSlot(): Promise<void> {
  const now = Date.now();
  const slot = Math.max(now, nextSlot);
  nextSlot = slot + MIN_INTERVAL_MS;
  if (slot > now) await sleep(slot - now);
}

/**
 * GET na API com fila e novas tentativas: o MusicBrainz responde 503
 * ("server is busy") com frequência, mesmo respeitando o limite.
 * Devolve null em 404 (não encontrado).
 */
async function mbGet<T>(path: string, params: Record<string, string> = {}): Promise<T | null> {
  const url = new URL(`${API}/${path}`);
  for (const [k, v] of Object.entries({ ...params, fmt: "json" })) url.searchParams.set(k, v);

  for (let attempt = 1; ; attempt++) {
    await waitForSlot();
    let res: Response;
    try {
      res = await fetch(url, {
        headers: { "User-Agent": userAgent(), Accept: "application/json" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      if (attempt < MAX_ATTEMPTS) continue;
      throw new UpstreamError("MusicBrainz", err instanceof Error ? err.message : "falha de rede");
    }
    if (res.ok) return (await res.json()) as T;
    if (res.status === 404) return null;
    if ((res.status === 503 || res.status === 429) && attempt < MAX_ATTEMPTS) {
      await sleep(attempt * 1500);
      continue;
    }
    throw new UpstreamError("MusicBrainz", `HTTP ${res.status}`);
  }
}

type MbGenre = { name: string; count: number };
type MbArtistCredit = { name: string; artist: { id: string; name: string } };
type MbRecording = { id: string; title: string; score?: number; "artist-credit"?: MbArtistCredit[] };
type MbArtist = { id: string; name: string; score?: number };

export type MusicBrainzGenres = {
  recording: RawTag[];
  artist: RawTag[];
};

const toTags = (genres: MbGenre[] | undefined): RawTag[] =>
  (genres ?? []).map((g) => ({ name: g.name, count: g.count }));

/** Escapa caracteres especiais da sintaxe de busca (Lucene) do MusicBrainz. */
function lucene(value: string): string {
  return `"${value.replace(/[\\"]/g, "\\$&")}"`;
}

/**
 * Gêneros curados pela comunidade do MusicBrainz para a música e o artista.
 * Usa o ISRC (código único da gravação, vindo do Deezer) quando existe; senão busca por nome.
 * Lança erro se o MusicBrainz estiver fora do ar, para não guardar a falha no cache.
 */
export async function getMusicBrainzGenres(
  artist: string,
  title: string,
  isrc?: string,
): Promise<MusicBrainzGenres> {
  "use cache";
  cacheLife("days");

  const recording = await findRecording(artist, title, isrc);
  const artistId = recording?.["artist-credit"]?.[0]?.artist.id ?? (await findArtistId(artist));

  const recordingGenres = recording
    ? toTags((await mbGet<{ genres?: MbGenre[] }>(`recording/${recording.id}`, { inc: "genres" }))?.genres)
    : [];
  const artistGenres = artistId
    ? toTags((await mbGet<{ genres?: MbGenre[] }>(`artist/${artistId}`, { inc: "genres" }))?.genres)
    : [];

  return { recording: recordingGenres, artist: artistGenres };
}

async function findRecording(artist: string, title: string, isrc?: string): Promise<MbRecording | null> {
  if (isrc) {
    const byIsrc = await searchRecordings(`isrc:${isrc.replace(/[^A-Za-z0-9]/g, "")}`);
    // O ISRC identifica a gravação exata; confere o artista só para desempatar.
    if (byIsrc.length > 0) return pickByArtist(byIsrc, artist) ?? byIsrc[0];
  }
  const byName = await searchRecordings(`recording:${lucene(title)} AND artist:${lucene(artist)}`);
  // Na busca por nome, exige o mesmo artista: evita pegar um cover com o mesmo título.
  return pickByArtist(byName, artist);
}

async function searchRecordings(query: string): Promise<MbRecording[]> {
  const data = await mbGet<{ recordings?: MbRecording[] }>("recording", { query, limit: "5" });
  return data?.recordings ?? [];
}

function pickByArtist(recordings: MbRecording[], artist: string): MbRecording | null {
  const wanted = normalizeName(artist);
  return (
    recordings.find((r) => (r["artist-credit"] ?? []).some((c) => normalizeName(c.artist.name) === wanted)) ??
    null
  );
}

async function findArtistId(artist: string): Promise<string | null> {
  const data = await mbGet<{ artists?: MbArtist[] }>("artist", { query: `artist:${lucene(artist)}`, limit: "5" });
  const wanted = normalizeName(artist);
  return data?.artists?.find((a) => normalizeName(a.name) === wanted)?.id ?? null;
}
