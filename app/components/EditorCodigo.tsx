"use client"

import { useRef, useState } from "react"

interface EditorCodigoProps {
  valor: string
  onChange: (valor: string) => void
}

export function EditorCodigo({ valor, onChange }: EditorCodigoProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const numerosRef = useRef<HTMLDivElement>(null)
  const [linhaIr, setLinhaIr] = useState("")

  const linhas = valor.split("\n")
  const totalLinhas = linhas.length

  const irParaLinha = () => {
    const num = parseInt(linhaIr)
    if (isNaN(num) || num < 1 || num > totalLinhas) {
      alert(`Digite um número entre 1 e ${totalLinhas}`)
      return
    }
    if (!textareaRef.current) return

    let posicao = 0
    for (let i = 0; i < num - 1; i++) {
      posicao += linhas[i].length + 1
    }

    textareaRef.current.focus()
    textareaRef.current.setSelectionRange(posicao, posicao)

    const alturaLinha = 20
    textareaRef.current.scrollTop = (num - 5) * alturaLinha
    if (numerosRef.current) {
      numerosRef.current.scrollTop = (num - 5) * alturaLinha
    }
  }

  const sincronizarScroll = () => {
    if (numerosRef.current && textareaRef.current) {
      numerosRef.current.scrollTop = textareaRef.current.scrollTop
    }
  }

  return (
    <div className="mb-3">
      {/* Menu de navegação */}
      <div className="flex gap-2 mb-2">
        <input
          type="number"
          placeholder={`Ir para linha (1-${totalLinhas})`}
          value={linhaIr}
          onChange={(e) => setLinhaIr(e.target.value)}
          className="flex-1 bg-black border border-gray-700 rounded p-2 text-sm"
          min={1}
          max={totalLinhas}
        />
        <button
          onClick={irParaLinha}
          className="bg-gray-800 hover:bg-gray-700 px-4 rounded text-sm font-bold"
        >
          Ir
        </button>
      </div>

      {/* Editor com números de linha */}
      <div
        className="flex bg-black border border-gray-700 rounded overflow-hidden"
        style={{ height: "300px", resize: "vertical", overflow: "auto" }}
      >
        {/* Coluna de números (à esquerda) */}
        <div
          ref={numerosRef}
          className="bg-gray-950 text-gray-500 text-xs font-mono py-3 px-2 text-right select-none overflow-hidden border-r border-gray-800"
          style={{ minWidth: "45px", lineHeight: "20px" }}
        >
          {linhas.map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={valor}
          onChange={(e) => onChange(e.target.value)}
          onScroll={sincronizarScroll}
          spellCheck={false}
          className="flex-1 bg-black text-white font-mono text-xs p-3 outline-none resize-none"
          style={{ lineHeight: "20px" }}
          placeholder="Cole aqui o código Lua bruto"
        />
      </div>

      <p className="text-gray-500 text-xs mt-1">
        {totalLinhas} linha{totalLinhas !== 1 ? "s" : ""}
      </p>
    </div>
  )
}