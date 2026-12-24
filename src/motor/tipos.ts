export type Tipo =
  | 'Pessoa'
  | 'CPF'
  | 'CNPJ'
  | 'RG'
  | 'Documento'
  | 'Telefone'
  | 'E-mail'
  | 'Endereço'
  | 'CEP'
  | 'Nascimento'
  | 'Cartão'
  | 'Conta'
  | 'Chave Pix'
  | 'Placa'
  | 'Processo'
  | 'Empresa'
  | 'Usuário'
  | 'IP'
  | 'Senha'
  | 'Escolhido'

/** Um pedaço do texto que não deve ir para a IA. */
export interface Trecho {
  inicio: number
  fim: number
  tipo: Tipo
  /** Duas escritas do mesmo dado têm a mesma chave, e por isso a mesma etiqueta. */
  chave: string
}

export const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
