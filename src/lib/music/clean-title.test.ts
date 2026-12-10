import { describe, expect, it } from "vitest";
import { cleanChannelName, cleanVideoTitle, hintFromVideo, stripFeaturing } from "./clean-title";

describe("cleanVideoTitle", () => {
  it.each([
    ["Radiohead - Creep (Official Video)", "Radiohead - Creep"],
    ["Anitta - Envolver [Official Music Video]", "Anitta - Envolver"],
    ["Marília Mendonça - Supera (Clipe Oficial)", "Marília Mendonça - Supera"],
    ["Djavan - Oceano (Ao Vivo) | Multishow", "Djavan - Oceano"],
    ["Daft Punk - Around the World (Lyrics)", "Daft Punk - Around the World"],
  ])("%s → %s", (input, expected) => {
    expect(cleanVideoTitle(input)).toBe(expected);
  });

  it("preserva parênteses que fazem parte do nome", () => {
    expect(cleanVideoTitle("Pink Floyd - Wish You Were Here (2011 Mix)")).toBe(
      "Pink Floyd - Wish You Were Here (2011 Mix)",
    );
  });
});

describe("cleanChannelName", () => {
  it.each([
    ["Radiohead - Topic", "Radiohead"],
    ["AnittaVEVO", "Anitta"],
    ["Djavan Oficial", "Djavan"],
  ])("%s → %s", (input, expected) => {
    expect(cleanChannelName(input)).toBe(expected);
  });
});

describe("stripFeaturing", () => {
  it.each([
    ["Envolver (feat. Someone)", "Envolver"],
    ["Song ft. Artist B", "Song"],
    ["Música [part. Fulano]", "Música"],
    ["Feather", "Feather"],
  ])("%s → %s", (input, expected) => {
    expect(stripFeaturing(input)).toBe(expected);
  });
});

describe("hintFromVideo", () => {
  it("usa o título quando ele tem 'Artista - Música'", () => {
    expect(hintFromVideo("Radiohead - Creep (Official Video)", "RadioheadVEVO")).toEqual({
      artist: "Radiohead",
      title: "Creep",
    });
  });

  it("usa o canal como artista quando o título é só o nome da música", () => {
    expect(hintFromVideo("Creep", "Radiohead - Topic")).toEqual({ artist: "Radiohead", title: "Creep" });
  });
});
