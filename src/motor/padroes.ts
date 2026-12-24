import { cartao, cnpj, cpf, pis, soDigitos } from './digitos'
import { semAcento, type Tipo, type Trecho } from './tipos'

interface Regra {
  tipo: Tipo
  re: RegExp
  /** Confere o que a expressão achou. Sem isso, qualquer número de 11 dígitos viraria CPF. */
  vale?: (m: RegExpMatchArray, texto: string) => boolean
  chave?: (t: string) => string
}

const UF = 'AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO'
const alfanumerico = (t: string) => t.toUpperCase().replace(/[^A-Z\d]/g, '')
const ANO = /^(19|20)\d\d$/

/**
 * A ordem importa: quando dois trechos se cruzam, vale o que veio antes.
 * Toda expressão usa o grupo "v" para o dado; o resto é a pista em volta dele.
 */
const REGRAS: Regra[] = [
  // Senhas e chaves de acesso, que também vazam em prompt.
  {
    tipo: 'Senha',
    re: /(?<v>-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]{0,6000}?-----END [A-Z ]*PRIVATE KEY-----)/dg,
  },
  {
    tipo: 'Senha',
    re: /(?<![\w-])(?<v>(?:sk|pk|rk)[-_][\w-]{16,200}|gh[pousr]_\w{20,100}|github_pat_\w{20,120}|AKIA[A-Z\d]{16}|AIza[\w-]{30,45}|xox[abprs]-[\w-]{10,120}|eyJ[\w-]{10,2000}\.[\w-]{10,4000}\.[\w-]{5,1000})/dg,
  },
  { tipo: 'Senha', re: /\b(?:senha|password|pin|token|c[oó]digo de acesso)(?: [ée]| do [\p{L}-]{1,20})?\s*[:=]\s*(?<v>[^\s,;]{3,80})/diu },
  { tipo: 'Senha', re: /\b(?:minha|a|sua|nova) senha (?:[ée]|era|ficou)\s+(?<v>[^\s,;]{3,80})/di },

  { tipo: 'E-mail', re: /(?<v>[\p{L}\d][\p{L}\d._%+-]{0,63}@[\p{L}\d-]{1,63}(?:\.[\p{L}\d-]{2,63}){1,4})/dgu, chave: (t) => t.toLowerCase() },
  { tipo: 'Usuário', re: /(?<![\p{L}\d._%+-])(?<v>@[A-Za-z][\w.]{2,29})(?![\w@])/dgu, chave: (t) => t.toLowerCase().replace(/\.$/, '') },

  {
    tipo: 'IP',
    re: /(?<![\d.])(?<v>\d{1,3}(?:\.\d{1,3}){3})(?![\d]|\.\d)/dg,
    vale: (m, texto) => m.groups!.v.split('.').every((n) => +n < 256) && !/vers[aã]o\s*$|\bv$/i.test(texto.slice(Math.max(0, m.index! - 8), m.index)),
  },

  { tipo: 'Processo', re: /(?<!\d)(?<v>\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4})(?!\d)/dg },
  { tipo: 'Chave Pix', re: /(?<![\da-f-])(?<v>[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12})(?![\da-f-])/dgi, chave: (t) => t.toLowerCase() },

  { tipo: 'CNPJ', re: /(?<![\w.])(?<v>[A-Z\d]{2}\.[A-Z\d]{3}\.[A-Z\d]{3}\/[A-Z\d]{4}-?\d{2})(?!\w)/dgi, chave: alfanumerico },
  { tipo: 'CNPJ', re: /(?<![\w.])(?<v>[A-Z\d]{12}\d{2})(?!\w)/dg, vale: (m) => /\d/.test(m.groups!.v) && cnpj(m.groups!.v), chave: alfanumerico },
  { tipo: 'CPF', re: /(?<![\d.])(?<v>\d{3}\.\d{3}\.\d{3}\s?[-–./]?\s?\d{2})(?!\d)/dg, chave: soDigitos },
  { tipo: 'CPF', re: /\bCPF(?:\/MF)?(?: sob)?(?: o)?(?: n[º°o.]*)?\s*[:\-]?\s*(?<v>\d{3}[ .]?\d{3}[ .]?\d{3}[ .-]?\d{2})(?!\d)/dgi, chave: soDigitos },
  { tipo: 'Cartão', re: /(?<![\d.])(?<v>\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{1,7}|\d{4}[ -]\d{6}[ -]\d{5})(?!\d)/dg, vale: (m) => cartao(m.groups!.v), chave: soDigitos },

  // Números que só se reconhecem pela palavra que vem antes.
  { tipo: 'RG', re: /\b(?:R\.?G\.?|identidade|c[eé]dula)(?: n[º°o.]*| de n[º°o.]*| sob o n[º°o.]*)?\s*[:\-]?\s*(?<v>(?:[A-Z]{2}[- ]?)?\d{1,3}(?:[. ]?\d{3}){1,3}(?:-?[\dXx])?)(?![\d/])/dgi, chave: alfanumerico },
  { tipo: 'RG', re: new RegExp(`(?<![\\d.])(?<v>\\d{1,2}\\.\\d{3}\\.\\d{3}-[\\dXx])(?=\\s*(?:[-,/(]?\\s*)?(?:SSP|DETRAN|(?:${UF})\\b)|(?![\\d]))`, 'dg'), chave: alfanumerico },
  {
    tipo: 'Documento',
    re: /\b(?:CNH|habilita[cç][aã]o|PIS(?:\/PASEP)?|PASEP|NIT|NIS|CTPS|CNS|cart[aã]o (?:do )?SUS|t[ií]tulo de eleitor|passaporte|matr[ií]cula|carteirinha|prontu[aá]rio|CRM|OAB|CREA|COREN)(?:[/-]?[A-Z]{2})?(?: n[º°o.]*| de n[º°o.]*)?\s*[:\-]?\s*(?<v>[A-Z]{0,3}[- ]?\d[\d. /-]{2,20}\d)/dgi,
    chave: alfanumerico,
  },
  { tipo: 'Documento', re: /(?<![\d.])(?<v>\d{3}\.\d{5}\.\d{2}-\d|[1-2789]\d{2} \d{4} \d{4} \d{4})(?!\d)/dg, chave: soDigitos },
  {
    tipo: 'Conta',
    re: /\b(?<v>ag(?:[eê]ncia|\.)?\s*(?:n[º°o.]*\s*)?[:\-]?\s*\d{3,5}(?:-?[\dXx])?[\s,;/|-]{0,4}(?:e\s+)?(?:c(?:onta)?(?:[ /.]*c(?:orrente|\.)?|[ .]*poupan[cç]a)?\.?|cc|cp)\s*(?:n[º°o.]*\s*)?[:\-]?\s*\d{3,12}-?[\dXx]?)(?!\d)/dgi,
    chave: soDigitos,
  },
  { tipo: 'Conta', re: /\b(?:conta(?: corrente| poupan[cç]a)?|c\/c)(?: n[º°o.]*)?\s*[:\-]?\s*(?<v>\d{3,12}-[\dXx])(?!\d)/dgi, chave: alfanumerico },

  { tipo: 'CEP', re: /(?<![\d.-])(?<v>\d{2}\.?\d{3}-\d{3})(?![\d-])/dg, chave: soDigitos },
  { tipo: 'CEP', re: /\bCEP\s*[:\-]?\s*(?<v>\d{8})(?!\d)/dgi, chave: soDigitos },
  {
    tipo: 'Telefone',
    re: /(?<![\d.,/-])(?<v>(?:\+?55[\s.-]?)?(?:\(0?[1-9]\d\)|0?[1-9]\d)[\s.-]{0,2}(?:9[\s.]?\d{4}|[2-5]\d{3})[\s.-]?\d{4})(?![\d/]|[.,-]\d)/dg,
    // Onze números colados que fecham a conta do CPF são CPF, a não ser que pareçam celular.
    vale: (m) => !/^\d+$/.test(m.groups!.v) || m.groups!.v.length !== 11 || !cpf(m.groups!.v) || m.groups!.v[2] === '9',
    chave: (t) => soDigitos(t).replace(/^55(?=\d{10,11}$)/, '').replace(/^0/, ''),
  },
  {
    tipo: 'Telefone',
    re: /(?<![\d.,/-])(?<v>(?:9\s?\d{4}|[2-5]\d{3})[-.]\d{4}|9\s\d{4}[\s-]\d{4}|0800[\s-]?\d{3}[\s-]?\d{3,4})(?![\d/]|[.,-]\d)/dg,
    vale: (m) => !m.groups!.v.split(/[-.]/).every((p) => ANO.test(p)),
    chave: soDigitos,
  },
  { tipo: 'CPF', re: /(?<![\w.,/-])(?<v>\d{11})(?![\w/]|[.,-]\d)/dg, vale: (m) => cpf(m.groups!.v), chave: soDigitos },
  { tipo: 'Documento', re: /(?<![\w.,/-])(?<v>\d{11})(?![\w/]|[.,-]\d)/dg, vale: (m) => pis(m.groups!.v), chave: soDigitos },
  { tipo: 'Placa', re: /(?<![\w-])(?<v>[A-Z]{3}-?\d[A-Z]\d{2}|[A-Z]{3}-\d{4})(?![\w-])/dg, chave: alfanumerico },
  { tipo: 'Placa', re: /\bplacas?\s*[:\-]?\s*(?<v>[A-Z]{3}[ -]?\d[A-Z\d]\d{2})(?!\w)/dgi, chave: alfanumerico },

  {
    tipo: 'Nascimento',
    re: /\b(?:nascid[oa]s?(?: em| no dia| aos)?|nasceu(?: em| no dia)?|(?:data de )?nascimento|d\.?n\.?|nasc\.?)\s*[:\-]?\s*(?<v>\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{1,2}[º°]? de \p{L}{3,9} de \d{4}|\d{4}-\d{2}-\d{2})/dgiu,
  },
  { tipo: 'Endereço', re: /(?<![\p{L}])endere[cç]o(?: residencial| de entrega| completo)?\s*:\s*(?<v>[^\n;]{6,140}?)(?=\s*(?:[,.–-]?\s*CEP\b|\n|;|$|\.\s))/dgiu },
  {
    // Rua das Acácias, 120, apto 31, Jardim Sol
    tipo: 'Endereço',
    re: /(?<![\p{L}\d])(?<v>(?:rua|r\.|avenida|av\.?|travessa|tv\.|alameda|al\.|pra[cç]a|p[cç]a\.?|rodovia|rod\.|estrada|estr\.|largo|viela|beco|servid[aã]o|quadra|qd\.?|qs|sqn|sqs)\s+(?:[\p{L}\d'’.º°-]+\s+){0,7}?[\p{L}\d'’.º°-]+\s*(?:,\s*|\s+|\s*-\s*)(?:n[º°o.]{1,2}\s*|n[uú]mero\s+)?(?:\d{1,5}(?!\d|[/.,]\d)(?:-?[A-Za-z](?![\p{L}]))?|s\/n[º°]?)(?:\s*[,–-]?\s*(?:apto\.?|ap\.?|apartamento|bloco|bl\.?|casa|sala|conj\.?|conjunto|cj\.?|fundos|andar|lote|lt\.?|quadra|qd\.?|torre|loja|bairro|jardim|jd\.?|vila|vl\.?|parque|pq\.?|cidade|conjunto|residencial|condom[ií]nio|centro)\s*(?:n[º°o.]{1,2}\s*)?(?:\p{Lu}[\p{L}'’]+(?:\s+(?:d[aeo]s?\s+)?\p{Lu}[\p{L}'’]+){0,3}|\d{1,5}(?:-?[A-Za-z])?|[A-Z])(?![\p{L}\d])){0,4})/dgiu,
  },
  {
    // Endereço sem número, quando a palavra que vem antes garante que é onde alguém mora.
    tipo: 'Endereço',
    re: /(?:mor[ao]|moram|reside(?:nte)?|residentes|domiciliad[oa]s?|endere[cç]o|entreg(?:a|ue|uem|ar))\s*(?:e domiciliad[oa]s?)?\s*(?:[:\-]|n[ao]|em|à|a|é)?\s*(?:n[ao])?\s*(?<v>(?:rua|r\.|avenida|av\.?|travessa|alameda|pra[cç]a|rodovia|estrada)\s+(?:d[aeo]s?\s+)?\p{Lu}[\p{L}'’.]+(?:\s+(?:d[aeo]s?\s+|e\s+)?\p{Lu}[\p{L}'’.]+){0,5})/dgu,
  },
  {
    tipo: 'Empresa',
    re: /(?<![\p{L}\d])(?<v>\p{Lu}[\p{L}\d&'’.-]*(?:\s+(?:(?:d[aeo]s?|e|&)\s+)?\p{Lu}[\p{L}\d&'’.-]*){0,6}\s*,?\s+(?:-\s*)?(?:ltda\.?|LTDA\.?|Ltda\.?|S\.?\s?\/?A\.?(?![\p{L}])|EIRELI|Eireli|EPP|ME(?![\p{L}])|MEI(?![\p{L}])|SLU))/dgu,
  },
]

const normal = (t: string) => semAcento(t).toLowerCase().replace(/[^a-z\d]+/g, ' ').trim()

export function achaPadroes(texto: string): Trecho[] {
  const saida: Trecho[] = []
  for (const { tipo, re, vale, chave } of REGRAS) {
    const global = re.global ? re : new RegExp(re.source, re.flags + 'g')
    global.lastIndex = 0
    for (const m of texto.matchAll(global)) {
      const [inicio, fim] = m.indices!.groups!.v
      if (vale && !vale(m, texto)) continue
      if (saida.some((s) => s.inicio < fim && inicio < s.fim)) continue
      saida.push({ inicio, fim, tipo, chave: (chave ?? normal)(m.groups!.v) })
    }
  }
  return saida
}
