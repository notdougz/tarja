import type { Etiqueta } from './cobre'
import { semAcento } from './tipos'

export interface Volta {
  /** A resposta em pedaços: texto solto ou dado devolvido. */
  pedacos: { texto: string; rotulo?: string }[]
  /** Etiquetas que a IA inventou, sem dado para devolver. */
  semDono: string[]
}

const chave = (t: string) => semAcento(t).toLowerCase().replace(/[\s_-]+/g, '')

/**
 * Troca as etiquetas da resposta pelos dados de verdade.
 * A IA mexe nelas: escreve em maiúsculas, tira os colchetes, põe negrito. Tudo isso volta.
 */
export function devolve(resposta: string, etiquetas: Etiqueta[]): Volta {
  const porChave = new Map(etiquetas.map((e) => [chave(e.rotulo), e]))
  const tipos = [...new Set(etiquetas.map((e) => e.tipo))]
  const pedacos: Volta['pedacos'] = []
  const semDono = new Set<string>()
  if (!tipos.length) return { pedacos: [{ texto: resposta }], semDono: [] }

  const flexivel = (t: string) => [...semAcento(t)].map((c) => ({ a: '[aáãâ]', e: '[eéê]', i: '[ií]', o: '[oóõô]', u: '[uú]', c: '[cç]' })[c.toLowerCase()] ?? (/[\s-]/.test(c) ? '[\\s-]?' : c)).join('')
  const nomes = tipos.map(flexivel).join('|')
  const re = new RegExp(`(\\\\?\\[)\\s*\\**((?:${nomes})[\\s_-]?\\d{1,3})\\**\\s*\\\\?\\]|(?<![\\p{L}\\d])((?:${nomes})[\\s_]\\d{1,3})(?![\\p{L}\\d]|[.,]\\d)`, 'giu')
  let i = 0
  const solta = (t: string) => {
    if (!t) return
    const ultimo = pedacos.at(-1)
    if (ultimo && !ultimo.rotulo) ultimo.texto += t
    else pedacos.push({ texto: t })
  }
  for (const m of resposta.matchAll(re)) {
    const e = porChave.get(chave(m[2] ?? m[3]))
    if (!e) {
      if (m[2]) semDono.add(m[0])
      continue
    }
    solta(resposta.slice(i, m.index))
    pedacos.push({ texto: e.valor, rotulo: e.rotulo })
    i = m.index + m[0].length
  }
  solta(resposta.slice(i))
  return { pedacos, semDono: [...semDono] }
}
