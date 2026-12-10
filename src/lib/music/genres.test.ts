import { describe, expect, it } from "vitest";
import { equalGenres, genreLabel, rankGenres, toGenreKey } from "./genres";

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
  it("filtra ruído, junta sinônimos e soma 100%", () => {
    const genres = rankGenres([
      { name: "alternative", count: 100 },
      { name: "rock", count: 80 },
      { name: "seen live", count: 70 },
      { name: "90s", count: 60 },
      { name: "Alternative Rock", count: 55 },
      { name: "alternative_rock", count: 40 }, // duplicata de "alternative rock"
      { name: "grunge", count: 20 },
    ]);
    expect(genres.map((g) => g.key)).toEqual(["alternative", "rock", "alternative rock", "grunge"]);
    expect(genres.reduce((sum, g) => sum + g.share, 0)).toBe(100);
  });

  it("descarta tags com peso muito baixo", () => {
    const genres = rankGenres([
      { name: "rock", count: 100 },
      { name: "polka", count: 2 },
    ]);
    expect(genres.map((g) => g.key)).toEqual(["rock"]);
    expect(genres[0].share).toBe(100);
  });

  it("usa as tags do artista com peso menor", () => {
    const genres = rankGenres([{ name: "samba", count: 100 }], [
      { name: "mpb", count: 100 },
      { name: "samba", count: 60 },
    ]);
    // samba = 100 + 60*0.5 = 130; mpb = 100*0.5 = 50
    expect(genres.map((g) => g.key)).toEqual(["samba", "mpb"]);
    expect(genres[0].share).toBe(72);
  });

  it("limita a 5 gêneros", () => {
    const tags = ["rock", "pop", "jazz", "blues", "soul", "funk", "disco"].map((name, i) => ({
      name,
      count: 100 - i,
    }));
    expect(rankGenres(tags)).toHaveLength(5);
  });

  it("devolve lista vazia quando não há gêneros", () => {
    expect(rankGenres([{ name: "favorites", count: 100 }])).toEqual([]);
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
