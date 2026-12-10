# Organizador Musical

Descubra o estilo musical de uma música a partir do nome ou de um link do Spotify, YouTube ou Deezer.

**MVP atual:** uma música → gênero principal + subgêneros com peso relativo.
**Próxima fase:** analisar playlists inteiras e gerar recomendações a partir do "perfil" delas.

## Como rodar

```bash
npm install
cp .env.example .env.local   # e preencha LASTFM_API_KEY
npm run dev                  # http://localhost:3000
```

A chave do Last.fm é gratuita: <https://www.last.fm/api/account/create>. Sem ela o app funciona, mas
cai no gênero do álbum no Deezer, que é bem genérico ("Rock", "Alternativo").

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm test` | Testes unitários (Vitest) |
| `npm run lint` | ESLint |
| `npm run build` | Build de produção |

## Como funciona

```
entrada ──► parseInput ──► artista + título ──► faixa canônica ──► gêneros
            (texto/link)   (Spotify: meta tags   (busca no Deezer:  (tags do Last.fm,
                            YouTube: oEmbed)      capa, álbum,        filtradas e
                                                  prévia de 30s)      ponderadas)
```

1. **Entrada** ([`parse-input.ts`](src/lib/music/parse-input.ts)): detecta texto livre (`Artista - Música`
   ou busca livre) ou links de Spotify, YouTube, YouTube Music e Deezer, incluindo links curtos.
2. **Artista e título**: o Spotify é lido pelas meta tags da página pública da faixa (sem depender da
   Web API, que tem cota restrita). O YouTube usa o oEmbed, com limpeza de "(Official Video)" etc.
   ([`clean-title.ts`](src/lib/music/clean-title.ts)).
3. **Faixa canônica**: busca no Deezer (API pública, sem chave) para obter nome correto, capa e prévia.
4. **Gêneros** ([`genres.ts`](src/lib/music/genres.ts)): tags do Last.fm da música (peso 1) e do
   artista (peso 0,5). Só entram tags que estão na lista de gêneros conhecidos, com sinônimos
   unificados (`hip hop` → `hip-hop`, `baile funk` → `funk carioca`). Tags como "seen live" e
   "favorites" são descartadas. Os 5 principais viram percentuais que somam 100%.

As respostas das APIs externas ficam em cache por um dia (`'use cache'` + `cacheLife('days')`).

### API

`GET /api/analyze?q=<nome ou link>` → `{ ok, track, genres, source, warnings }` ou
`{ ok: false, code, message }` (400 entrada inválida, 404 não encontrado, 502 falha externa).

## Estrutura

```
src/
  app/
    page.tsx              página inicial
    genre-finder.tsx      formulário e resultado (client component)
    api/analyze/route.ts  endpoint
  lib/music/
    analyze.ts            orquestra o fluxo
    parse-input.ts        classifica a entrada
    clean-title.ts        limpa títulos de vídeo
    genres.ts             lista de gêneros, sinônimos e ranking
    sources/              Deezer, Last.fm, Spotify/YouTube, fetch com timeout
```

## Próximos passos

- Playlists: aceitar links de playlist e calcular o perfil de gêneros agregado.
- Recomendações: candidatas via `track.getSimilar` do Last.fm / ListenBrainz, ordenadas pela
  semelhança com o perfil da playlist.
- Contas de usuário e playlists salvas (Auth.js + Postgres).
- Cache persistente (`'use cache: remote'` com Redis/KV) para não estourar limites das APIs.

> Observação: a Web API do Spotify limita apps em modo de desenvolvimento a poucos usuários, por
> isso o núcleo do app depende de fontes abertas (Last.fm, Deezer) e o Spotify é só uma entrada.
