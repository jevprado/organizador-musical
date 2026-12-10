import type { GenreScore, RawTag } from "./types";

/**
 * Gêneros reconhecidos. Tags do Last.fm são livres ("seen live", "favorites",
 * "80s", "female vocalists"...), então só aceitamos o que estiver nesta lista.
 * Para adicionar um gênero, inclua a forma normalizada (minúsculas, sem acento).
 */
const GENRES = [
  // Rock
  "rock", "classic rock", "hard rock", "alternative rock", "indie rock", "indie", "alternative",
  "punk", "punk rock", "pop punk", "post-punk", "hardcore", "post-hardcore", "emo", "grunge",
  "garage rock", "psychedelic rock", "psychedelic", "progressive rock", "art rock", "glam rock",
  "soft rock", "southern rock", "blues rock", "folk rock", "stoner rock", "noise rock",
  "math rock", "post-rock", "shoegaze", "dream pop", "britpop", "new wave", "krautrock",
  "surf rock", "rockabilly", "space rock", "experimental rock", "j-rock", "rock nacional",
  // Metal
  "metal", "heavy metal", "thrash metal", "death metal", "black metal", "doom metal",
  "power metal", "progressive metal", "nu metal", "metalcore", "deathcore", "symphonic metal",
  "gothic metal", "folk metal", "sludge metal", "djent", "alternative metal", "industrial metal",
  "speed metal", "groove metal", "melodic death metal",
  // Pop
  "pop", "indie pop", "synthpop", "electropop", "dance pop", "art pop", "chamber pop",
  "power pop", "teen pop", "k-pop", "j-pop", "c-pop", "bedroom pop", "hyperpop", "baroque pop",
  "pop rock", "sophisti-pop", "city pop", "latin pop", "europop", "bubblegum pop",
  // Eletrônica
  "electronic", "electronica", "edm", "house", "deep house", "tech house", "progressive house",
  "electro house", "future house", "tropical house", "techno", "minimal techno", "trance",
  "progressive trance", "psytrance", "drum and bass", "jungle", "dubstep", "brostep",
  "uk garage", "2-step", "breakbeat", "big beat", "idm", "ambient", "downtempo", "trip-hop",
  "chillout", "chillwave", "synthwave", "vaporwave", "electro", "electroclash", "industrial",
  "ebm", "glitch", "hardstyle", "gabber", "future bass", "trap edm", "disco", "nu-disco",
  "italo disco", "eurodance", "dance", "lo-fi", "witch house", "footwork", "grime",
  // Hip-hop / R&B
  "hip-hop", "rap", "trap", "drill", "boom bap", "conscious hip-hop", "gangsta rap",
  "east coast hip-hop", "west coast hip-hop", "southern hip-hop", "underground hip-hop",
  "alternative hip-hop", "jazz rap", "cloud rap", "emo rap", "phonk", "horrorcore", "crunk",
  "r&b", "contemporary r&b", "alternative r&b", "neo-soul", "soul", "funk", "motown",
  "new jack swing", "quiet storm", "rap nacional",
  // Jazz / Blues / Clássica
  "jazz", "smooth jazz", "bebop", "cool jazz", "free jazz", "jazz fusion", "acid jazz",
  "swing", "big band", "vocal jazz", "latin jazz", "nu jazz", "blues", "delta blues",
  "chicago blues", "electric blues", "classical", "baroque", "opera",
  "contemporary classical", "minimalism", "modern classical", "neoclassical", "soundtrack",
  "film score", "orchestral",
  // Folk / Country / mundo
  "folk", "indie folk", "contemporary folk", "freak folk", "folk pop", "singer-songwriter",
  "americana", "country", "alt-country", "bluegrass", "country pop", "outlaw country",
  "celtic", "world", "afrobeat", "afrobeats", "afropop", "highlife", "reggae", "roots reggae",
  "dub", "dancehall", "ska", "rocksteady", "reggaeton", "latin", "salsa", "bachata",
  "merengue", "cumbia", "tango", "flamenco", "bolero", "mariachi", "corridos", "regional mexican",
  "latin trap", "dembow", "fado", "chanson", "gospel", "christian", "worship", "christian rock",
  "new age", "experimental", "avant-garde", "noise", "spoken word", "comedy", "children's music",
  "musical", "show tunes", "easy listening", "lounge", "exotica",
  // Brasil
  "mpb", "samba", "bossa nova", "pagode", "samba-enredo", "samba-rock", "choro", "forro",
  "baiao", "xote", "axe", "frevo", "maracatu", "sertanejo", "sertanejo universitario",
  "musica caipira", "funk carioca", "funk paulista", "brega", "tecnobrega", "brega funk",
  "piseiro", "arrocha", "tropicalia", "jovem guarda", "musica gaucha", "lambada", "carimbo",
  "brazilian rock", "manguebeat", "samba-reggae", "pagodao", "gospel brasileiro",
] as const;

/** Variações comuns que apontam para um gênero da lista. */
const ALIASES: Record<string, string> = {
  "hip hop": "hip-hop",
  hiphop: "hip-hop",
  "rap/hip hop": "hip-hop",
  rnb: "r&b",
  "r and b": "r&b",
  "r n b": "r&b",
  "rhythm and blues": "r&b",
  "neo soul": "neo-soul",
  "alt rock": "alternative rock",
  "alt-rock": "alternative rock",
  "post punk": "post-punk",
  "post rock": "post-rock",
  "post hardcore": "post-hardcore",
  "trip hop": "trip-hop",
  "synth pop": "synthpop",
  "synth-pop": "synthpop",
  "electro pop": "electropop",
  "dnb": "drum and bass",
  "d&b": "drum and bass",
  "drum n bass": "drum and bass",
  "drum & bass": "drum and bass",
  "electronic dance music": "edm",
  "lo fi": "lo-fi",
  lofi: "lo-fi",
  "nu disco": "nu-disco",
  "k pop": "k-pop",
  kpop: "k-pop",
  "j pop": "j-pop",
  jpop: "j-pop",
  "singer songwriter": "singer-songwriter",
  "alt country": "alt-country",
  "nu-metal": "nu metal",
  "classical music": "classical",
  "film soundtrack": "soundtrack",
  "original soundtrack": "soundtrack",
  ost: "soundtrack",
  // Brasil
  "musica popular brasileira": "mpb",
  "brazilian pop music": "mpb",
  "forro pe de serra": "forro",
  "axe music": "axe",
  "baile funk": "funk carioca",
  "funk brasileiro": "funk carioca",
  "brazilian funk": "funk carioca",
  "funk brasil": "funk carioca",
  "funk ostentacao": "funk paulista",
  "rock brasileiro": "brazilian rock",
  "rock nacional brasileiro": "rock nacional",
  "bossanova": "bossa nova",
  "samba rock": "samba-rock",
  "samba reggae": "samba-reggae",
  "samba enredo": "samba-enredo",
  "mangue beat": "manguebeat",
  "tropicalismo": "tropicalia",
  "pisadinha": "piseiro",
  "brega-funk": "brega funk",
  "hip hop brasileiro": "rap nacional",
  "rap brasileiro": "rap nacional",
  "brazilian hip hop": "rap nacional",
  "gospel nacional": "gospel brasileiro",
};

/** Nomes de exibição que não seguem o "Título Simples". */
const LABELS: Record<string, string> = {
  mpb: "MPB",
  "r&b": "R&B",
  "contemporary r&b": "R&B Contemporâneo",
  "alternative r&b": "R&B Alternativo",
  edm: "EDM",
  idm: "IDM",
  ebm: "EBM",
  "uk garage": "UK Garage",
  "k-pop": "K-pop",
  "j-pop": "J-pop",
  "c-pop": "C-pop",
  "j-rock": "J-rock",
  "lo-fi": "Lo-fi",
  "hip-hop": "Hip-Hop",
  "trip-hop": "Trip-Hop",
  forro: "Forró",
  baiao: "Baião",
  axe: "Axé",
  "sertanejo universitario": "Sertanejo Universitário",
  "musica caipira": "Música Caipira",
  "musica gaucha": "Música Gaúcha",
  tropicalia: "Tropicália",
  carimbo: "Carimbó",
  pagodao: "Pagodão",
  "brazilian rock": "Rock Brasileiro",
  "rock nacional": "Rock Nacional",
  "children's music": "Música Infantil",
  "singer-songwriter": "Singer-Songwriter",
};

const GENRE_SET: ReadonlySet<string> = new Set(GENRES);

/** Minúsculas, sem acentos, espaços normalizados. "Forró Pé-de-Serra" → "forro pe-de-serra" */
export function normalizeText(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Para comparar nomes de artistas entre serviços: ignora pontuação e "&"/"and"/"e".
 * "Racionais MC’s" (MusicBrainz) e "Racionais MC's" (Deezer) → "racionais mcs"
 */
export function normalizeName(s: string): string {
  return normalizeText(s)
    .replace(/\s*&\s*|\s+and\s+|\s+e\s+/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Converte uma tag livre na chave de um gênero conhecido, ou null se não for gênero. */
export function toGenreKey(tag: string): string | null {
  const n = normalizeText(tag);
  const candidates = [n, n.replace(/-/g, " "), n.replace(/ /g, "-")];
  for (const c of candidates) {
    if (GENRE_SET.has(c)) return c;
    const alias = ALIASES[c];
    if (alias) return alias;
  }
  return null;
}

export function genreLabel(key: string): string {
  return LABELS[key] ?? titleCase(key);
}

/** Tags com peso abaixo disso costumam ser ruído (marcadas por pouquíssimas pessoas). */
const MIN_COUNT = 5;
const MAX_GENRES = 5;

export type TagSource = {
  tags: RawTag[];
  /** Importância desta lista no resultado (ex.: música 1, artista 0.5). */
  weight: number;
  /**
   * Lista curada de gêneros (ex.: "genres" do MusicBrainz): aceita gêneros fora da
   * nossa lista. Tags livres (Last.fm, "tags" do MusicBrainz) passam pela lista.
   */
  trusted?: boolean;
};

/**
 * Combina várias listas de tags, mantém só gêneros e devolve os principais
 * com peso relativo (somando 100). Os pesos de cada lista são normalizados
 * para 0–100, pois cada fonte usa uma escala (Last.fm: 0–100; MusicBrainz: nº de votos).
 */
export function rankGenres(sources: TagSource[]): GenreScore[] {
  const scores = new Map<string, number>();
  const labels = new Map<string, string>();

  for (const { tags, weight, trusted } of sources) {
    const max = Math.max(0, ...tags.map((t) => t.count));
    if (max === 0) continue;
    const seen = new Set<string>();
    for (const tag of tags) {
      const count = (tag.count / max) * 100;
      if (count < MIN_COUNT) continue;
      const known = toGenreKey(tag.name);
      const key = known ?? (trusted ? normalizeText(tag.name) : null);
      // Se duas tags viram o mesmo gênero (ex.: "hip hop" e "hip-hop"), conta só a primeira (maior).
      if (!key || seen.has(key)) continue;
      seen.add(key);
      scores.set(key, (scores.get(key) ?? 0) + count * weight);
      if (!labels.has(key)) labels.set(key, known ? genreLabel(known) : titleCase(tag.name.trim()));
    }
  }

  const top = [...scores.entries()].sort((a, b) => b[1] - a[1]).slice(0, MAX_GENRES);
  const total = top.reduce((sum, [, score]) => sum + score, 0);
  if (total === 0) return [];

  return withShares(
    top.map(([key, score]) => ({ key, score, label: labels.get(key) ?? genreLabel(key) })),
    total,
  );
}

function titleCase(s: string): string {
  return s.replace(/(^|[\s-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}

/** Distribui 100% entre os gêneros, arredondando sem perder pontos. */
function withShares(items: { key: string; score: number; label: string }[], total: number): GenreScore[] {
  const result = items.map(({ key, score, label }) => ({
    key,
    label,
    share: Math.round((score / total) * 100),
  }));
  const diff = 100 - result.reduce((sum, g) => sum + g.share, 0);
  if (result.length > 0) result[0].share += diff;
  return result;
}

/** Gêneros do Deezer (sem peso): divide igualmente. */
export function equalGenres(names: string[]): GenreScore[] {
  const unique = [...new Set(names)].slice(0, MAX_GENRES);
  if (unique.length === 0) return [];
  return withShares(
    unique.map((name) => ({ key: normalizeText(name), score: 1, label: name })),
    unique.length,
  );
}
