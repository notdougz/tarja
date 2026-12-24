import { expect, it } from 'vitest'
import type { Etiqueta } from '../src/motor/cobre'
import { acha, etiqueta, troca } from '../src/motor/cobre'
import { devolve } from '../src/motor/devolve'

const etiquetas: Etiqueta[] = [
  { rotulo: 'Pessoa 1', tipo: 'Pessoa', valor: 'Noemi Zanetti' },
  { rotulo: 'Pessoa 12', tipo: 'Pessoa', valor: 'Rogério' },
  { rotulo: 'Endereço 1', tipo: 'Endereço', valor: 'Rua das Acácias, 120' },
  { rotulo: 'E-mail 1', tipo: 'E-mail', valor: 'noemi@exemplo.com' },
]
const volta = (t: string) => devolve(t, etiquetas).pedacos.map((p) => p.texto).join('')

it.each([
  ['Olá, [Pessoa 1]!', 'Olá, Noemi Zanetti!'],
  ['OLÁ, [PESSOA 1]!', 'OLÁ, Noemi Zanetti!'],
  ['Olá, **[Pessoa 1]**', 'Olá, **Noemi Zanetti**'],
  ['Olá, [**Pessoa 1**]', 'Olá, Noemi Zanetti'],
  ['Olá, \\[Pessoa 1\\]', 'Olá, Noemi Zanetti'],
  ['Olá, Pessoa 1.', 'Olá, Noemi Zanetti.'],
  ['[Pessoa1] e [pessoa_12]', 'Noemi Zanetti e Rogério'],
  ['Entrega em [Endereco 1], aviso para [Email 1]', 'Entrega em Rua das Acácias, 120, aviso para noemi@exemplo.com'],
])('%s', (antes, depois) => expect(volta(antes)).toBe(depois))

it('avisa da etiqueta que a IA inventou e não mexe nela', () => {
  const r = devolve('Falar com [Pessoa 7].', etiquetas)
  expect(r.semDono).toEqual(['[Pessoa 7]'])
  expect(r.pedacos.map((p) => p.texto).join('')).toBe('Falar com [Pessoa 7].')
})

it('ida e volta devolve o texto original', () => {
  const t = 'Sr. Osvaldo Teles, CPF 123.456.789-09, mora na Rua das Flores, 45. Osvaldo Teles pagou.'
  const e = etiqueta(t, acha(t))
  expect(devolve(troca(t, e.cobertos), e.etiquetas).pedacos.map((p) => p.texto).join('')).toBe(t)
})
