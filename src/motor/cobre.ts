import { achaPadroes } from './padroes'
import { achaPessoas, ehPalavra } from './pessoas'
import { semAcento, type Tipo, type Trecho } from './tipos'

/** Um dado e a etiqueta que vai no lugar dele. */
export interface Etiqueta {
  rotulo: string
  tipo: Tipo
  /** A forma mais completa que apareceu no texto. É ela que volta na resposta. */
  valor: string
}

export interface Coberto extends Trecho {
  etiqueta: string
}

export function acha(texto: string): Trecho[] {
  const padroes = achaPadroes(texto)
  const pessoas = achaPessoas(texto, (a, b) => padroes.some((p) => p.inicio < b && a < p.fim))
  return repete(texto, [...padroes, ...pessoas].sort((a, b) => a.inicio - b.inicio))
}

const letra = /[\p{L}\d]/u

/** Um dado achado uma vez é procurado no texto todo: o nome sem pista na segunda linha também some. */
function repete(texto: string, trechos: Trecho[]): Trecho[] {
  const saida = [...trechos]
  const livre = (a: number, b: number) => !saida.some((s) => s.inicio < b && a < s.fim)
  const vistos = new Set<string>()
  const procura = (alvo: string, tipo: Tipo, chave: string) => {
    if (alvo.length < 3 || vistos.has(alvo)) return
    vistos.add(alvo)
    for (let i = texto.indexOf(alvo); i >= 0; i = texto.indexOf(alvo, i + alvo.length)) {
      const f = i + alvo.length
      if (letra.test(texto[i - 1] ?? ' ') || letra.test(texto[f] ?? ' ') || !livre(i, f)) continue
      saida.push({ inicio: i, fim: f, tipo, chave })
    }
  }
  for (const t of trechos) {
    const valor = texto.slice(t.inicio, t.fim)
    procura(valor, t.tipo, t.chave)
    if (t.tipo !== 'Pessoa') continue
    // Partes do nome completo: "Dona Noemi" e "sra. Zanetti" são a mesma pessoa.
    const partes = valor.split(/\s+/).filter((p) => p.length > 3 && /^\p{Lu}/u.test(p) && !ehPalavra(p))
    if (partes.length > 1) for (const p of partes) if (p !== p.toUpperCase() || valor === valor.toUpperCase()) procura(p, 'Pessoa', semAcento(p).toLowerCase())
  }
  return saida.sort((a, b) => a.inicio - b.inicio)
}

/** Dá uma etiqueta a cada dado. O mesmo dado recebe sempre a mesma, para a IA não se perder. */
export function etiqueta(texto: string, trechos: Trecho[]): { cobertos: Coberto[]; etiquetas: Etiqueta[] } {
  const donos = junta(trechos)
  const quantos = new Map<Tipo, number>()
  const porChave = new Map<string, Etiqueta>()
  const etiquetas: Etiqueta[] = []
  const cobertos = trechos.map((t) => {
    const chave = `${t.tipo}|${donos.get(t.chave) ?? t.chave}`
    const valor = texto.slice(t.inicio, t.fim)
    let e = porChave.get(chave)
    if (!e) {
      const n = (quantos.get(t.tipo) ?? 0) + 1
      quantos.set(t.tipo, n)
      e = { rotulo: `${t.tipo} ${n}`, tipo: t.tipo, valor }
      porChave.set(chave, e)
      etiquetas.push(e)
    } else if (valor.length > e.valor.length && t.tipo === 'Pessoa') e.valor = valor
    return { ...t, etiqueta: e.rotulo }
  })
  return { cobertos, etiquetas }
}

/**
 * "Noemi" e "Noemi Zanetti" ganham a mesma etiqueta quando só existe uma Noemi no texto.
 * Com duas, cada uma fica com a sua: trocar uma pessoa pela outra seria pior que repetir.
 */
function junta(trechos: Trecho[]): Map<string, string> {
  const chaves = [...new Set(trechos.filter((t) => t.tipo === 'Pessoa').map((t) => t.chave))]
  const donos = new Map<string, string>()
  for (const c of chaves) {
    const partes = c.split(' ')
    const maiores = chaves.filter((o) => {
      if (o === c) return false
      const outras = o.split(' ')
      return outras.length > partes.length && partes.every((p) => outras.includes(p))
    })
    // Entre "Ana Souza" e "Ana Paula Souza Lima", vale a mais completa, se uma contém a outra.
    const maior = maiores.sort((a, b) => b.length - a.length)[0]
    if (maior && maiores.every((m) => m.split(' ').every((p) => maior.split(' ').includes(p)))) donos.set(c, maior)
  }
  return donos
}

/** O texto que pode ir para a IA. */
export function troca(texto: string, cobertos: Coberto[]): string {
  let saida = ''
  let i = 0
  for (const c of cobertos) {
    saida += texto.slice(i, c.inicio) + `[${c.etiqueta}]`
    i = c.fim
  }
  return saida + texto.slice(i)
}

export const AVISO_PARA_IA = 'Mantenha as etiquetas entre colchetes, como [Pessoa 1], exatamente como estão.'
