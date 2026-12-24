import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { it } from 'vitest'
import { acha } from '../src/motor/cobre'

/**
 * Quantos nomes de pessoa passam sem tarja em texto de verdade?
 * LeNER-Br: decisões de tribunais brasileiros com os nomes marcados à mão (Luz de Araujo et al., 2018).
 * As regras foram ajustadas olhando a parte "train". A parte "test" só serve para dar a nota.
 */
const BASE = 'https://raw.githubusercontent.com/peluz/lener-br/master/leNER-Br/'
const TITULO = /^((O|A|OS|AS|Ministr[oa]|Senhor[a]?|Desembargador[a]?|Ju[ií]za?|Dr\.?a?|Sr\.?a?)\s+)+/i

function frases(parte: string): { texto: string; nomes: [number, number][] }[] {
  const caminho = `.nomes/lener-${parte}.conll`
  mkdirSync('.nomes', { recursive: true })
  if (!existsSync(caminho)) writeFileSync(caminho, execFileSync('curl', ['-sSfL', '-m', '60', `${BASE}${parte}/${parte}.conll`], { maxBuffer: 1e8 }))
  return readFileSync(caminho, 'utf8')
    .split(/\n\s*\n/)
    .map((bloco) => {
      let texto = ''
      const nomes: [number, number][] = []
      for (const linha of bloco.split('\n')) {
        const [palavra, marca] = linha.trim().split(' ')
        if (!palavra || !marca) continue
        if (texto && !/^[.,;:)\]!?/]$/.test(palavra) && !/[(/[]$/.test(texto)) texto += ' '
        const inicio = texto.length
        texto += palavra
        if (marca === 'B-PESSOA') nomes.push([inicio, texto.length])
        else if (marca === 'I-PESSOA' && nomes.length) nomes.at(-1)![1] = texto.length
      }
      return { texto, nomes }
    })
    .filter((f) => f.texto)
}

it.each(['train', 'test'])('LeNER-Br, parte %s', (parte) => {
  let nomes = 0
  let inteiros = 0
  let letras = 0
  let cobertas = 0
  let tarjas = 0
  let certas = 0
  for (const f of frases(parte)) {
    const trechos = acha(f.texto)
    for (const [a, b] of f.nomes) {
      const de = a + (TITULO.exec(f.texto.slice(a, b))?.[0].length ?? 0)
      let total = 0
      let sob = 0
      for (let i = de; i < b; i++) {
        if (!/\p{L}/u.test(f.texto[i])) continue
        total++
        if (trechos.some((t) => t.inicio <= i && i < t.fim)) sob++
      }
      nomes++
      letras += total
      cobertas += sob
      if (sob === total) inteiros++
    }
    for (const t of trechos) {
      if (t.tipo !== 'Pessoa') continue
      tarjas++
      if (f.nomes.some(([a, b]) => a < t.fim && t.inicio < b)) certas++
    }
  }
  const p = (n: number) => `${(n * 100).toFixed(1).replace('.', ',')}%`
  console.log(`${parte}: ${nomes} nomes, ${p(inteiros / nomes)} cobertos por inteiro, ${p(cobertas / letras)} das letras. ${tarjas} tarjas, ${p(certas / tarjas)} em nome de verdade.`)
})
