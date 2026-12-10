import { GenreFinder } from "./genre-finder";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-4 py-16 sm:py-24">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-medium uppercase tracking-widest text-violet-300">Organizador Musical</p>
        <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">Qual é o estilo dessa música?</h1>
        <p className="text-lg text-zinc-400">
          Digite o nome ou cole um link do Spotify, YouTube ou Deezer, e veja o estilo e os subgêneros da
          música.
        </p>
      </header>
      <GenreFinder />
    </main>
  );
}
