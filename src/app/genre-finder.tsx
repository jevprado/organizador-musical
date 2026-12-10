"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import type { AnalysisResponse } from "@/lib/music/types";

const EXAMPLES = [
  "Tim Maia - Azul da Cor do Mar",
  "Daft Punk - Get Lucky",
  "https://www.youtube.com/watch?v=fJ9rUzIMcZQ",
  "https://open.spotify.com/track/70LcF31zb1H0PyJoS1Sx1r",
];

const SOURCE_LABEL = {
  lastfm: "Tags da comunidade Last.fm (música + artista)",
  musicbrainz: "Gêneros votados pela comunidade MusicBrainz (música + artista)",
  deezer: "Gênero do álbum no Deezer",
  none: "",
} as const;

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; data: AnalysisResponse };

export function GenreFinder() {
  const [query, setQuery] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });

  async function run(value: string) {
    const q = value.trim();
    if (!q) return;
    setState({ status: "loading" });
    try {
      const res = await fetch(`/api/analyze?q=${encodeURIComponent(q)}`);
      setState({ status: "done", data: (await res.json()) as AnalysisResponse });
    } catch {
      setState({
        status: "done",
        data: { ok: false, code: "UPSTREAM", message: "Sem conexão com o servidor. Tente novamente." },
      });
    }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    run(query);
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="q" className="sr-only">
          Nome da música ou link
        </label>
        <input
          id="q"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Artista - Música, ou um link do Spotify, YouTube ou Deezer"
          autoComplete="off"
          className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-base text-white placeholder:text-zinc-500 outline-none transition focus:border-violet-400/60 focus:bg-white/10"
        />
        <button
          type="submit"
          disabled={state.status === "loading" || !query.trim()}
          className="rounded-xl bg-violet-500 px-6 py-3 font-medium text-white transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {state.status === "loading" ? "Analisando…" : "Descobrir estilo"}
        </button>
      </form>

      {state.status === "idle" && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-400">
          <span>Experimente:</span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => {
                setQuery(ex);
                run(ex);
              }}
              className="max-w-full truncate rounded-full border border-white/10 px-3 py-1 transition hover:border-violet-400/60 hover:text-white"
            >
              {ex.startsWith("http") ? new URL(ex).hostname.replace("www.", "") + " (link)" : ex}
            </button>
          ))}
        </div>
      )}

      {state.status === "loading" && <ResultSkeleton />}
      {state.status === "done" && <Result data={state.data} />}
    </div>
  );
}

function Result({ data }: { data: AnalysisResponse }) {
  if (!data.ok) {
    return (
      <div role="alert" className="rounded-2xl border border-red-400/20 bg-red-500/10 p-5 text-red-200">
        {data.message}
      </div>
    );
  }

  const { track, genres, source, warnings } = data;
  const [primary, ...others] = genres;

  return (
    <section className="flex flex-col gap-6 rounded-2xl border border-white/10 bg-white/5 p-5 sm:p-6">
      <div className="flex items-center gap-4">
        {track.coverUrl ? (
          <Image
            src={track.coverUrl}
            alt={track.album ? `Capa de ${track.album}` : ""}
            width={96}
            height={96}
            className="size-20 shrink-0 rounded-lg object-cover sm:size-24"
          />
        ) : (
          <div className="flex size-20 shrink-0 items-center justify-center rounded-lg bg-white/10 text-3xl sm:size-24">
            ♪
          </div>
        )}
        <div className="min-w-0">
          <h2 className="truncate text-xl font-semibold text-white">{track.title}</h2>
          <p className="truncate text-zinc-300">{track.artist}</p>
          {track.album && <p className="truncate text-sm text-zinc-500">{track.album}</p>}
        </div>
      </div>

      {track.previewUrl && (
        // Prévia de 30s fornecida pelo Deezer.
        <audio controls preload="none" src={track.previewUrl} className="w-full">
          <track kind="captions" />
        </audio>
      )}

      <div>
        <p className="text-sm uppercase tracking-wider text-zinc-400">Estilo principal</p>
        <p className="mt-1 text-3xl font-bold text-violet-300">{primary.label}</p>
      </div>

      <ul className="flex flex-col gap-3">
        {[primary, ...others].map((g) => (
          <li key={g.key} className="flex flex-col gap-1">
            <div className="flex justify-between text-sm">
              <span className="text-zinc-200">{g.label}</span>
              <span className="tabular-nums text-zinc-400">{g.share}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-violet-400" style={{ width: `${g.share}%` }} />
            </div>
          </li>
        ))}
      </ul>

      <footer className="flex flex-col gap-1 text-xs text-zinc-500">
        {source !== "none" && <p>Fonte: {SOURCE_LABEL[source]}</p>}
        {warnings.map((w) => (
          <p key={w} className="text-amber-300/80">
            {w}
          </p>
        ))}
        {track.deezerUrl && (
          <a href={track.deezerUrl} target="_blank" rel="noreferrer" className="w-fit underline hover:text-zinc-300">
            Abrir no Deezer
          </a>
        )}
      </footer>
    </section>
  );
}

function ResultSkeleton() {
  return (
    <div aria-hidden className="flex animate-pulse flex-col gap-5 rounded-2xl border border-white/10 bg-white/5 p-6">
      <div className="flex items-center gap-4">
        <div className="size-24 rounded-lg bg-white/10" />
        <div className="flex flex-1 flex-col gap-2">
          <div className="h-5 w-1/2 rounded bg-white/10" />
          <div className="h-4 w-1/3 rounded bg-white/10" />
        </div>
      </div>
      <div className="h-8 w-1/3 rounded bg-white/10" />
      <div className="h-2 w-full rounded bg-white/10" />
      <div className="h-2 w-2/3 rounded bg-white/10" />
    </div>
  );
}
