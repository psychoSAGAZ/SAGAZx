// Client-side no lugar das rotas /api/ler-dados, /api/salvar-dados e /api/salvar-codigo.
// GitHub Pages não tem servidor nem .env: a escrita usa a GitHub API direto do navegador
// com um token (PAT fine-grained, Contents: Read and write SÓ neste repo) digitado pelo
// admin na tela do /admin. O token fica só no localStorage do navegador dele — nunca no código.

import { GH_OWNER, GH_REPO, GH_BRANCH, BASE_PATH } from "./site"

const TOKEN_KEY = "sagazx_github_token"

export const getGhToken = () =>
  typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) || "" : ""
export const setGhToken = (t: string) => {
  if (t.trim()) localStorage.setItem(TOKEN_KEY, t.trim())
  else localStorage.removeItem(TOKEN_KEY)
}
export const temToken = () => getGhToken().length > 0

const api = `https://api.github.com/repos/${GH_OWNER}/${GH_REPO}/contents`

function headers(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  }
}

function b64encode(texto: string) {
  const bytes = new TextEncoder().encode(texto)
  let bin = ""
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin)
}

function b64decode(b64: string) {
  const bin = atob(b64.replace(/\n/g, ""))
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

// Lê um arquivo do repo: com token via API (pega rascunho ainda não publicado), sem token lê o publicado no Pages.
export async function lerArquivoRepo<T>(path: string, fallback: T): Promise<T> {
  const token = getGhToken()
  if (token) {
    const res = await fetch(`${api}/${path}?ref=${GH_BRANCH}`, { headers: headers(token) })
    if (res.ok) {
      const data = await res.json()
      return JSON.parse(b64decode(data.content)) as T
    }
  }
  // Arquivo publicado no Pages: public/data/x.json é servido em /data/x.json
  const publicPath = path.startsWith("public/") ? path.slice("public/".length) : path
  const res = await fetch(`${BASE_PATH}/${publicPath}`)
  if (!res.ok) return fallback
  return (await res.json()) as T
}

export async function lerTextoPublico(path: string): Promise<string> {
  const publicPath = path.startsWith("public/") ? path.slice("public/".length) : path
  const res = await fetch(`${BASE_PATH}/${publicPath}`)
  if (!res.ok) return ""
  return res.text()
}

// Cria/atualiza um arquivo do repo via GitHub API. Retourne false se não houver token ou der erro.
export async function salvarArquivoRepo(path: string, conteudo: string, mensagem: string): Promise<boolean> {
  const token = getGhToken()
  if (!token || GH_OWNER === "SEU-USUARIO") return false
  try {
    let sha: string | undefined
    const atual = await fetch(`${api}/${path}?ref=${GH_BRANCH}`, { headers: headers(token) })
    if (atual.ok) sha = (await atual.json()).sha

    const body: any = { message: mensagem, content: b64encode(conteudo), branch: GH_BRANCH }
    if (sha) body.sha = sha
    const res = await fetch(`${api}/${path}`, {
      method: "PUT",
      headers: { ...headers(token), "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    return res.ok
  } catch {
    return false
  }
}

export const salvarJsonRepo = (tipo: "scripts" | "codigos", dados: any[]) =>
  salvarArquivoRepo(`public/data/${tipo}.json`, JSON.stringify(dados, null, 2), `Atualizando ${tipo}.json via /admin`)
