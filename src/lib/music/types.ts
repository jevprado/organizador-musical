/** O que o usuário digitou, já classificado. */
export type ParsedInput =
  | { kind: "text"; query: string; artist?: string; title?: string }
  | { kind: "spotify"; trackId: string }
  | { kind: "youtube"; videoId: string }
  | { kind: "deezer"; trackId: string }
  | { kind: "short-link"; url: string }
  | { kind: "unsupported"; reason: string };

/** Artista e título extraídos da entrada, antes de buscar a faixa canônica. */
export type TrackHint = {
  artist?: string;
  title: string;
};

export type TrackInfo = {
  title: string;
  artist: string;
  album?: string;
  coverUrl?: string;
  previewUrl?: string;
  deezerUrl?: string;
  deezerAlbumId?: number;
};

export type RawTag = {
  name: string;
  /** Peso de 0 a 100, relativo à tag mais usada (padrão do Last.fm). */
  count: number;
};

export type GenreScore = {
  /** Chave normalizada, ex.: "indie rock". */
  key: string;
  /** Nome para exibição, ex.: "Indie Rock". */
  label: string;
  /** Peso relativo entre os gêneros retornados (soma 100). */
  share: number;
};

export type GenreSource = "lastfm" | "deezer" | "none";

export type AnalysisResult = {
  track: TrackInfo;
  genres: GenreScore[];
  source: GenreSource;
  warnings: string[];
};

export type AnalysisError = {
  code: "EMPTY_INPUT" | "UNSUPPORTED" | "NOT_FOUND" | "UPSTREAM";
  message: string;
};

export type AnalysisResponse =
  | ({ ok: true } & AnalysisResult)
  | ({ ok: false } & AnalysisError);
