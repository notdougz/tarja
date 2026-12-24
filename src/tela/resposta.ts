import type { Etiqueta } from '../motor/cobre'
import { devolve } from '../motor/devolve'
import { cria } from './dom'

/** Mostra a resposta da IA com os dados de volta. Devolve o texto pronto para copiar. */
export function mostraResposta(tela: HTMLElement, aviso: HTMLElement, resposta: string, etiquetas: Etiqueta[]): string {
  const { pedacos, semDono } = devolve(resposta, etiquetas)
  tela.replaceChildren(
    ...pedacos.map((p, n) => {
      if (!p.rotulo) return document.createTextNode(p.texto)
      const m = cria('mark', { className: 'volta', title: p.rotulo }, p.texto)
      m.style.setProperty('--ordem', String(Math.min(n, 14)))
      return m
    }),
  )
  const voltou = pedacos.some((p) => p.rotulo)
  aviso.textContent = semDono.length
    ? `A IA inventou ${semDono.slice(0, 3).join(', ')}. Isso não estava no seu texto, confira.`
    : voltou || !etiquetas.length
      ? ''
      : 'Não achei nenhuma etiqueta nesta resposta. Ela é do texto ao lado?'
  aviso.hidden = !aviso.textContent
  return pedacos.map((p) => p.texto).join('')
}
