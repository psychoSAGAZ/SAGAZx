"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { EditorCodigo } from "../components/EditorCodigo"
import { lerArquivoRepo, salvarArquivoRepo, salvarJsonRepo, getGhToken, setGhToken, temToken } from "lib/github"
import { SITE_URL, soPath } from "lib/site"

// NOTA GitHub Pages: esta tela é a mesma da Vercel, mas sem servidor por trás.
// Ler = JSON público do repo (public/data/*.json). Salvar = GitHub API direto do
// navegador com o token que o admin cola na tela (lib/github.ts) — nada de .env.
// A aba "Contas" foi removida: senha de player não pode ficar num JSON público do Pages.

interface Script {
  id: string
  nome: string
  descricao: string
  jogo: string
  capa: string
  loadstring: string
}

interface CodigoProtegido {
  id: string
  nome: string
  link: string
}

function gerarIdLetras(tamanho = 14) {
  const letras = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
  let resultado = ""
  for (let i = 0; i < tamanho; i++) resultado += letras.charAt(Math.floor(Math.random() * letras.length))
  return resultado
}

function sanitizarNome(nome: string) {
  return nome.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-").substring(0, 50)
}

export default function AdminPage() {
  const [logado, setLogado] = useState(false)
  const [usuario, setUsuario] = useState("")
  const [senha, setSenha] = useState("")
  const [erro, setErro] = useState("")
  const [tokenInput, setTokenInput] = useState("")
  const [aba, setAba] = useState<"scripts" | "protecao">("scripts")

  const [scripts, setScripts] = useState<Script[]>([])
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [nome, setNome] = useState("")
  const [descricao, setDescricao] = useState("")
  const [jogo, setJogo] = useState("")
  const [capa, setCapa] = useState("")
  const [loadstring, setLoadstring] = useState("")

  const [codigos, setCodigos] = useState<CodigoProtegido[]>([])
  const [codigoBruto, setCodigoBruto] = useState("")
  const [nomeCodigo, setNomeCodigo] = useState("")
  const [editandoCodigoId, setEditandoCodigoId] = useState<string | null>(null)
  const [copiado, setCopiado] = useState("")
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [notificacao, setNotificacao] = useState("")

  const router = useRouter()

  const mostrarNotif = (msg: string) => {
    setNotificacao(msg)
    setTimeout(() => setNotificacao(""), 4000)
  }

  useEffect(() => {
    if (localStorage.getItem("sagazx_admin_logado") === "true") setLogado(true)
    setTokenInput(getGhToken())
  }, [])

  useEffect(() => {
    if (!logado) return
    carregarDados()
  }, [logado])

  const avisoSemToken = () =>
    mostrarNotif("Cole seu token do GitHub (fine-grained, só neste repo) pra poder salvar.")

  const salvarToken = () => {
    setGhToken(tokenInput)
    mostrarNotif(tokenInput.trim() ? "Token salvo neste navegador." : "Token removido.")
  }

  const carregarDados = async () => {
    setCarregando(true)
    try {
      const dataScripts = await lerArquivoRepo<Script[]>("public/data/scripts.json", [])
      if (Array.isArray(dataScripts)) setScripts(dataScripts)
      const dataCodigos = await lerArquivoRepo<CodigoProtegido[]>("public/data/codigos.json", [])
      if (Array.isArray(dataCodigos)) setCodigos(dataCodigos)
    } catch {}
    setCarregando(false)
  }

  const salvarNoGitHub = async (tipo: "scripts" | "codigos", dados: any[]) => {
    if (!temToken()) { avisoSemToken(); return false }
    return salvarJsonRepo(tipo, dados)
  }

  const fazerLogin = () => {
    if (usuario === "SAGAZx" && senha === "SAGAZx999") {
      if (tokenInput.trim()) setGhToken(tokenInput)
      setLogado(true)
      localStorage.setItem("sagazx_admin_logado", "true")
      setErro("")
    } else setErro("Apenas o dono pode acessar.")
  }

  const sair = () => {
    setLogado(false)
    localStorage.removeItem("sagazx_admin_logado")
    router.push(soPath("/"))
  }

  const limparFormulario = () => { setNome(""); setDescricao(""); setJogo(""); setCapa(""); setLoadstring(""); setEditandoId(null) }
  const salvarScript = async () => {
    if (!nome || !descricao || !jogo || !loadstring) { mostrarNotif("Preencha tudo."); return }
    if (salvando) return
    setSalvando(true)
    let atualizados: Script[]
    if (editandoId) atualizados = scripts.map((s) => s.id === editandoId ? { ...s, nome, descricao, jogo, capa: capa || s.capa, loadstring } : s)
    else atualizados = [{ id: Date.now().toString(), nome, descricao, jogo, capa: capa || "https://via.placeholder.com/600x300/111/fff?text=Script", loadstring }, ...scripts]
    if (await salvarNoGitHub("scripts", atualizados)) { setScripts(atualizados); mostrarNotif(editandoId ? "Atualizado!" : "Publicado!"); limparFormulario() }
    else mostrarNotif("Erro ao salvar (confira o token e lib/site.ts).")
    setSalvando(false)
  }
  const editarScript = (s: Script) => { setEditandoId(s.id); setNome(s.nome); setDescricao(s.descricao); setJogo(s.jogo); setCapa(s.capa); setLoadstring(s.loadstring) }
  const apagarScript = async (id: string) => {
    if (!confirm("Apagar?")) return
    const atualizados = scripts.filter((s) => s.id !== id)
    if (await salvarNoGitHub("scripts", atualizados)) setScripts(atualizados)
  }

  const gerarProtecao = async () => {
    if (!codigoBruto || !nomeCodigo) { mostrarNotif("Preencha tudo."); return }
    if (!temToken()) { avisoSemToken(); return }
    const id = editandoCodigoId || gerarIdLetras()
    const nomeArquivo = sanitizarNome(nomeCodigo)
    const link = `/scripts/${nomeArquivo}.lua`
    const salvo = await salvarArquivoRepo(`public/scripts/${nomeArquivo}.lua`, codigoBruto, `Salvando script ${nomeArquivo}.lua via /admin`)
    if (!salvo) { mostrarNotif("Erro ao salvar o .lua (confira o token)."); return }
    let atualizados: CodigoProtegido[]
    if (editandoCodigoId) atualizados = codigos.map((c) => c.id === editandoCodigoId ? { ...c, nome: nomeCodigo, link } : c)
    else atualizados = [{ id, nome: nomeCodigo, link }, ...codigos]
    if (await salvarNoGitHub("codigos", atualizados)) setCodigos(atualizados)
    setCodigoBruto(""); setNomeCodigo(""); setEditandoCodigoId(null)
    mostrarNotif(editandoCodigoId ? "Atualizado!" : "Protegido!")
  }
  const editarCodigo = (c: CodigoProtegido) => {
    setEditandoCodigoId(c.id); setNomeCodigo(c.nome)
    const nomeArquivo = sanitizarNome(c.nome)
    fetch(`${soPath(`/scripts/${nomeArquivo}.lua`)}`).then((r) => r.text()).then(setCodigoBruto).catch(() => setCodigoBruto(""))
  }
  const cancelarEdicaoCodigo = () => { setEditandoCodigoId(null); setNomeCodigo(""); setCodigoBruto("") }
  const copiarRawLink = (link: string) => navigator.clipboard.writeText(`${SITE_URL}${link}`).then(() => { setCopiado("raw-" + link); setTimeout(() => setCopiado(""), 2000) })
  const copiarLoadstring = (link: string) => navigator.clipboard.writeText(`loadstring(game:HttpGet("${SITE_URL}${link}"))()`).then(() => { setCopiado("load-" + link); setTimeout(() => setCopiado(""), 2000) })
  const apagarCodigo = async (id: string) => {
    if (!confirm("Apagar?")) return
    const atualizados = codigos.filter((c) => c.id !== id)
    if (await salvarNoGitHub("codigos", atualizados)) setCodigos(atualizados)
  }

  if (!logado) {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center p-6">
        <div className="bg-gray-900 border border-red-700 rounded-xl p-8 w-full max-w-sm">
          <h1 className="text-3xl font-bold text-red-600 text-center mb-6">Admin SAGAZx</h1>
          <p className="text-gray-400 text-center mb-6 text-sm">Área exclusiva do dono</p>
          <input type="text" placeholder="Usuário" value={usuario} onChange={(e) => setUsuario(e.target.value)} className="w-full bg-black border border-gray-700 rounded p-3 mb-3 text-white" />
          <input type="password" placeholder="Senha" value={senha} onChange={(e) => setSenha(e.target.value)} className="w-full bg-black border border-gray-700 rounded p-3 mb-3 text-white" />
          <input type="password" placeholder="Token GitHub (fine-grained, só p/ salvar)" value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} className="w-full bg-black border border-gray-700 rounded p-3 mb-3 text-white font-mono text-xs" />
          {erro && <p className="text-red-500 text-sm mb-3">{erro}</p>}
          <button onClick={fazerLogin} className="w-full bg-red-700 hover:bg-red-600 py-3 rounded font-bold">Entrar</button>
          <p className="text-gray-500 text-xs mt-3 text-center">Sem token você entra em modo leitura. O token fica só neste navegador.</p>
          <a href={soPath("/")} className="block text-center text-gray-500 text-sm mt-4 hover:underline">← Voltar</a>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-black text-white p-6 pb-20">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-red-600">Admin SAGAZx</h1>
          <button onClick={sair} className="bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded text-sm">Sair</button>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-6 flex flex-wrap gap-2 items-center">
          <p className="text-sm flex-1 min-w-[180px]">{temToken() ? "🟢 Token GitHub salvo neste navegador" : "🔴 Sem token — só leitura"}</p>
          <input type="password" placeholder="github_pat_..." value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} className="flex-1 min-w-[180px] bg-black border border-gray-700 rounded p-2 font-mono text-xs" />
          <button onClick={salvarToken} className="bg-gray-800 hover:bg-gray-700 px-3 py-2 rounded text-sm">Salvar token</button>
        </div>

        <div className="flex gap-2 mb-6 flex-wrap">
          <button onClick={() => setAba("scripts")} className={`flex-1 min-w-[90px] py-3 rounded font-bold text-sm ${aba === "scripts" ? "bg-red-700" : "bg-gray-900 border border-gray-800"}`}>Scripts</button>
          <button onClick={() => setAba("protecao")} className={`flex-1 min-w-[90px] py-3 rounded font-bold text-sm ${aba === "protecao" ? "bg-red-700" : "bg-gray-900 border border-gray-800"}`}>Proteção</button>
        </div>

        {carregando && <p className="text-center text-gray-500 py-4">Carregando...</p>}

        {!carregando && aba === "scripts" && (
          <div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6">
              <h2 className="text-xl font-bold mb-4">{editandoId ? "Editar" : "Novo"}</h2>
              <input type="text" placeholder="Nome" value={nome} onChange={(e) => setNome(e.target.value)} className="w-full bg-black border border-gray-700 rounded p-3 mb-3" />
              <textarea placeholder="Descrição" value={descricao} onChange={(e) => setDescricao(e.target.value)} className="w-full bg-black border border-gray-700 rounded p-3 mb-3 h-24" />
              <input type="text" placeholder="Jogo" value={jogo} onChange={(e) => setJogo(e.target.value)} className="w-full bg-black border border-gray-700 rounded p-3 mb-3" />
              <input type="text" placeholder="URL da capa" value={capa} onChange={(e) => setCapa(e.target.value)} className="w-full bg-black border border-gray-700 rounded p-3 mb-3" />
              {capa && <img src={capa} alt="" className="w-full h-40 object-cover rounded mb-3" />}
              <textarea placeholder="Loadstring" value={loadstring} onChange={(e) => setLoadstring(e.target.value)} className="w-full bg-black border border-gray-700 rounded p-3 mb-3 h-20 font-mono text-sm" />
              <div className="flex gap-2">
                <button onClick={salvarScript} disabled={salvando} className="flex-1 bg-red-700 py-3 rounded font-bold">{salvando ? "..." : editandoId ? "Salvar" : "Publicar"}</button>
                {editandoId && <button onClick={limparFormulario} className="bg-gray-800 px-4 rounded">Cancelar</button>}
              </div>
            </div>
            {scripts.map((s) => (
              <div key={s.id} className="bg-gray-900 border border-gray-800 rounded-lg p-4 flex justify-between items-center mb-2">
                <div className="flex items-center gap-3">
                  {s.capa && <img src={s.capa} alt="" className="w-12 h-12 rounded object-cover" />}
                  <div><p className="font-bold">{s.nome}</p><p className="text-gray-500 text-sm">{s.jogo}</p></div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => editarScript(s)} className="bg-gray-800 px-3 py-1 rounded text-sm">Editar</button>
                  <button onClick={() => apagarScript(s.id)} className="bg-red-900 px-3 py-1 rounded text-sm">Apagar</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {!carregando && aba === "protecao" && (
          <div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6">
              <h2 className="text-xl font-bold mb-4">{editandoCodigoId ? "Editar" : "Proteger"}</h2>
              <input type="text" placeholder="Nome" value={nomeCodigo} onChange={(e) => setNomeCodigo(e.target.value)} className="w-full bg-black border border-gray-700 rounded p-3 mb-3" />
              <EditorCodigo valor={codigoBruto} onChange={setCodigoBruto} />
              <div className="flex gap-2">
                <button onClick={gerarProtecao} className="flex-1 bg-red-700 py-3 rounded font-bold">{editandoCodigoId ? "Salvar" : "Gerar"}</button>
                {editandoCodigoId && <button onClick={cancelarEdicaoCodigo} className="bg-gray-800 px-4 rounded">Cancelar</button>}
              </div>
            </div>
            {codigos.map((c) => (
              <div key={c.id} className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-2">
                <div className="flex justify-between items-center mb-3">
                  <div><p className="font-bold">{c.nome}</p><p className="text-gray-500 text-xs font-mono">ID: {c.id}</p></div>
                  <div className="flex gap-2">
                    <button onClick={() => editarCodigo(c)} className="bg-gray-800 px-3 py-1 rounded text-sm">Editar</button>
                    <button onClick={() => apagarCodigo(c.id)} className="bg-red-900 px-3 py-1 rounded text-sm">Apagar</button>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => copiarRawLink(c.link)} className="flex-1 bg-gray-800 py-2 rounded text-sm font-bold">{copiado === "raw-" + c.link ? "Copiado!" : "Raw Link"}</button>
                  <button onClick={() => copiarLoadstring(c.link)} className="flex-1 bg-red-700 py-2 rounded text-sm font-bold">{copiado === "load-" + c.link ? "Copiado!" : "Loadstring"}</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {notificacao && (
        <div className="fixed bottom-4 left-4 right-4 bg-red-700 text-white p-3 rounded-lg text-center font-bold z-50 max-w-md mx-auto">
          {notificacao}
        </div>
      )}
    </main>
  )
}
