import { describe, expect, it } from "vitest";
import { parseInput } from "./parse-input";

describe("parseInput", () => {
  it("separa 'Artista - Música' em texto livre", () => {
    expect(parseInput("Radiohead - Creep")).toEqual({
      kind: "text",
      query: "Radiohead - Creep",
      artist: "Radiohead",
      title: "Creep",
    });
    expect(parseInput("Tim Maia – Azul da Cor do Mar")).toMatchObject({ artist: "Tim Maia" });
  });

  it("mantém texto sem traço como busca livre", () => {
    expect(parseInput("  creep radiohead ")).toEqual({ kind: "text", query: "creep radiohead" });
    // Hífen dentro de palavra não é separador
    expect(parseInput("a-ha take on me")).toEqual({ kind: "text", query: "a-ha take on me" });
  });

  it.each([
    "https://open.spotify.com/track/70LcF31zb1H0PyJoS1Sx1r",
    "https://open.spotify.com/intl-pt/track/70LcF31zb1H0PyJoS1Sx1r?si=abc123",
    "open.spotify.com/track/70LcF31zb1H0PyJoS1Sx1r",
    "spotify:track:70LcF31zb1H0PyJoS1Sx1r",
  ])("reconhece faixa do Spotify: %s", (input) => {
    expect(parseInput(input)).toEqual({ kind: "spotify", trackId: "70LcF31zb1H0PyJoS1Sx1r" });
  });

  it("recusa playlist e álbum do Spotify por enquanto", () => {
    expect(parseInput("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M").kind).toBe("unsupported");
    expect(parseInput("https://open.spotify.com/album/6400dnyeDyD2mIFHfkwHXN").kind).toBe("unsupported");
  });

  it.each([
    "https://www.youtube.com/watch?v=XFkzRNyygfk",
    "https://youtube.com/watch?v=XFkzRNyygfk&list=RD123&t=30",
    "https://youtu.be/XFkzRNyygfk?si=xyz",
    "https://music.youtube.com/watch?v=XFkzRNyygfk",
    "https://www.youtube.com/shorts/XFkzRNyygfk",
    "https://m.youtube.com/watch?v=XFkzRNyygfk",
  ])("reconhece vídeo do YouTube: %s", (input) => {
    expect(parseInput(input)).toEqual({ kind: "youtube", videoId: "XFkzRNyygfk" });
  });

  it.each(["https://www.deezer.com/track/138547415", "https://www.deezer.com/br/track/138547415"])(
    "reconhece faixa do Deezer: %s",
    (input) => {
      expect(parseInput(input)).toEqual({ kind: "deezer", trackId: "138547415" });
    },
  );

  it("marca links curtos para seguir o redirecionamento", () => {
    expect(parseInput("https://spotify.link/AbCdEf")).toEqual({
      kind: "short-link",
      url: "https://spotify.link/AbCdEf",
    });
    expect(parseInput("https://link.deezer.com/s/30abc").kind).toBe("short-link");
  });

  it("recusa sites não suportados", () => {
    expect(parseInput("https://soundcloud.com/artista/musica").kind).toBe("unsupported");
  });
});
