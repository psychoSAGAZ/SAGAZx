# SAGAZx no GitHub Pages (migrado da Vercel)

Mesma estrutura visual da Vercel (`/`, `/blog`, `/admin`, `/adm`, mesmos componentes e
estilo), adaptada pro GitHub Pages, que é **100% estático**: ele não roda servidor,
não tem `.env` e não executa as rotas `app/api/*`. Por isso o miolo mudou:

| Antes (Vercel) | Agora (Pages) |
|---|---|
| `GET /api/ler-dados?tipo=scripts` (repo `sagazx-db` privado + `GITHUB_TOKEN`) | `public/data/scripts.json` público **deste** repo |
| `POST /api/salvar-dados`, `/api/salvar-codigo` | `lib/github.ts` chama a GitHub API do navegador com seu token |
| `GET /api/raw/<nome>` (servia o `.lua` do `sagazx-db`) | Arquivo estático `public/scripts/<nome>.lua` → URL `.../scripts/<nome>.lua` |
| `GET/POST /api/stats` (Upstash Redis) | `public/data/stats.json` editável na mão (não conta sozinho) |
| `/api/contas` (login, permissões, cooldowns no Redis/`sagazx-db`) | Removido. Senha de player **não** pode ficar em JSON público |
| `/api/comandos`, `/api/descoberta` (proxy pro Worker + Redis) | `/adm` chama o Worker `sagazx-ws.alancarlo626.workers.dev` direto |
| `/api/avatar?userId=` (proxy Roblox) | `AvatarImg` no `/adm` chama a API de thumbnails da Roblox direto |
| `@vercel/analytics`, `@vercel/speed-insights`, `@upstash/redis` | Removidos |

## Publicar

1. Crie um repo **público** no GitHub (ex.: `sagazxsitex`) e suba esta pasta pra branch `main`.
   - Se o nome for `SEU-USUARIO.github.io`, a URL final é `https://SEU-USUARIO.github.io/`
   - Senão, `https://SEU-USUARIO.github.io/NOME-DO-REPO/`
   - O workflow `.github/workflows/pages.yml` calcula a URL/basePath sozinho a partir do repo.
2. No repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Push na `main` → aba Actions roda o build (`out/`) e publica. Toda edição de
   `scripts.json`/`.lua` gera commit → novo deploy automático.

## Rodar local

```bash
npm install
npm run build          # gera a pasta out/
npx serve out          # ou: python3 -m http.server
```

O `basePath` local padrão é `/sagazxsitex` (repo de projeto). Pra testar como
`usuario.github.io` (sem subcaminho): `NEXT_PUBLIC_BASE_PATH= npm run build`.

## Admin (`/admin`) — como salva sem servidor

1. Pra publicar/editar/apagar, crie um token em **GitHub → Settings → Developer settings →
   Fine-grained tokens**: só neste repo, permissão **Contents: Read and write**.
2. Cole o token na tela de login do `/admin`. Ele fica só no `localStorage` do seu
   navegador (nunca vai pro código/repo) e é usado pra commitar em
   `public/data/scripts.json`, `public/data/codigos.json` e `public/scripts/*.lua`.
3. Sem token, o `/admin` entra em modo leitura. Se der erro ao salvar, confira o token e
   o `GH_OWNER`/`GH_REPO` em `lib/site.ts` (no Actions eles vêm do próprio repo).
4. **Revogue o token antigo** se algum dia ele já esteve em `.env`/código — e troque a
   senha admin `SAGAZx999`, que tá hardcoded no código desde a época da Vercel.

## Dados que faltam (não vieram no zip)

O zip só tinha o código, não os dados do `sagazx-db`. Pra popular o site:

- Exporte `dados/scripts.json` → cole em `public/data/scripts.json`
  (atenção: loadstrings antigas apontam pra `sagazxsitex.vercel.app`, que tá desligada —
  atualize cada uma pelo `/admin`, ou ela continuará quebrada).
- Exporte `scripts/*.lua` → `public/scripts/` (mesmos nomes sanitizados do `/admin`).
- Se preferir, recadastre tudo pelo `/admin` usando o token acima.

## Limitações conhecidas do `/adm`

- **Login de player e cooldowns globais** não existem mais (precisam de backend).
  Só o admin entra; permissões/cooldowns são locais e cosméticos no Pages.
- **Descoberta de players**: o botão envia `discover` pro Worker, mas a lista que os
  Lua registravam ia pro Redis via `/api/comandos`. Pra voltar, os Lua precisam
  registrar direto no Worker e o Worker precisa de um endpoint de leitura — ajuste no Worker.
- **CORS do Worker**: o navegador pode bloquear o POST direto se o Worker não responder
  `Access-Control-Allow-Origin`. Se acontecer, adicione CORS no `sagazx-ws` (Cloudflare).
- **Stats** não contam execuções sozinhos; edite `public/data/stats.json` na mão ou
  use um contador externo (GoatCounter, Umami etc.) depois.

## Se um dia quiser a Vercel de volta, 100% igual

É só reverter pros `app/api/*` originais (estão no zip) e remover `output: "export"`
do `next.config.js`. O resto da estrutura foi mantido justamente pra isso ser barato.
