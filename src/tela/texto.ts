import { type Coberto, type Etiqueta, acha, etiqueta, troca } from '../motor/cobre'
import type { Trecho } from '../motor/tipos'
import { cria } from './dom'

/** O texto da pessoa com as tarjas por cima. */
export class Texto {
  texto = ''
  private achados: Trecho[] = []
  private daMao: string[] = []
  private abertas = new Set<string>()
  private cobertos: Coberto[] = []
  etiquetas: Etiqueta[] = []

  constructor(
    private tela: HTMLElement,
    private mudou: () => void,
  ) {
    tela.addEventListener('click', (e) => this.alterna(e.target))
    tela.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      if (this.alterna(e.target)) e.preventDefault()
    })
    // Selecionar tudo e copiar pelo teclado também tem que sair coberto.
    tela.addEventListener('copy', (e) => {
      const [a, b] = this.selecao() ?? [0, 0]
      if (a === b) return
      e.preventDefault()
      e.clipboardData?.setData('text/plain', this.saida(a, b))
    })
    tela.addEventListener('dragstart', (e) => e.preventDefault())
  }

  poe(texto: string, daMao: string[] = [], abertas: string[] = []) {
    this.texto = texto
    this.achados = acha(texto)
    this.daMao = daMao
    this.abertas = new Set(abertas)
    this.refaz()
  }

  get escolhas() {
    return { daMao: this.daMao, abertas: [...this.abertas] }
  }

  get quantas() {
    return this.cobertos.filter((c) => !this.abertas.has(c.etiqueta)).length
  }

  /** O que pode ir para a IA, no pedaço pedido ou inteiro. */
  saida(de = 0, ate = this.texto.length) {
    const dentro = this.cobertos.filter((c) => !this.abertas.has(c.etiqueta) && c.inicio < ate && de < c.fim)
    const inicio = Math.min(de, dentro[0]?.inicio ?? de)
    const fim = Math.max(ate, dentro.at(-1)?.fim ?? ate)
    return troca(this.texto.slice(inicio, fim), dentro.map((c) => ({ ...c, inicio: c.inicio - inicio, fim: c.fim - inicio })))
  }

  /** O trecho selecionado, se ainda não estiver todo coberto. */
  selecionado(): string | null {
    const s = this.selecao()
    if (!s) return null
    const alvo = this.texto.slice(...s).trim()
    if (alvo.length < 2 || alvo.length > 200) return null
    const [a, b] = s
    if (this.cobertos.some((c) => !this.abertas.has(c.etiqueta) && c.inicio < b && a < c.fim)) return null
    return alvo
  }

  cobre(alvo: string) {
    this.daMao.push(alvo)
    // Se a pessoa cobre de novo um dado que tinha aberto, ele fecha.
    for (const c of this.cobertos) if (this.texto.slice(c.inicio, c.fim).includes(alvo)) this.abertas.delete(c.etiqueta)
    getSelection()?.removeAllRanges()
    this.refaz(new Set(this.cobertos.map((c) => c.inicio)))
  }

  private alterna(alvo: EventTarget | null) {
    const m = alvo instanceof Element ? alvo.closest<HTMLElement>('.tarja') : null
    if (!m || !getSelection()?.isCollapsed) return false
    const rotulo = m.dataset.rotulo!
    if (!this.abertas.delete(rotulo)) this.abertas.add(rotulo)
    for (const outra of this.tela.querySelectorAll<HTMLElement>('.tarja')) if (outra.dataset.rotulo === rotulo) this.pinta(outra, rotulo)
    this.mudou()
    return true
  }

  private pinta(m: HTMLElement, rotulo: string) {
    const aberta = this.abertas.has(rotulo)
    m.classList.toggle('aberta', aberta)
    m.setAttribute('aria-label', aberta ? `${m.textContent}, sem tarja. Cobrir` : `${rotulo}, coberto. Mostrar`)
  }

  /** As tarjas em `prontas` já estavam na tela: redesenha sem passar de novo, para o dado não aparecer nem por um instante. */
  private refaz(prontas = new Set<number>()) {
    const trechos = [...this.achados]
    for (const alvo of this.daMao) {
      for (let i = this.texto.indexOf(alvo); i >= 0; i = this.texto.indexOf(alvo, i + alvo.length)) {
        const fim = i + alvo.length
        if (!trechos.some((t) => t.inicio < fim && i < t.fim)) trechos.push({ inicio: i, fim, tipo: 'Trecho', chave: alvo })
      }
    }
    trechos.sort((a, b) => a.inicio - b.inicio)
    const { cobertos, etiquetas } = etiqueta(this.texto, trechos)
    this.cobertos = cobertos
    this.etiquetas = etiquetas

    const nos: Node[] = []
    let i = 0
    let novas = 0
    for (const c of cobertos) {
      if (c.inicio > i) nos.push(this.solto(i, c.inicio))
      const valor = this.texto.slice(c.inicio, c.fim)
      const m = cria('mark', { className: 'tarja', tabIndex: 0, dados: { i: String(c.inicio), rotulo: c.etiqueta } }, valor)
      m.setAttribute('role', 'button')
      if (prontas.has(c.inicio)) m.classList.add('pronta')
      else m.style.setProperty('--ordem', String(Math.min(novas++, 14)))
      // A etiqueta é estreita, mas "Eva" é mais estreita ainda: completa a largura.
      m.style.setProperty('--folga', `${Math.max(0, c.etiqueta.length * 0.36 - valor.length * 0.46).toFixed(2)}em`)
      this.pinta(m, c.etiqueta)
      nos.push(m)
      i = c.fim
    }
    if (i < this.texto.length) nos.push(this.solto(i, this.texto.length))
    this.tela.replaceChildren(...nos)
    this.mudou()
  }

  private solto(de: number, ate: number) {
    return cria('span', { dados: { i: String(de) } }, this.texto.slice(de, ate))
  }

  private selecao(): [number, number] | null {
    const s = getSelection()
    if (!s?.rangeCount || s.isCollapsed) return null
    const r = s.getRangeAt(0)
    if (!this.tela.contains(r.commonAncestorContainer)) return null
    const onde = (no: Node, off: number): number => {
      if (no === this.tela) {
        const filho = this.tela.childNodes[off] as HTMLElement | undefined
        return filho ? Number(filho.dataset.i) : this.texto.length
      }
      const dono = (no instanceof Element ? no : no.parentElement)!.closest<HTMLElement>('[data-i]')
      if (!dono) return 0
      const dentro = no.nodeType === Node.TEXT_NODE ? off : off ? dono.textContent!.length : 0
      return Number(dono.dataset.i) + dentro
    }
    return [onde(r.startContainer, r.startOffset), onde(r.endContainer, r.endOffset)]
  }
}
