"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { WORKER_URL, soPath } from "lib/site"

// NOTA GitHub Pages: mesma tela da Vercel, sem servidor por trás.
// - Comandos: fetch direto no Cloudflare Worker (era proxy /api/comandos). Se o
//   Worker não tiver CORS liberado, o navegador bloqueia — aí é 1 ajuste no Worker.
// - Login/contas/cooldowns/whitelist/descoberta dependiam de servidor (Redis +
//   sagazx-db). No Pages só o admin (SAGAZx) entra, checagem local; whitelist e
//   cooldowns ficam no navegador. Pra voltar contas de player, precisa de backend
//   próprio (ex.: Worker + KV) — ver README-GITHUB-PAGES.md.

const PERMISSOES_PADRAO = {
  kill: true, kick: true, mensagem: true, falar: true,
  rejoin: false, executar: false,
  killall: false, kickall: false, rejoinall: false, allmsg: false,
}
const COOLDOWNS_PADRAO = {
  kill: 60, kick: 60, mensagem: 60, falar: 60,
  rejoin: 60, executar: 60,
  killall: 60, kickall: 60, rejoinall: 60, allmsg: 60,
}

function AvatarImg({ userId, className }: { userId: any; className?: string }) {
  const [src, setSrc] = useState("https://www.roblox.com/favicon.ico")
  useEffect(() => {
    let vivo = true
    fetch(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${userId}&size=150x150&format=Png&isCircular=true`)
      .then((r) => r.json())
      .then((data) => { if (vivo && data?.data?.[0]?.imageUrl) setSrc(data.data[0].imageUrl) })
      .catch(() => {})
    return () => { vivo = false }
  }, [userId])
  return <img src={src} alt="" className={className} />
}

export default function AdmPage() {
  const [logado, setLogado] = useState(false)
  const [tipoConta, setTipoConta] = useState<"admin" | "player" | "">("")
  const [usuarioLogado, setUsuarioLogado] = useState("")
  const [usuario, setUsuario] = useState("")
  const [senha, setSenha] = useState("")
  const [erro, setErro] = useState("")
  const [aba, setAba] = useState<"players" | "comandos" | "all" | "whitelist">("players")

  const [playersAtivos, setPlayersAtivos] = useState<any[]>([])
  const [buscando, setBuscando] = useState(false)
  const [tempoBusca, setTempoBusca] = useState(0)

  const [playerSelecionado, setPlayerSelecionado] = useState<any>(null)
  const [dropdownAberto, setDropdownAberto] = useState(false)
  const [pesquisaDropdown, setPesquisaDropdown] = useState("")
  const [textoMensagemPlayer, setTextoMensagemPlayer] = useState("")
  const [duracaoNotif, setDuracaoNotif] = useState("5")
  const [textoFalarPlayer, setTextoFalarPlayer] = useState("")
  const [codigoExecutar, setCodigoExecutar] = useState("")

  const [textoAll, setTextoAll] = useState("")
  const [codigoAleatorio, setCodigoAleatorio] = useState("")
  const [qtdAleatoria, setQtdAleatoria] = useState("")
  const [whitelist, setWhitelist] = useState<string[]>([])
  const [novoWhitelist, setNovoWhitelist] = useState("")

  const [copiado, setCopiado] = useState("")
  const [notificacao, setNotificacao] = useState("")
  const [cooldownsUso, setCooldownsUso] = useState<any>({})
  const [agora, setAgora] = useState(Date.now())
  const [permissoes, setPermissoes] = useState<any>(PERMISSOES_PADRAO)
  const [cooldowns, setCooldowns] = useState<any>(COOLDOWNS_PADRAO)

  const router = useRouter()

  const mostrarNotif = (msg: string) => {
    setNotificacao(msg)
    setTimeout(() => setNotificacao(""), 3000)
  }

  useEffect(() => {
    const interval = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const logadoSalvo = localStorage.getItem("sagazx_adm_logado")
    const tipoSalvo = localStorage.getItem("sagazx_adm_tipo")
    const usuarioSalvo = localStorage.getItem("sagazx_adm_usuario")
    const permSalvas = localStorage.getItem("sagazx_adm_permissoes")
    const cdSalvos = localStorage.getItem("sagazx_adm_cooldowns")
    if (logadoSalvo === "true" && tipoSalvo) {
      setLogado(true)
      setTipoConta(tipoSalvo as any)
      setUsuarioLogado(usuarioSalvo || "")
      if (permSalvas) setPermissoes(JSON.parse(permSalvas))
      if (cdSalvos) setCooldowns(JSON.parse(cdSalvos))
    }
    try { setWhitelist(JSON.parse(localStorage.getItem("sagazx_whitelist") || "[]")) } catch {}
  }, [])

  const salvarWhitelist = async (novaLista: string[]) => {
    setWhitelist(novaLista)
    localStorage.setItem("sagazx_whitelist", JSON.stringify(novaLista))
  }

  const fazerLogin = () => {
    // Era POST /api/contas (sagazx-db). No Pages só o admin entra, e é só cosmético:
    // qualquer um que abrir o código vê a senha — não trate isso como segurança.
    if (usuario === "SAGAZx" && senha === "SAGAZx999") {
      setLogado(true)
      setTipoConta("admin")
      setUsuarioLogado("SAGAZx")
      setPermissoes(PERMISSOES_PADRAO)
      setCooldowns(COOLDOWNS_PADRAO)
      localStorage.setItem("sagazx_adm_logado", "true")
      localStorage.setItem("sagazx_adm_tipo", "admin")
      localStorage.setItem("sagazx_adm_usuario", "SAGAZx")
      localStorage.setItem("sagazx_adm_permissoes", JSON.stringify(PERMISSOES_PADRAO))
      localStorage.setItem("sagazx_adm_cooldowns", JSON.stringify(COOLDOWNS_PADRAO))
      setErro("")
    } else {
      setErro("Conta inválida. No GitHub Pages só o admin entra (contas de player precisam de backend).")
    }
  }

  const sair = () => {
    setLogado(false)
    setTipoConta("")
    setUsuarioLogado("")
    localStorage.removeItem("sagazx_adm_logado")
    localStorage.removeItem("sagazx_adm_tipo")
    localStorage.removeItem("sagazx_adm_usuario")
    localStorage.removeItem("sagazx_adm_permissoes")
    localStorage.removeItem("sagazx_adm_cooldowns")
    router.push(soPath("/"))
  }

  const iniciarBusca = async () => {
    if (buscando) return
    setBuscando(true)
    setTempoBusca(30)
    setPlayersAtivos([])
    setPlayerSelecionado(null)
    try {
      await fetch(`${WORKER_URL}/send-comando`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alvo: "all", comando: "discover", texto: "", cmdId: "discover_" + Date.now(), autor: "SAGAZx" }),
      })
      let tempo = 30
      const interval = setInterval(() => {
        tempo -= 2
        setTempoBusca(tempo)
        if (tempo <= 0) {
          clearInterval(interval)
          setBuscando(false)
          mostrarNotif("Busca enviada. A lista de players depende dos Lua registrarem no Worker (antes era Redis via /api).")
        }
      }, 2000)
    } catch {
      mostrarNotif("Erro ao iniciar busca (Worker/CORS?).")
      setBuscando(false)
    }
  }

  const podeUsar = (comando: string) => {
    if (tipoConta === "admin") return true
    return permissoes[comando] === true
  }

  const emCooldown = (comando: string) => {
    if (tipoConta === "admin") return false
    const ultimo = cooldownsUso[usuarioLogado]?.[comando]
    if (!ultimo) return false
    const minutos = cooldowns[comando] ?? 60
    return agora - new Date(ultimo).getTime() < minutos * 60 * 1000
  }

  const tempoRestante = (comando: string) => {
    const ultimo = cooldownsUso[usuarioLogado]?.[comando]
    if (!ultimo) return 0
    const minutos = cooldowns[comando] ?? 60
    const restante = minutos * 60 * 1000 - (agora - new Date(ultimo).getTime())
    return restante > 0 ? Math.ceil(restante / 1000) : 0
  }

  const formatarTempo = (segundos: number) => {
    const h = Math.floor(segundos / 3600)
    const m = Math.floor((segundos % 3600) / 60)
    const s = segundos % 60
    if (h > 0) return `${h}h ${m}m`
    if (m > 0) return `${m}m ${s}s`
    return `${s}s`
  }

  const enviarComando = async (alvo: string, comando: string, texto?: string, extra?: any) => {
    if (!podeUsar(comando)) { mostrarNotif(`Você não tem permissão.`); return }
    if (emCooldown(comando)) { mostrarNotif(`Aguarde ${formatarTempo(tempoRestante(comando))}.`); return }
    try {
      const res = await fetch(`${WORKER_URL}/send-comando`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alvo: String(alvo), comando, texto: texto || "", autor: usuarioLogado || "SAGAZx", ...extra }),
      })
      if (!res.ok) { mostrarNotif("Erro ao enviar (Worker/CORS?)"); return }
      mostrarNotif(`Comando "${comando}" enviado!`)
      setCooldownsUso((prev: any) => ({
        ...prev,
        [usuarioLogado]: { ...(prev[usuarioLogado] || {}), [comando]: new Date().toISOString() },
      }))
    } catch { mostrarNotif("Erro ao enviar comando (Worker/CORS?)") }
  }

  const copiarScriptTeleporte = (p: any) => {
    const script = `game:GetService("TeleportService"):TeleportToPlaceInstance(${p.placeId}, "${p.jobId}", game.Players.LocalPlayer)`
    navigator.clipboard.writeText(script).then(() => {
      setCopiado("tp-" + p.userId)
      setTimeout(() => setCopiado(""), 3000)
    })
  }

  const isAdmin = tipoConta === "admin"
  const playersFiltrados = playersAtivos.filter((p) => p.nome.toLowerCase().includes(pesquisaDropdown.toLowerCase()))

  if (!logado) {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center p-6">
        <div className="bg-gray-900 border border-red-700 rounded-xl p-8 w-full max-w-sm">
          <h1 className="text-3xl font-bold text-red-600 text-center mb-6">ADM SAGAZx</h1>
          <input type="text" placeholder="Usuário" value={usuario} onChange={(e) => setUsuario(e.target.value)} className="w-full bg-black border border-gray-700 rounded p-3 mb-3 text-white" />
          <input type="password" placeholder="Senha" value={senha} onChange={(e) => setSenha(e.target.value)} className="w-full bg-black border border-gray-700 rounded p-3 mb-3 text-white" />
          {erro && <p className="text-red-500 text-sm mb-3">{erro}</p>}
          <button onClick={fazerLogin} className="w-full bg-red-700 hover:bg-red-600 py-3 rounded font-bold">Entrar</button>
          <a href={soPath("/")} className="block text-center text-gray-500 text-sm mt-4 hover:underline">← Voltar</a>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-black text-white p-6 pb-20">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-red-600">ADM SAGAZx</h1>
          <button onClick={sair} className="bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded text-sm">Sair</button>
        </div>

        <div className="flex gap-2 mb-6 flex-wrap">
          <button onClick={() => setAba("players")} className={`flex-1 min-w-[80px] py-3 rounded font-bold text-sm ${aba === "players" ? "bg-red-700" : "bg-gray-900 border border-gray-800"}`}>Players</button>
          <button onClick={() => setAba("comandos")} className={`flex-1 min-w-[80px] py-3 rounded font-bold text-sm ${aba === "comandos" ? "bg-red-700" : "bg-gray-900 border border-gray-800"}`}>Comandos</button>
          <button onClick={() => setAba("all")} className={`flex-1 min-w-[80px] py-3 rounded font-bold text-sm ${aba === "all" ? "bg-red-700" : "bg-gray-900 border border-gray-800"}`}>All</button>
          {isAdmin && (
            <button onClick={() => setAba("whitelist")} className={`flex-1 min-w-[80px] py-3 rounded font-bold text-sm ${aba === "whitelist" ? "bg-red-700" : "bg-gray-900 border border-gray-800"}`}>Whitelist</button>
          )}
        </div>

        {aba === "players" && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Players Encontrados ({playersAtivos.length})</h2>
              <button
                onClick={iniciarBusca}
                disabled={buscando}
                className={`px-4 py-2 rounded font-bold transition ${buscando ? "bg-orange-600 cursor-not-allowed" : "bg-red-700 hover:bg-red-600"}`}
              >
                {buscando ? `Buscando... (${tempoBusca}s)` : "Procurar Jogadores"}
              </button>
            </div>

            {buscando && (
              <div className="bg-gray-900 border border-orange-500 rounded-xl p-4 mb-4 text-center">
                <p className="text-orange-400 font-bold animate-pulse">Enviando comando de descoberta pro Worker...</p>
                <p className="text-gray-400 text-sm mt-2">Aguardando respostas dos scripts Lua.</p>
              </div>
            )}

            {playersFiltrados.length === 0 && !buscando ? (
              <p className="text-gray-500">Nenhum player encontrado. Clique em "Procurar Jogadores".</p>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {playersFiltrados.map((p: any) => (
                  <div key={p.userId} className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
                    <AvatarImg userId={p.userId} className="w-16 h-16 rounded-full mx-auto mb-2 object-cover border-2 border-red-600" />
                    <p className="font-bold text-sm">{p.nome}</p>
                    <p className="text-gray-500 text-xs mb-2">ID: {p.userId}</p>
                    <button onClick={() => copiarScriptTeleporte(p)} className="w-full bg-red-700 hover:bg-red-600 py-1 rounded text-xs font-bold text-white">
                      {copiado === "tp-" + p.userId ? "Copiado!" : "Copiar Teleporte"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {aba === "comandos" && (
          <div>
            <div className="relative mb-4">
              <label className="text-sm text-gray-400 block mb-2">Selecionar Player</label>
              <button onClick={() => setDropdownAberto(!dropdownAberto)} className="w-full bg-gray-900 border border-gray-700 rounded p-3 text-left flex items-center gap-3">
                {playerSelecionado ? (
                  <>
                    <AvatarImg userId={playerSelecionado.userId} className="w-8 h-8 rounded-full" />
                    <span>{playerSelecionado.nome} — {playerSelecionado.nomeJogo || "?"}</span>
                  </>
                ) : (
                  <span className="text-gray-500">-- Escolha um player --</span>
                )}
              </button>
              {dropdownAberto && (
                <div className="absolute z-20 w-full mt-1 bg-gray-900 border border-gray-700 rounded max-h-72 overflow-y-auto">
                  <input type="text" placeholder="Pesquisar..." value={pesquisaDropdown} onChange={(e) => setPesquisaDropdown(e.target.value)} className="w-full bg-black border-b border-gray-700 p-2 text-sm" />
                  {playersFiltrados.length === 0 ? (
                    <p className="p-3 text-gray-500 text-sm">Nenhum player encontrado.</p>
                  ) : (
                    playersFiltrados.map((p) => (
                      <button key={p.userId} onClick={() => { setPlayerSelecionado(p); setDropdownAberto(false); setPesquisaDropdown("") }} className="w-full flex items-center gap-3 p-2 hover:bg-gray-800 text-left">
                        <AvatarImg userId={p.userId} className="w-8 h-8 rounded-full" />
                        <span>{p.nome} — {p.nomeJogo || "?"}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {playerSelecionado && (
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-4">
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <button onClick={() => enviarComando(String(playerSelecionado.userId), "kill")} disabled={!podeUsar("kill") || emCooldown("kill")} className={`py-2 rounded text-sm font-bold ${!podeUsar("kill") ? "bg-gray-800 text-gray-600" : emCooldown("kill") ? "bg-gray-800 text-gray-500" : "bg-red-900"}`}>
                    {!podeUsar("kill") ? "🔒 Kill" : emCooldown("kill") ? `🔒 ${formatarTempo(tempoRestante("kill"))}` : "Kill"}
                  </button>
                  <button onClick={() => { const m = prompt("Mensagem do kick:"); if (m !== null) enviarComando(String(playerSelecionado.userId), "kick", m) }} disabled={!podeUsar("kick") || emCooldown("kick")} className={`py-2 rounded text-sm font-bold ${!podeUsar("kick") ? "bg-gray-800 text-gray-600" : emCooldown("kick") ? "bg-gray-800 text-gray-500" : "bg-orange-900"}`}>
                    {!podeUsar("kick") ? "🔒 Kick" : emCooldown("kick") ? `🔒 ${formatarTempo(tempoRestante("kick"))}` : "Kick"}
                  </button>
                  <button onClick={() => enviarComando(String(playerSelecionado.userId), "rejoin")} disabled={!podeUsar("rejoin")} className={`py-2 rounded text-sm font-bold ${!podeUsar("rejoin") ? "bg-gray-800 text-gray-600" : "bg-purple-900"}`}>
                    {!podeUsar("rejoin") ? "🔒 Rejoin" : "Rejoin"}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 mb-3">
                  <input type="text" placeholder="Mensagem da Notificação" value={textoMensagemPlayer} onChange={(e) => setTextoMensagemPlayer(e.target.value)} className="w-full bg-black border border-gray-700 rounded p-2 text-sm" />
                  <div className="flex gap-2">
                    <input type="number" placeholder="Duração (s)" value={duracaoNotif} onChange={(e) => setDuracaoNotif(e.target.value)} className="w-1/3 bg-black border border-gray-700 rounded p-2 text-sm" />
                    <button onClick={() => { if (textoMensagemPlayer) { enviarComando(String(playerSelecionado.userId), "mensagem", textoMensagemPlayer, { duracao: parseInt(duracaoNotif) || 5 }); setTextoMensagemPlayer("") } }} disabled={!podeUsar("mensagem") || emCooldown("mensagem")} className={`flex-1 py-2 rounded text-sm font-bold ${!podeUsar("mensagem") ? "bg-gray-800 text-gray-600" : emCooldown("mensagem") ? "bg-gray-800 text-gray-500" : "bg-red-700"}`}>
                      {!podeUsar("mensagem") ? "🔒 Notificação" : emCooldown("mensagem") ? `🔒 ${formatarTempo(tempoRestante("mensagem"))}` : "Enviar Notificação"}
                    </button>
                  </div>
                </div>

                <div className="mb-4">
                  <input type="text" placeholder="Falar pelo player no chat..." value={textoFalarPlayer} onChange={(e) => setTextoFalarPlayer(e.target.value)} className="w-full bg-black border border-gray-700 rounded p-2 text-sm" />
                  <button onClick={() => { if (textoFalarPlayer) { enviarComando(String(playerSelecionado.userId), "falar", textoFalarPlayer); setTextoFalarPlayer("") } }} disabled={!podeUsar("falar")} className={`w-full py-2 rounded text-sm font-bold mt-2 ${!podeUsar("falar") ? "bg-gray-800 text-gray-600" : "bg-red-700"}`}>
                    {!podeUsar("falar") ? "🔒 Enviar como player" : "Enviar como player"}
                  </button>
                </div>

                <div>
                  <textarea placeholder="Código Lua para executar no player..." value={codigoExecutar} onChange={(e) => setCodigoExecutar(e.target.value)} className="w-full bg-black border border-gray-700 rounded p-2 text-sm font-mono h-32" />
                  <button onClick={() => { if (codigoExecutar) { enviarComando(String(playerSelecionado.userId), "executar", codigoExecutar); setCodigoExecutar("") } }} disabled={!podeUsar("executar")} className={`w-full py-2 rounded text-sm font-bold mt-2 ${!podeUsar("executar") ? "bg-gray-800 text-gray-600" : "bg-red-700"}`}>
                    {!podeUsar("executar") ? "🔒 Executar Código" : "Executar Código"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {aba === "all" && (
          <div>
            <h2 className="text-xl font-bold mb-4">Global</h2>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-4">
              <div className="flex gap-2 mb-3">
                <input type="text" placeholder="Mensagem para todos..." value={textoAll} onChange={(e) => setTextoAll(e.target.value)} className="flex-1 bg-black border border-gray-700 rounded p-2 text-sm" />
                <button onClick={() => { if (textoAll) { enviarComando("all", "allmsg", textoAll); setTextoAll("") } }} disabled={!podeUsar("allmsg") || emCooldown("allmsg")} className={`px-4 rounded font-bold text-sm ${!podeUsar("allmsg") ? "bg-gray-800 text-gray-600" : emCooldown("allmsg") ? "bg-gray-800 text-gray-500" : "bg-red-700"}`}>
                  {!podeUsar("allmsg") ? "🔒" : emCooldown("allmsg") ? `🔒 ${formatarTempo(tempoRestante("allmsg"))}` : "Enviar"}
                </button>
              </div>
              {isAdmin && (
                <div className="grid grid-cols-3 gap-2">
                  <button onClick={() => enviarComando("all", "kill")} className="py-2 rounded font-bold text-sm bg-red-900">Kill All</button>
                  <button onClick={() => { const m = prompt("Motivo kick all:"); if (m !== null) enviarComando("all", "kick", m) }} className="py-2 rounded font-bold text-sm bg-orange-900">Kick All</button>
                  <button onClick={() => enviarComando("all", "rejoinall")} className="bg-purple-900 py-2 rounded font-bold text-sm">Rejoin All</button>
                </div>
              )}
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-4">
              <h3 className="font-bold mb-2">Executar Código</h3>
              <textarea placeholder="Código Lua..." value={codigoAleatorio} onChange={(e) => setCodigoAleatorio(e.target.value)} className="w-full bg-black border border-gray-700 rounded p-2 text-sm font-mono h-32 mb-2" />
              <div className="flex gap-2 mb-2">
                <input type="number" placeholder="Nº de players" value={qtdAleatoria} onChange={(e) => setQtdAleatoria(e.target.value)} className="w-1/3 bg-black border border-gray-700 rounded p-2 text-sm" />
                <button onClick={() => { if (!codigoAleatorio || !qtdAleatoria) { mostrarNotif("Preencha código e quantidade."); return } const qtd = parseInt(qtdAleatoria); const sorteados = [...playersAtivos].sort(() => Math.random() - 0.5).slice(0, qtd); sorteados.forEach((p) => enviarComando(String(p.userId), "executar", codigoAleatorio)); mostrarNotif(`Executando em ${sorteados.length} players.`) }} disabled={!podeUsar("executar")} className={`flex-1 py-2 rounded font-bold text-sm ${!podeUsar("executar") ? "bg-gray-800 text-gray-600" : "bg-red-700"}`}>
                  {!podeUsar("executar") ? "🔒 Executar em X" : "Executar em X"}
                </button>
              </div>
              <button onClick={() => { if (!codigoAleatorio) { mostrarNotif("Cole o código."); return } enviarComando("all", "executar", codigoAleatorio) }} disabled={!podeUsar("executar")} className={`w-full py-2 rounded font-bold text-sm ${!podeUsar("executar") ? "bg-gray-800 text-gray-600" : "bg-red-700"}`}>
                {!podeUsar("executar") ? "🔒 Executar All" : "Executar All"}
              </button>
            </div>
          </div>
        )}

        {aba === "whitelist" && isAdmin && (
          <div>
            <h2 className="text-xl font-bold mb-4">Whitelist</h2>
            <p className="text-gray-500 text-sm mb-4">Players nesta lista NÃO recebem kill/kick/rejoin. (Só neste navegador, por enquanto.)</p>
            <div className="flex gap-2 mb-4">
              <input type="text" placeholder="Nome do player" value={novoWhitelist} onChange={(e) => setNovoWhitelist(e.target.value)} className="flex-1 bg-black border border-gray-700 rounded p-3" />
              <button onClick={() => { if (novoWhitelist) { salvarWhitelist([...whitelist, novoWhitelist]); setNovoWhitelist("") } }} className="bg-red-700 px-4 rounded font-bold">Adicionar</button>
            </div>
            {whitelist.map((w) => (
              <div key={w} className="bg-gray-900 border border-gray-800 rounded-lg p-3 mb-2 flex justify-between items-center">
                <p>{w}</p>
                <button onClick={() => salvarWhitelist(whitelist.filter((x) => x !== w))} className="bg-red-900 px-3 py-1 rounded text-sm">Remover</button>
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
