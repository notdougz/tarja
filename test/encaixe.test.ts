import { expect, it } from 'vitest'
import { AVISO_PARA_IA, acha, etiqueta, troca } from '../src/motor/cobre'
import { devolve } from '../src/motor/devolve'

// O mesmo exemplo do README, para ele nunca ficar errado.
it('funciona entre o sistema de uma empresa e a IA', async () => {
  let recebido = ''
  const perguntaParaIA = async (texto: string) => {
    recebido = texto
    return 'Olá, [Pessoa 1]! A troca vai para a [Endereço 1].'
  }

  const mensagem = 'Sou o Danilo Peçanha, CPF 987.654.321-00. Moro na Rua do Sossego, 48.'
  const { cobertos, etiquetas } = etiqueta(mensagem, acha(mensagem))
  const resposta = await perguntaParaIA(`${troca(mensagem, cobertos)}\n\n${AVISO_PARA_IA}`)
  const { pedacos, semDono } = devolve(resposta, etiquetas)

  expect(recebido).toContain('Sou o [Pessoa 1], CPF [CPF 1]. Moro na [Endereço 1].')
  expect(pedacos.map((p) => p.texto).join('')).toBe('Olá, Danilo Peçanha! A troca vai para a Rua do Sossego, 48.')
  expect(semDono).toEqual([])
})
