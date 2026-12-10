# Organizador Musical

Descubra o estilo musical de uma música a partir do nome ou de um link do Spotify, YouTube ou Deezer.

**MVP atual:** uma música → gênero principal + subgêneros com peso relativo.
**Próxima fase:** analisar playlists inteiras e gerar recomendações a partir do "perfil" delas.

## Como rodar

```bash
npm install
cp .env.example .env.local   # opcional: veja as variáveis abaixo
npm run dev                  # http://localhost:3000
```

Nenhuma chave é obrigatória: Deezer e MusicBrainz são abertos.

| Variável | Para quê |
|---|---|
| `MUSICBRAINZ_CONTACT` | URL ou email de contato no User-Agent. O MusicBrainz pede isso de apps públicos. |
| `LASTFM_API_KEY` | Opcional. Se definida, o Last.fm vira a fonte principal de gêneros. Desde dez/2026 criar e usar chaves exige assinatura Last.fm Pro. |

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm test` | Testes unitários (Vitest) |
| `npm run lint` | ESLint |
| `npm run build` | Build de produção |

## Como funciona

```
entrada ──► parseInput ──► artista + título ──► faixa canônica ──► gêneros
            (texto/link)   (Spotify: meta tags   (busca no Deezer:  (MusicBrainz via ISRC,
                            YouTube: oEmbed)      capa, álbum,        Last.fm se houver chave,
                                                  prévia, ISRC)       Deezer como reserva)
```

1. **Entrada** ([`parse-input.ts`](src/lib/music/parse-input.ts)): detecta texto livre (`Artista - Música`
   ou busca livre) ou links de Spotify, YouTube, YouTube Music e Deezer, incluindo links curtos.
2. **Artista e título**: o Spotify é lido pelas meta tags da página pública da faixa (sem depender da
   Web API, que tem cota restrita). O YouTube usa o oEmbed, com limpeza de "(Official Video)" etc.
   ([`clean-title.ts`](src/lib/music/clean-title.ts)).
3. **Faixa canônica**: busca no Deezer (API pública, sem chave) para obter nome correto, capa, prévia
   e o ISRC (código único da gravação).
4. **Gêneros**, da fonte mais rica para a mais genérica:
   - **Last.fm** (só se `LASTFM_API_KEY` existir): tags da música e do artista.
   - **MusicBrainz** ([`musicbrainz.ts`](src/lib/music/sources/musicbrainz.ts)): acha a gravação pelo
     ISRC (ou por nome) e lê os gêneros votados pela comunidade para a música e o artista.
     Respeita o limite de 1 requisição/s e tenta de novo quando o servidor responde "ocupado".
   - **Deezer**: gênero do álbum, bem genérico ("Rock", "Alternativo"). Usado só como reserva.
5. **Ranking** ([`genres.ts`](src/lib/music/genres.ts)): música vale peso 1 e artista 0,5; cada
   fonte é normalizada para 0–100. Tags livres só entram se estiverem na lista de gêneros conhecidos,
   com sinônimos unificados (`hip hop` → `hip-hop`, `baile funk` → `funk carioca`); "seen live" e
   "favorites" são descartadas. Os 5 principais viram percentuais que somam 100%.

As respostas das APIs externas ficam em cache por um dia (`'use cache'` + `cacheLife('days')`).
Falhas não entram no cache.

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
    sources/              Deezer, MusicBrainz, Last.fm, Spotify/YouTube, fetch com timeout
```

## Próximos passos

- Playlists: aceitar links de playlist e calcular o perfil de gêneros agregado.
- Recomendações: candidatas via ListenBrainz (similaridade aberta), ordenadas pela semelhança com
  o perfil da playlist.
- Discogs como fonte extra de estilos (token gratuito, 60 req/min).
- Contas de usuário e playlists salvas (Auth.js + Postgres).
- Cache persistente (`'use cache: remote'` com Redis/KV): essencial com vários usuários, já que o
  MusicBrainz aceita só 1 requisição/s por servidor.

> Observação: a Web API do Spotify limita apps em modo de desenvolvimento a poucos usuários e não
> devolve mais gêneros para apps novos; o Last.fm passou a cobrar pela API. Por isso o núcleo do app
> depende de fontes abertas (MusicBrainz, Deezer) e o Spotify é só uma forma de entrada.
