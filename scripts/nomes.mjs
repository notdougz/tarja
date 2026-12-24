// Gera src/dados/nomes.ts: node scripts/nomes.mjs [pasta para guardar o que baixar]
// Nomes e sobrenomes: Censo 2022 (IBGE). Uso das palavras: frases do Tatoeba (CC BY 2.0).
// Só entra fonte que uma empresa possa usar num sistema fechado: nada de licença que obrigue a repassar.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const pasta = process.argv[2] ?? '.nomes'
mkdirSync(pasta, { recursive: true })
const curl = (url, ...mais) => execFileSync('curl', ['-sSfL', '--retry', '3', '-m', '120', ...mais, url], { maxBuffer: 1e9 })
const guarda = (nome, faz) => {
  const caminho = join(pasta, nome)
  if (!existsSync(caminho)) writeFileSync(caminho, faz())
  return caminho
}

async function ranking(tipo, paginas) {
  const caminho = join(pasta, `${tipo}.json`)
  if (existsSync(caminho)) return JSON.parse(readFileSync(caminho, 'utf8'))
  const tudo = []
  let pagina = 1
  const base = `https://servicodados.ibge.gov.br/api/v3/nomes/2022/localidade/0/ranking/${tipo}?page=`
  await Promise.all(
    [1, 2, 3, 4].map(async () => {
      while (pagina <= paginas) {
        const r = await fetch(base + pagina++)
        if (!r.ok) throw new Error(`IBGE respondeu ${r.status}`)
        for (const i of (await r.json()).items) tudo.push([i.nome, i.frequencia, i.rank])
      }
    }),
  )
  tudo.sort((a, b) => a[2] - b[2])
  writeFileSync(caminho, JSON.stringify(tudo))
  return tudo
}

const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const lista = (r) => [...new Set(r.map(([n]) => semAcento(n).toLowerCase()))].filter((n) => n.length > 1)
const nomes = lista(await ranking('nome', 200))
const sobrenomes = lista(await ranking('sobrenome', 170))

// Quantas vezes cada palavra aparece em minúscula e com maiúscula no meio da frase.
const uso = new Map()
const conta = (frase) => {
  ;(frase.match(/\p{L}+/gu) ?? []).forEach((p, i) => {
    const n = semAcento(p)
    const u = uso.get(n.toLowerCase()) ?? [0, 0]
    if (n === n.toLowerCase()) u[0]++
    else if (i > 0 && n.slice(1) === n.slice(1).toLowerCase()) u[1]++
    uso.set(n.toLowerCase(), u)
  })
}
const tatoeba = guarda('tat.bz2', () => curl('https://downloads.tatoeba.org/exports/per_language/por/por_sentences.tsv.bz2'))
for (const l of execFileSync('bzip2', ['-dc', tatoeba], { maxBuffer: 1e9 }).toString().split('\n')) conta(l.split('\t').at(-1))

// Nome que também é palavra basta aparecer 3 vezes em minúscula. As outras precisam de 6.
// Silva, Pereira e Oliveira também são mato e árvore, mas num texto de trabalho são quase sempre gente: sobrenome
// entre os mais comuns do país só vira palavra se for muito usada, como costa e leite.
const deGente = new Set([...nomes, ...sobrenomes])
const comuns = new Set(sobrenomes.slice(0, 100))
const minimo = (p) => (comuns.has(p) ? 100 : deGente.has(p) ? 3 : 6)
const palavras = [...uso]
  .filter(([p, [minuscula, maiuscula]]) => p.length > 2 && minuscula >= minimo(p) && minuscula > maiuscula * 0.35)
  .map(([p]) => p)
const juridicas = 'exmo exma excelentissimo acordao acordaos agravo recurso habeas corpus jurisprudencia ementa'.split(' ')
// O Tatoeba fala de viagem e de família, quase nunca de trabalho. Estas foram escritas à mão.
const deEscritorio = `
  boleto boletos fatura faturas faturamento fatura duplicata recibo recibos nota notas fiscal fiscais imposto impostos tributo guia
  financeiro comercial administrativo administrativa juridico contabil contabilidade contador contadora tesouraria cobranca cobrancas
  compras vendas estoque almoxarifado expedicao logistica transportadora frete entrega entregas entregador motorista rastreio pedido pedidos
  orcamento orcamentos proposta propostas contrato contratos aditivo clausula anexo anexos planilha planilhas relatorio relatorios
  cadastro protocolo chamado chamados atendimento atendente suporte gerencia gerente supervisor supervisora coordenador coordenadora
  diretoria diretor diretora analista assistente estagiario estagiaria funcionario funcionaria colaborador colaboradora colaboradores
  recepcao recepcionista portaria zelador zeladora sindico sindica condominio locatario locataria locador inquilino inquilina imobiliaria
  fiador fiadora aluguel vistoria reforma obra pedreiro eletricista encanador faxina faxineira
  cliente clientes fornecedor fornecedores parceiro parceira prestador prestadora terceirizado representante vendedor vendedora
  salario salarios folha holerite adiantamento ferias rescisao demissao admissao contratacao vaga vagas curriculo entrevista beneficio
  reembolso estorno devolucao garantia troca conserto assistencia defeito reclamacao reclamacoes multa juros desconto parcela parcelas
  vencimento prazo atraso inadimplente inadimplencia pagamento pagamentos transferencia deposito extrato saldo pix cartao maquininha
  reuniao reunioes ata pauta agenda equipe setor departamento filial matriz unidade escritorio sede empresa empresas
  paciente consulta exame exames laudo prontuario receita convenio plano clinica consultorio enfermeira enfermeiro medico medica
  matricula mensalidade aluno aluna alunos turma professora professor secretaria
  prezado prezada prezados atenciosamente cordialmente obrigado obrigada segue conforme favor gentileza urgente assunto
`.trim().split(/\s+/)

writeFileSync(
  'src/dados/nomes.ts',
  `/**
 * Gerado por scripts/nomes.mjs. Não edite à mão.
 * Tudo sem acento e do mais comum para o mais raro: a posição na lista diz o quanto o nome é frequente.
 * Fonte dos nomes: Censo Demográfico 2022, IBGE.
 */
export const NOMES = '${nomes.join(' ')}'
export const SOBRENOMES = '${sobrenomes.join(' ')}'
/**
 * Palavras do dia a dia, contadas em frases do Tatoeba (tatoeba.org, CC BY 2.0). Rosa, clara e campos
 * também são nome, por isso precisam de mais pistas para levar tarja.
 */
export const PALAVRAS = '${[...new Set([...palavras, ...juridicas, ...deEscritorio])].sort().join(' ')}'
`,
)
console.log(nomes.length, 'nomes,', sobrenomes.length, 'sobrenomes,', palavras.length, 'palavras')
