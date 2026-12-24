import { NOMES, PALAVRAS, SOBRENOMES } from '../dados/nomes'
import { semAcento, type Trecho } from './tipos'

/**
 * Acha nome de gente sem modelo de IA: a lista do Censo diz o que é nome, e o texto em volta diz o resto.
 * Na dúvida, cobre. Uma tarja a mais a pessoa tira com um toque; um nome que passou não tem volta.
 */

const posicao = (t: string) => new Map(t.split(' ').map((n, i) => [n, i]))
const nomes = posicao(NOMES)
const sobrenomes = posicao(SOBRENOMES)
const palavra = new Set(PALAVRAS.split(' '))

const conjunto = (t: string) => new Set(t.trim().split(/\s+/))

/** Fecham o nome e não existem sozinhos. */
const FINAL = conjunto('junior neto filho sobrinho segundo jr netto')

const LIGACAO = conjunto('de da do das dos del di von van')

/** Vem antes do nome e garante que é uma pessoa. Também sai de dentro do nome quando está com maiúscula. */
const TITULO = conjunto(`
  sr sra srta srs sras senhor senhora dona dom seu dr dra drs doutor doutora prof profa professor professora
  cliente paciente aluno aluna funcionario funcionaria colaborador colaboradora empregado empregada gerente diretor diretora
  relator relatora ministro ministra desembargador desembargadora juiz juiza promotor promotora procurador procuradora
  advogado advogada adv autor autora reu re requerente requerido requerida reclamante reclamado apelante apelado agravante
  agravado recorrente recorrido impetrante impetrado paciente testemunha vitima exequente executado embargante embargado
  min des rel exmo exma sra correu pacte agte agdo interes recte recdo impte bel bela litisconsorte perito perita
  presidente deputado deputada senador senadora vereador vereadora prefeito prefeita governador governadora delegado delegada
  mae pai filho filha irmao irma marido esposa esposo tio tia avo primo prima sobrinho sobrinha amigo amiga vizinho vizinha
  sindico sindica morador moradora inquilino inquilina locador locadora locatario locataria fiador fiadora comprador
  compradora vendedor vendedora contratante contratado contratada titular beneficiario beneficiaria responsavel segurado segurada
  enfermeiro enfermeira medico medica nome chamado chamada redator revisor subprocurador subprocuradora geral
`)

/** Depois destas palavras vem lugar, empresa ou lei, não gente. */
const LUGAR = conjunto(`
  rua av avenida travessa alameda praca rodovia estrada largo bairro jardim vila parque edificio condominio residencial cidade
  municipio comarca estado hospital maternidade clinica escola colegio universidade faculdade instituto fundacao associacao
  banco loja shopping igreja paroquia capela aeroporto estadio museu teatro ponte tunel terminal estacao serra rio lagoa praia
  ilha porto forte lei tribunal ministerio secretaria conselho camara assembleia supremo superior superintendencia partido
  editora revista jornal grupo companhia cia construtora padaria mercado supermercado farmacia restaurante bar hotel pousada
 carta constituicao sessao auditor auditora defensoria partido exercito marinha aeronautica policia guarda
  nacional editora ed desa agr
  santa santo sao operacao programa projeto premio copa taca fazenda sitio chacara distrito vara foro forum
`)

/** Fecha o cargo ("Juiz Federal", "Procurador-Geral da República"): o nome vem logo depois. */
const FECHA_CARGO = conjunto('federal estadual municipal geral republica justica substituto substituta titular uniao')

/** Cidades e lugares com nome de gente. */
const LUGARES = [
  'joao pessoa', 'rio de janeiro', 'minas gerais', 'belo horizonte', 'porto alegre', 'espirito santo', 'mato grosso', 'rio grande',
  'campo grande', 'campina grande', 'feira de santana', 'juiz de fora', 'governador valadares', 'presidente prudente', 'caxias do sul',
  'duque de caxias', 'nova iguacu', 'montes claros', 'ribeirao preto', 'santos dumont', 'casa branca', 'casa civil', 'diario oficial',
  'constituicao federal', 'codigo civil', 'codigo penal', 'ministerio publico', 'boa vista', 'porto velho', 'rio branco', 'mercado livre',
  'casas bahia', 'feliz natal', 'ano novo', 'bom dia', 'boa tarde', 'boa noite', 'nossa senhora', 'natal', 'pascoa',
]

/** Rosa, clara e vitória são nome e palavra ao mesmo tempo. */
export const ehPalavra = (t: string) => palavra.has(semAcento(t).toLowerCase())

interface Palavra {
  t: string
  n: string
  inicio: number
  fim: number
  forma: 'Nome' | 'CAIXA' | 'minuscula' | 'inicial'
  nome: number
  sobrenome: number
  comum: boolean
}

const LONGE = 1e9

const ABREVIADA = conjunto('se no na em um ao as os eu tu ou ja la so tel cel fone whats zap brasil corte obs ass att ref ltda eireli cep cpf cnpj pix')

/** Terminações de palavra comum. Cobrem o que a lista de palavras não tem, como "irretroatividade". */
const TERMINA = /(cao|coes|mente|dades?|[ea]ncias?|mentos?|ismos?|[ai]vel|[ai]veis|[ai]tiv[oa]s?|[aeo]ri[oa]s?|[ai]d[oa]s?|[aei]ntes?|[ai]c[oa]s?|os[oa]s|[aei]ndo|agens?|ional|ionais|logia|metro|izar)$/

function separa(texto: string): Palavra[] {
  return [...texto.matchAll(/\p{L}+(?:['’]\p{L}+)*/gu)].map((m) => {
    const t = m[0]
    const n = semAcento(t).toLowerCase().replace(/['’]/g, '')
    const forma =
      t.length === 1 && t !== t.toLowerCase()
        ? 'inicial'
        : t === t.toUpperCase() && t !== t.toLowerCase()
          ? 'CAIXA'
          : t[0] !== t[0].toLowerCase()
            ? 'Nome'
            : 'minuscula'
    return {
      t,
      n,
      inicio: m.index,
      fim: m.index + t.length,
      forma,
      nome: nomes.get(n) ?? LONGE,
      sobrenome: sobrenomes.get(n) ?? LONGE,
      comum: ABREVIADA.has(n) || palavra.has(n) || (n.length > 5 && !nomes.has(n) && !sobrenomes.has(n) && TERMINA.test(n)),
    }
  })
}

const curta = (p: Palavra) => p.n.length < 3
const ehNome = (p: Palavra) => p.nome < LONGE && !curta(p)
const ehDeGente = (p: Palavra) => (p.nome < LONGE || p.sobrenome < LONGE) && !curta(p)

export function achaPessoas(texto: string, ocupado: (inicio: number, fim: number) => boolean): Trecho[] {
  const ps = separa(texto)
  const entre = (i: number) => (i + 1 < ps.length ? texto.slice(ps[i].fim, ps[i + 1].inicio) : '\n')
  /** A palavra seguinte continua o mesmo nome? Espaço, hífen, ou ponto depois de inicial. */
  const colada = (i: number) => {
    const e = entre(i)
    return /^[ \t\u00a0]{1,3}$/.test(e) || e === '-' || (ps[i].t.length <= 2 && ps[i].forma !== 'minuscula' && /^\. ?$/.test(e))
  }
  const comecaFrase = (i: number) => {
    const antes = texto.slice(Math.max(0, ps[i].inicio - 6), ps[i].inicio).trimEnd()
    return antes === '' || /[.!?:;\n•*"“(\]–—-]$/.test(antes) || texto.slice(0, ps[i].inicio).trimEnd().length === 0 || /\n\s*$/.test(texto.slice(Math.max(0, ps[i].inicio - 6), ps[i].inicio))
  }

  const saida: Trecho[] = []
  const cobre = (de: number, ate: number) => {
    // Não termina em preposição nem começa por título.
    while (ate > de && LIGACAO.has(ps[ate].n)) ate--
    // Referência de livro e lista de chamada: "SILVA, João".
    if (de > 0 && ps[de - 1].sobrenome < LONGE && ps[de - 1].forma !== 'minuscula' && !curta(ps[de - 1]) && entre(de - 1) === ', ' && comecaFrase(de - 1) && !saida.some((s) => s.fim > ps[de - 1].inicio)) de--
    const chave = ps.slice(de, ate + 1).filter((p) => !LIGACAO.has(p.n)).map((p) => p.n).join(' ')
    saida.push({ inicio: ps[de].inicio, fim: ps[ate].fim, tipo: 'Pessoa', chave })
    return ate
  }

  for (let i = 0; i < ps.length; i++) {
    const p = ps[i]
    if (ocupado(p.inicio, p.fim)) continue

    if (p.forma === 'minuscula') {
      i = minusculas(i)
      continue
    }

    // Sequência de palavras com maiúscula, atravessando "de", "da" e iniciais.
    let j = i
    while (j + 1 < ps.length && j - i < 40 && colada(j) && !ocupado(ps[j + 1].inicio, ps[j + 1].fim)) {
      const prox = ps[j + 1]
      if (prox.forma === p.forma || prox.forma === 'inicial' || (p.forma === 'inicial' && prox.forma !== 'minuscula')) j++
      else if (LIGACAO.has(prox.n) && j + 2 < ps.length && colada(j + 1) && ps[j + 2].forma !== 'minuscula' && !LIGACAO.has(ps[j + 2].n)) j += 2
      // "Costa e Silva" é um sobrenome; "Maria e João" são duas pessoas.
      else if (prox.n === 'e' && j + 2 < ps.length && colada(j + 1) && j > i && ps[j].sobrenome < 300 && ps[j + 2].sobrenome < 300 && ps[j + 2].nome > 1000) j += 2
      else break
    }
    i = maiusculas(i, j)
  }
  return saida

  /** Título colado no nome ("Ministra Cármen Lúcia") divide a sequência: cada parte é olhada sozinha. */
  function maiusculas(de: number, ate: number): number {
    let a = de
    let deixa = de > 0 && TITULO.has(ps[de - 1].n) && /^[\s.:]{1,4}$/.test(entre(de - 1)) && !/\n\s*\n/.test(entre(de - 1))
    for (let k = de; k <= ate + 1; k++) {
      const cargo = k <= ate && FECHA_CARGO.has(ps[k].n)
      if (k <= ate && !cargo && !(TITULO.has(ps[k].n) && !(k > a && FINAL.has(ps[k].n)))) continue
      if (k > a) parte(a, k - 1, deixa)
      a = k + 1
      deixa = !cargo
    }
    return ate
  }

  function parte(a: number, ate: number, deixa: boolean) {
    // "O SENHOR", "Diretor do Banco": artigo e preposição tiram a certeza que o título dava.
    while (a <= ate && (LIGACAO.has(ps[a].n) || (ps[a].forma === 'inicial' && /^[oae]$/.test(ps[a].n) && entre(a) === ' '))) {
      if (LIGACAO.has(ps[a].n)) deixa = false
      a++
    }
    if (a > ate) return
    if (!deixa && a > 0 && LUGAR.has(ps[a - 1].n) && colada(a - 1)) return
    if (!deixa && a > 1 && LIGACAO.has(ps[a - 1].n) && LUGAR.has(ps[a - 2].n)) return

    // Pula o que não pode começar um nome: "Ontem Maria", "Prezada Carla".
    while (!deixa && a < ate && ps[a].comum && ps[a].forma !== 'inicial' && !LUGAR.has(ps[a].n) && !(ehDeGente(ps[a]) && !(ehNome(ps[a + 1]) && !ehNome(ps[a])))) a++
    while (a < ate && LIGACAO.has(ps[a].n)) a++

    const caixa = ps[a].forma === 'CAIXA' || (ps[a].forma === 'inicial' && ps[Math.min(a + 1, ate)].forma === 'CAIXA')
    for (let k = a; k <= ate; k++) {
      const p = ps[k]
      const resto = ps.slice(k, Math.min(k + 4, ate + 1)).map((p) => p.n).join(' ') + ' '
      const lugar = LUGARES.some((l) => resto.startsWith(l + ' '))
      // Palavra comum que não é nome termina a sequência, menos quando já é o fecho ("Lopes Filho").
      if (lugar || (LUGAR.has(p.n) && !(k > a && FINAL.has(p.n))) || (p.comum && p.forma !== 'inicial' && !ehDeGente(p) && !FINAL.has(p.n) && !LIGACAO.has(p.n) && p.n !== 'e')) {
        ate = k - 1
        break
      }
    }
    if (a > ate) return
    while (ate > a && (LIGACAO.has(ps[ate].n) || ps[ate].n === 'e')) ate--

    const todas = ps.slice(a, ate + 1).filter((p) => !LIGACAO.has(p.n) && p.n !== 'e')
    const inteiras = todas.filter((p) => p.forma !== 'inicial')
    if (!inteiras.length || inteiras.length > 9) return
    const primeiro = todas[0]
    // Nome certo vale 2; nome que também é palavra, ou palavra que ninguém conhece, vale 1.
    const pontos = todas.reduce((s, p) => s + (p.forma === 'inicial' ? 0.5 : ehDeGente(p) && !p.comum ? 2 : FINAL.has(p.n) ? 0.5 : 1), 0)
    const conhecidas = todas.filter((p) => p.forma !== 'inicial' && ehDeGente(p)).length

    let sim: boolean
    if (deixa) sim = conhecidas > 0 || inteiras.length >= 2 || !caixa
    else if (todas.length >= 2) sim = conhecidas > 0 && pontos >= (ehNome(primeiro) || !todas.at(-1)!.comum ? 2 : 3) && !todas.every((p) => p.comum && !ehNome(p))
    else {
      const chamou = texto[primeiro.fim] === ',' || cumprimento(a)
      if (caixa) sim = ehNome(primeiro) && !primeiro.comum && primeiro.nome < 1500 && !linhaEmCaixa(primeiro)
      else if (ehNome(primeiro) && !primeiro.comum) sim = !comecaFrase(a) || primeiro.nome < 3000 || chamou
      else if (ehNome(primeiro)) sim = primeiro.nome < 1500 && (!comecaFrase(a) || chamou || age(ate + 1))
      else sim = primeiro.sobrenome < 600 && !primeiro.comum && !comecaFrase(a)
    }
    if (sim) cobre(a, ate)
  }

  /** "Rosa ficou de ver": palavra seguida de verbo é gente. */
  function age(i: number) {
    return i < ps.length && colada(i - 1) && ps[i].forma === 'minuscula' && /..(ou|eu|iu)$|^(foi|vai|esta|estava|disse|quer|tem|fez|trouxe|veio|pode|precisa|me|nao|ja|vem|sabe|cuida|assume|volta)$/.test(ps[i].n) && !/^(seu|meu|teu|judeu)$/.test(ps[i].n)
  }
  function cumprimento(i: number) {
    return i > 0 && /^(oi|ola|obrigad[oa]|prezad[oa]|car[oa]|querid[oa]|abracos?|att|atenciosamente|bjs?|beijos?)$/.test(ps[i - 1].n) && ps[i].inicio - ps[i - 1].fim < 5
  }
  function linhaEmCaixa(p: Palavra) {
    const de = texto.lastIndexOf('\n', p.inicio) + 1
    const ate = texto.indexOf('\n', p.fim)
    const linha = texto.slice(de, ate < 0 ? undefined : ate).replace(/[^\p{L}]/gu, '')
    return linha.length > p.t.length + 3 && linha.replace(/[^\p{Lu}]/gu, '').length > linha.length * 0.7
  }

  /** Mensagem escrita sem maiúscula: "a maria souza me ligou". */
  function minusculas(i: number): number {
    const p = ps[i]
    const firme = ehNome(p) && !p.comum && p.n.length > 2
    if (!firme) return i
    if (i > 0 && LUGAR.has(ps[i - 1].n)) return i
    let j = i
    while (j + 1 < ps.length && colada(j) && !ocupado(ps[j + 1].inicio, ps[j + 1].fim)) {
      const prox = ps[j + 1]
      if (prox.forma === 'minuscula' && ehDeGente(prox) && !prox.comum && prox.n.length > 2) j++
      else if (LIGACAO.has(prox.n) && j + 2 < ps.length && colada(j + 1) && ps[j + 2].sobrenome < 2000 && !ps[j + 2].comum) j += 2
      else break
    }
    const comTitulo = i > 0 && TITULO.has(ps[i - 1].n)
    if (j > i || p.nome < 1200 || comTitulo) return cobre(i, j)
    return i
  }
}
