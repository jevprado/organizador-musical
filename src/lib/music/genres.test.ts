import { describe, expect, it } from "vitest";
import { equalGenres, genreLabel, normalizeName, rankGenres, toGenreKey } from "./genres";

describe("toGenreKey", () => {
  it.each([
    ["Hip Hop", "hip-hop"],
    ["hip-hop", "hip-hop"],
    ["RnB", "r&b"],
    ["Forró", "forro"],
    ["Baile Funk", "funk carioca"],
    ["Sertanejo Universitário", "sertanejo universitario"],
    ["alternative_rock", "alternative rock"],
    ["Post Punk", "post-punk"],
    ["MPB", "mpb"],
  ])("%s → %s", (tag, key) => {
    expect(toGenreKey(tag)).toBe(key);
  });

  it.each(["seen live", "favorites", "80s", "female vocalists", "brazil", "awesome"])(
    "ignora tag que não é gênero: %s",
    (tag) => {
      expect(toGenreKey(tag)).toBeNull();
    },
  );
});

describe("genreLabel", () => {
  it("formata nomes", () => {
    expect(genreLabel("indie rock")).toBe("Indie Rock");
    expect(genreLabel("post-punk")).toBe("Post-Punk");
    expect(genreLabel("mpb")).toBe("MPB");
    expect(genreLabel("forro")).toBe("Forró");
  });
});

describe("rankGenres", () => {
  const lastfm = (tags: { name: string; count: number }[]) => [{ tags, weight: 1 }];

  it("filtra ruído, junta sinônimos e soma 100%", () => {
    const genres = rankGenres(
      lastfm([
        { name: "alternative", count: 100 },
        { name: "rock", count: 80 },
        { name: "seen live", count: 70 },
        { name: "90s", count: 60 },
        { name: "Alternative Rock", count: 55 },
        { name: "alternative_rock", count: 40 }, // duplicata de "alternative rock"
        { name: "grunge", count: 20 },
      ]),
    );
    expect(genres.map((g) => g.key)).toEqual(["alternative", "rock", "alternative rock", "grunge"]);
    expect(genres.reduce((sum, g) => sum + g.share, 0)).toBe(100);
  });

  it("descarta tags com peso muito baixo", () => {
    const genres = rankGenres(
      lastfm([
        { name: "rock", count: 100 },
        { name: "polka", count: 2 },
      ]),
    );
    expect(genres.map((g) => g.key)).toEqual(["rock"]);
    expect(genres[0].share).toBe(100);
  });

  it("combina listas com pesos diferentes", () => {
    const genres = rankGenres([
      { tags: [{ name: "samba", count: 100 }], weight: 1 },
      {
        tags: [
          { name: "mpb", count: 100 },
          { name: "samba", count: 60 },
        ],
        weight: 0.5,
      },
    ]);
    // samba = 100 + 60*0.5 = 130; mpb = 100*0.5 = 50
    expect(genres.map((g) => g.key)).toEqual(["samba", "mpb"]);
    expect(genres[0].share).toBe(72);
  });

  it("normaliza contagens de votos (MusicBrainz) para a mesma escala", () => {
    const genres = rankGenres([
      { tags: [{ name: "funk carioca", count: 2 }], weight: 1, trusted: true },
      {
        tags: [
          { name: "pop", count: 40 },
          { name: "funk carioca", count: 20 },
        ],
        weight: 0.5,
        trusted: true,
      },
    ]);
    // funk carioca = 100 + 50*0.5 = 125; pop = 100*0.5 = 50
    expect(genres.map((g) => g.key)).toEqual(["funk carioca", "pop"]);
  });

  it("aceita gêneros fora da lista só quando a fonte é curada", () => {
    const tags = [
      { name: "forró eletrônico", count: 3 },
      { name: "brazilian", count: 3 },
    ];
    expect(rankGenres([{ tags, weight: 1 }])).toEqual([]);
    const trusted = rankGenres([{ tags: [tags[0]], weight: 1, trusted: true }]);
    expect(trusted).toEqual([{ key: "forro eletronico", label: "Forró Eletrônico", share: 100 }]);
  });

  it("limita a 5 gêneros", () => {
    const tags = ["rock", "pop", "jazz", "blues", "soul", "funk", "disco"].map((name, i) => ({
      name,
      count: 100 - i,
    }));
    expect(rankGenres(lastfm(tags))).toHaveLength(5);
  });

  it("devolve lista vazia quando não há gêneros", () => {
    expect(rankGenres(lastfm([{ name: "favorites", count: 100 }]))).toEqual([]);
    expect(rankGenres([{ tags: [], weight: 1 }])).toEqual([]);
  });
});

describe("equalGenres", () => {
  it("divide igualmente e mantém o nome original", () => {
    expect(equalGenres(["Alternativo", "Rock", "Alternativo"])).toEqual([
      { key: "alternativo", label: "Alternativo", share: 50 },
      { key: "rock", label: "Rock", share: 50 },
    ]);
  });
});

describe("normalizeName", () => {
  it.each([
    ["Racionais MC’s", "Racionais MC's"],
    ["Simon & Garfunkel", "Simon and Garfunkel"],
    ["Zé Ramalho", "ze ramalho"],
    ["AC/DC", "ACDC"],
  ])("%s ≈ %s", (a, b) => {
    expect(normalizeName(a)).toBe(normalizeName(b));
  });
});
