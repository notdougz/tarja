import { describe, expect, it } from 'vitest'
import { acha, etiqueta, troca } from '../src/motor/cobre'
import { cnpj, cpf } from '../src/motor/digitos'

const vai = (t: string) => troca(t, etiqueta(t, acha(t)).cobertos)
const dados = (t: string) => Object.fromEntries(etiqueta(t, acha(t)).etiquetas.map((e) => [e.rotulo, e.valor]))

describe('dígitos', () => {
  it('confere CPF e CNPJ, inclusive o CNPJ com letras', () => {
    expect(cpf('123.456.789-09')).toBe(true)
    expect(cpf('123.456.789-00')).toBe(false)
    expect(cpf('111.111.111-11')).toBe(false)
    expect(cnpj('11.222.333/0001-81')).toBe(true)
    expect(cnpj('12.ABC.345/01DE-35')).toBe(true)
    expect(cnpj('12.ABC.345/01DE-36')).toBe(false)
  })
})

describe('mensagem de cliente', () => {
  const t =
    'Aqui é a Noemi Zanetti, CPF 123.456.789-09. Comprei uma geladeira dia 12/11 por R$ 3.489,00 e falei com o Rogério. ' +
    'Meu telefone é (11) 98765-4321 e moro na Rua das Acácias, 120, apto 31, Jardim Sol, CEP 04567-890. ' +
    'Meu e-mail é noemi.zanetti@exemplo.com. Noemi'

  it('cobre o que identifica e deixa o resto', () => {
    expect(vai(t)).toBe(
      'Aqui é a [Pessoa 1], CPF [CPF 1]. Comprei uma geladeira dia 12/11 por R$ 3.489,00 e falei com o [Pessoa 2]. ' +
        'Meu telefone é [Telefone 1] e moro na [Endereço 1], CEP [CEP 1]. Meu e-mail é [E-mail 1]. [Pessoa 1]',
    )
  })
  it('guarda a forma mais completa do nome', () => expect(dados(t)['Pessoa 1']).toBe('Noemi Zanetti'))
})

describe('números', () => {
  it.each([
    ['cpf dela é 12345678909', 'CPF'],
    ['CPF: 123.456.789-00 (com o dígito errado também)', 'CPF'],
    ['CNPJ 11.222.333/0001-81', 'CNPJ'],
    ['CNPJ 12.ABC.345/01DE-35', 'CNPJ'],
    ['RG: 12.345.678-9 SSP/SP', 'RG'],
    ['zap 11987654321', 'Telefone'],
    ['ligue +55 11 98765-4321', 'Telefone'],
    ['fixo (11) 3333-4444', 'Telefone'],
    ['cartão 4111 1111 1111 1111', 'Cartão'],
    ['AG 1234-5 CC 67890-1', 'Conta'],
    ['pix 123e4567-e89b-42d3-a456-426614174000', 'Chave Pix'],
    ['placa ABC1D23', 'Placa'],
    ['Processo 0001234-56.2026.8.26.0100', 'Processo'],
    ['Data de nascimento: 03/04/1985', 'Nascimento'],
    ['nascida em 3 de abril de 1985', 'Nascimento'],
    ['Prontuário 88213', 'Documento'],
    ['servidor 192.168.0.10', 'IP'],
    ['senha: Batata@2026', 'Senha'],
    ['use sk-proj-abcdefghijklmnop1234567890', 'Senha'],
    ['Padaria Pão Quente Ltda emitiu a nota', 'Empresa'],
  ])('%s', (t, tipo) => expect(etiqueta(t, acha(t)).etiquetas.map((e) => e.tipo)).toEqual([tipo]))

  it.each([
    'Período 2020-2024, meta de 1.500.000 em 2027',
    'O pagamento de R$ 12.345.678,90 vence em 10/01/2027',
    'Pedido 123456 e nota 000.123',
    'Versão 1.2.3.4 do sistema',
    'Reunião às 14h30, sala 3',
  ])('não cobre: %s', (t) => expect(acha(t)).toEqual([]))
})

describe('nomes', () => {
  const pessoas = (t: string) => etiqueta(t, acha(t)).etiquetas.filter((e) => e.tipo === 'Pessoa').map((e) => e.valor)
  it.each<[string, string[]]>([
    ['o joão pedro da silva do financeiro pediu o boleto da maria', ['joão pedro da silva', 'maria']],
    ['Prezado Sr. Waldisney Kruczinski,', ['Waldisney Kruczinski']],
    ['NOME: LUIZ HENRIQUE BATISTA', ['LUIZ HENRIQUE BATISTA']],
    ['Funcionários de férias: Karina, Wellington, Thayná e Uéslei.', ['Karina', 'Wellington', 'Thayná', 'Uéslei']],
    ['Rosa ficou de ver o Power BI', ['Rosa']],
    ["Paciente Joana D'Arc Menezes, 47 anos", ["Joana D'Arc Menezes"]],
    ['Juiz Federal Edmilson da Silva Pimenta', ['Edmilson da Silva Pimenta']],
    ['Maria e João vieram', ['Maria', 'João']],
  ])('%s', (t, esperado) => expect(pessoas(t)).toEqual(esperado))

  it.each([
    'O time de São Paulo assume o Mercado Livre depois do Natal.',
    'Encaminhada ao Hospital Santa Clara, na Avenida Brasil.',
    'Vaga: Analista de Dados Pleno. Requisitos: Python, SQL e Excel avançado.',
    'Separe a clara da gema. A vitória da equipe foi linda.',
    'Conforme a Lei Maria da Penha',
  ])('não cobre: %s', (t) => expect(pessoas(t)).toEqual([]))

  it('duas pessoas com o mesmo primeiro nome não se misturam', () => {
    expect(vai('Falei com Ana Souza e com Ana Lima. A Ana confirmou.')).toBe('Falei com [Pessoa 1] e com [Pessoa 2]. A [Pessoa 3] confirmou.')
  })
})

it('texto feito para travar não trava', () => {
  for (const t of ['Aa ', 'Maria ', 'rua ', '1234 ', 'a@', 'Senhor ', 'ag 1234 ', 'eyJaaaaaaaaaaaa.', 'endereço: ', 'Maria de ']) {
    const inicio = performance.now()
    acha(t.repeat(Math.floor(50000 / t.length)))
    expect(performance.now() - inicio, t).toBeLessThan(2000)
  }
})
