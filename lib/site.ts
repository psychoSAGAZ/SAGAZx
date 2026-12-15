// Configuração ÚNICA do site — troque aqui ao publicar no GitHub Pages.
// Se o repo for "sagazxsitex" (página de projeto): URL fica usuario.github.io/sagazxsitex
// Se o repo for "SEU-USUARIO.github.io" (página de usuário): BASE_PATH = ""

// No GitHub Actions o workflow injeta seu usuário/repo reais via env (NEXT_PUBLIC_GH_*),
// então você não precisa editar nada pra publicar. Os valores abaixo são só o fallback local.
export const GH_OWNER = process.env.NEXT_PUBLIC_GH_OWNER || "SEU-USUARIO" // TODO local: seu usuário do GitHub
export const GH_REPO = process.env.NEXT_PUBLIC_GH_REPO || "sagazxsitex" // TODO local: nome do repositório
export const GH_BRANCH = "main"

export const BASE_PATH =
  process.env.NEXT_PUBLIC_BASE_PATH !== undefined
    ? process.env.NEXT_PUBLIC_BASE_PATH
    : "/sagazxsitex"

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  `https://${GH_OWNER}.github.io${BASE_PATH}`

export const REPO_URL = `https://github.com/${GH_OWNER}/${GH_REPO}`

// Worker de comandos do Roblox (já existia na Vercel via proxy /api/comandos)
export const WORKER_URL = "https://sagazx-ws.alancarlo626.workers.dev"

// Atalho pra montar URL pública respeitando o basePath
export const soPath = (p: string) => `${BASE_PATH}${p.startsWith("/") ? p : "/" + p}`
