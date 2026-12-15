"use client"

import { useState, useEffect } from "react"
import { BASE_PATH } from "lib/site"

interface Script {
  id: string
  nome: string
  descricao: string
  jogo: string
  capa: string
  loadstring: string
}

export default function Home() {
  const [scripts, setScripts] = useState<Script[]>([])
  const [carregando, setCarregando] = useState(true)
  const [copiado, setCopiado] = useState<string | null>(null)

  const [stats, setStats] = useState({
    execucoesHoje: 0,
    execucoesMes: 0,
  })

  // Stats estático no Pages (era Redis via /api/stats): valores em public/data/stats.json
  useEffect(() => {
    fetch(`${BASE_PATH}/data/stats.json`)
      .then((res) => res.json())
      .then((data) => setStats(data))
      .catch(() => {})
  }, [])

  // Carrega scripts (era /api/ler-dados?tipo=scripts -> sagazx-db; agora JSON público do repo)
  useEffect(() => {
    async function carregar() {
      try {
        const res = await fetch(`${BASE_PATH}/data/scripts.json`)
        const data = await res.json()
        if (Array.isArray(data)) setScripts(data)
      } catch (e) {
        console.error("Erro ao carregar scripts:", e)
      }
      setCarregando(false)
    }
    carregar()
  }, [])

  const copiarLoadstring = (loadstring: string, id: string) => {
    navigator.clipboard.writeText(loadstring).then(() => {
      setCopiado(id)
      setTimeout(() => setCopiado(null), 2000)
    })
  }

  return (
    <main className="min-h-screen bg-black text-white">
      {/* Cabeçalho */}
      <header className="border-b border-red-900/50 p-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <h1 className="text-3xl font-bold text-red-600">SAGAZx</h1>
          <nav className="flex gap-3">
            <a
              href="https://tiktok.com/@sagazx_xd"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-gray-900 border border-red-900/50 text-white px-4 py-2 rounded-lg text-sm font-bold hover:border-red-600 transition"
            >
              TikTok
            </a>
            <a
              href="https://discord.gg/JHHZUtUeT8"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-red-600 transition"
            >
              Discord
            </a>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="text-center py-16 px-4">
        <h2 className="text-4xl md:text-5xl font-bold">
          Potencialize seu jogo com <span className="text-red-600">Eficiência</span>
        </h2>
        <p className="text-gray-400 mt-4 max-w-xl mx-auto">
          Desenvolvido por SAGAZx.
        </p>
      </section>

      {/* Estatísticas (Apenas 2 em uma fila) */}
      <section className="max-w-2xl mx-auto px-4 pb-16">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-900/50 border border-red-900/30 rounded-xl p-6 text-center">
            <p className="text-xs text-gray-500 tracking-widest">EXECUÇÕES HOJE</p>
            <p className="text-3xl font-bold text-red-500 mt-2">{stats.execucoesHoje}</p>
          </div>
          <div className="bg-gray-900/50 border border-red-900/30 rounded-xl p-6 text-center">
            <p className="text-xs text-gray-500 tracking-widest">TOTAL NO MÊS</p>
            <p className="text-3xl font-bold text-red-500 mt-2">{stats.execucoesMes}</p>
          </div>
        </div>
      </section>

      {/* Diferenciais (em uma única fila) */}
      <section className="max-w-4xl mx-auto px-4 pb-16 grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { icon: "⚡", title: "Ótima Experiência", desc: "Sistema leve e rápido, perfeito para usar no dia a dia sem complicação." },
          { icon: "👑", title: "Melhor do Momento", desc: "Um dos melhores, feito para quem quer qualidade, e otimização!" },
        ].map((item) => (
          <div key={item.title} className="bg-gray-900/50 border border-red-900/30 rounded-xl p-6 flex gap-4">
            <div className="text-3xl">{item.icon}</div>
            <div>
              <h3 className="text-xl font-bold">{item.title}</h3>
              <p className="text-gray-400 mt-1">{item.desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Central de Scripts */}
      <section className="max-w-4xl mx-auto px-4 pb-20">
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <span className="w-8 h-1 bg-red-600 rounded"></span>
          Scripts Feitos Por SAGAZx:
        </h2>

        {carregando ? (
          <p className="text-gray-500 text-center py-8">Carregando scripts...</p>
        ) : scripts.length === 0 ? (
          <p className="text-gray-500 text-center py-8">Nenhum script publicado ainda.</p>
        ) : (
          <div className="space-y-6">
            {scripts.map((s) => (
              <div
                key={s.id}
                className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden hover:border-red-600 transition"
              >
                {s.capa && (
                  <img
                    src={s.capa}
                    alt={s.nome}
                    className="w-full h-48 object-cover"
                  />
                )}
                <div className="p-4">
                  <span className="inline-block bg-red-600 text-white text-xs font-bold px-2 py-1 rounded mb-2">
                    {s.jogo.toUpperCase()}
                  </span>
                  <h3 className="text-xl font-bold">{s.nome}</h3>
                  <p className="text-gray-400 text-sm mt-1">{s.descricao}</p>
                  <div className="mt-4">
                    <button
                      onClick={() => copiarLoadstring(s.loadstring, s.id)}
                      className={`w-full py-2 rounded font-bold transition ${
                        copiado === s.id
                          ? "bg-green-600 text-white"
                          : "bg-red-600 text-white hover:bg-red-700"
                      }`}
                    >
                      {copiado === s.id ? "Copiado!" : "Copiar Loadstring"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Rodapé */}
      <footer className="border-t border-red-900/50 p-6 text-center text-gray-500 text-sm">
        <div className="flex justify-center gap-4 mb-4">
          <a
            href="https://tiktok.com/@sagazx_xd"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-red-500 transition"
          >
            TikTok
          </a>
          <a
            href="https://discord.gg/JHHZUtUeT8"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-red-500 transition"
          >
            Discord
          </a>
        </div>
        <p>© {new Date().getFullYear()} SAGAZx. Todos os direitos reservados.</p>
      </footer>
    </main>
  )
}