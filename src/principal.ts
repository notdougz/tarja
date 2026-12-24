import { RESPOSTA, TEXTO } from './exemplo'
import { AVISO_PARA_IA } from './motor/cobre'
import { copia, pega } from './tela/dom'
import { mostraResposta } from './tela/resposta'
import { Texto } from './tela/texto'

const LIMITE = 50_000
const CHAVE = 'tarja'

const campoTexto = pega<HTMLTextAreaElement>('campo-texto')
const campoResposta = pega<HTMLTextAreaElement>('campo-resposta')
const telaTexto = pega('texto')
const telaResposta = pega('resposta')
const dica = pega('dica')
const aviso = pega('aviso')
const cobrir = pega<HTMLButtonElement>('cobrir')
const copiar = pega<HTMLButtonElement>('copiar')
const copiarResposta = pega<HTMLButtonElement>('copiar-resposta')
const trocar = pega<HTMLButtonElement>('trocar')
const trocarResposta = pega<HTMLButtonElement>('trocar-resposta')
const erro = pega('erro')

let exemplo = true
let resposta = ''
let pronta = ''

const papel = new Texto(telaTexto, () => {
  if (resposta) pronta = mostraResposta(telaResposta, aviso, resposta, papel.etiquetas)
  guarda()
})

/** Fica só nesta aba: some quando ela fecha, mas aguenta ir até a IA e voltar no celular. */
function guarda() {
  if (exemplo) return
  try {
    sessionStorage.setItem(CHAVE, JSON.stringify({ texto: papel.texto, resposta, ...papel.escolhas }))
  } catch {
    // Sem espaço ou navegação privada: segue sem guardar.
  }
}

function escreveTexto(valor: string) {
  campoTexto.hidden = false
  telaTexto.hidden = dica.hidden = true
  trocar.hidden = true
  cobrir.hidden = true
  copiar.dataset.antes = copiar.textContent = 'Passar a tarja'
  campoTexto.value = valor
}

function cobreTexto(valor: string, escolhas?: { daMao: string[]; abertas: string[] }) {
  erro.hidden = true
  const recado = !valor.trim() ? 'Cole um texto primeiro.' : valor.length > LIMITE ? 'Texto grande demais. Cole até 50 mil letras por vez.' : ''
  if (recado) {
    erro.textContent = recado
    erro.hidden = false
    campoTexto.focus()
    return
  }
  campoTexto.hidden = true
  telaTexto.hidden = dica.hidden = false
  trocar.hidden = false
  trocar.textContent = exemplo ? 'Usar o meu texto' : 'Trocar o texto'
  copiar.dataset.antes = copiar.textContent = 'Copiar sem os dados'
  telaTexto.classList.remove('passa')
  papel.poe(valor, escolhas?.daMao, escolhas?.abertas)
  void telaTexto.offsetWidth
  telaTexto.classList.add('passa')
}

function escreveResposta(valor: string) {
  resposta = pronta = ''
  campoResposta.value = valor
  campoResposta.hidden = false
  telaResposta.hidden = aviso.hidden = true
  trocarResposta.hidden = true
  copiarResposta.dataset.antes = copiarResposta.textContent = 'Devolver os nomes'
}

function devolveResposta(valor: string) {
  const recado = !valor.trim() ? 'Cole a resposta da IA primeiro.' : valor.length > LIMITE * 2 ? 'Resposta grande demais. Cole um pedaço por vez.' : ''
  if (recado) {
    aviso.textContent = recado
    aviso.hidden = false
    campoResposta.focus()
    return
  }
  resposta = valor
  campoResposta.hidden = true
  telaResposta.hidden = false
  trocarResposta.hidden = exemplo
  copiarResposta.dataset.antes = copiarResposta.textContent = 'Copiar com os nomes'
  pronta = mostraResposta(telaResposta, aviso, resposta, papel.etiquetas)
  guarda()
}

trocar.onclick = () => {
  const primeira = exemplo
  exemplo = false
  escreveTexto(primeira ? '' : papel.texto)
  if (primeira) escreveResposta('')
  campoTexto.focus()
  campoTexto.select()
}
trocarResposta.onclick = () => {
  escreveResposta('')
  guarda()
  campoResposta.focus()
}

// Colou, já cobre. Quem digita usa o botão.
campoTexto.addEventListener('paste', () => setTimeout(() => cobreTexto(campoTexto.value)))
campoResposta.addEventListener('paste', () => setTimeout(() => devolveResposta(campoResposta.value)))

copiar.onclick = () => {
  if (!campoTexto.hidden) return cobreTexto(campoTexto.value)
  void copia(papel.quantas ? `${papel.saida()}\n\n${AVISO_PARA_IA}` : papel.saida(), copiar, 'Copiado. Agora cole na IA')
}
copiarResposta.onclick = () => {
  if (!campoResposta.hidden) return devolveResposta(campoResposta.value)
  void copia(pronta, copiarResposta, 'Copiado')
}

document.addEventListener('selectionchange', () => {
  const alvo = telaTexto.hidden ? null : papel.selecionado()
  cobrir.hidden = !alvo
  if (alvo) cobrir.textContent = `Cobrir “${alvo.length > 24 ? alvo.slice(0, 22) + '…' : alvo}”`
})
// No toque, o botão tira a seleção antes do clique. Por isso guarda o alvo ao encostar.
let alvoDoToque: string | null = null
cobrir.addEventListener('pointerdown', (e) => {
  alvoDoToque = papel.selecionado()
  e.preventDefault()
})
cobrir.onclick = () => {
  const alvo = alvoDoToque ?? papel.selecionado()
  alvoDoToque = null
  if (alvo) papel.cobre(alvo)
  cobrir.hidden = true
}

function comeca() {
  try {
    const g = JSON.parse(sessionStorage.getItem(CHAVE) ?? 'null')
    if (g?.texto) {
      exemplo = false
      cobreTexto(g.texto, { daMao: g.daMao ?? [], abertas: g.abertas ?? [] })
      if (g.resposta) devolveResposta(g.resposta)
      else escreveResposta('')
      return
    }
  } catch {
    // Dado velho ou estragado: começa pelo exemplo.
  }
  cobreTexto(TEXTO)
  devolveResposta(RESPOSTA)
}
comeca()
