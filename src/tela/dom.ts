type Filho = Node | string | false | null | undefined

/** Cria elementos só com texto, nunca com HTML: o que a pessoa cola não pode virar código. */
export function cria<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<Omit<HTMLElementTagNameMap[K], 'style'>> & { dados?: Record<string, string> } = {},
  ...filhos: Filho[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  const { dados, ...resto } = props
  Object.assign(e, resto)
  for (const [k, v] of Object.entries(dados ?? {})) e.dataset[k] = v
  e.append(...filhos.filter((f): f is Node | string => !!f))
  return e
}

export const pega = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

/** Copia e avisa no próprio botão. */
export async function copia(texto: string, botao: HTMLButtonElement, feito: string) {
  let deu = true
  try {
    await navigator.clipboard.writeText(texto)
  } catch {
    // Navegador antigo ou página sem permissão: seleciona um campo escondido e copia do jeito velho.
    const campo = cria('textarea', { value: texto, className: 'fora' })
    document.body.append(campo)
    campo.select()
    deu = document.execCommand('copy')
    campo.remove()
  }
  const antes = (botao.dataset.antes ??= botao.textContent!)
  botao.textContent = deu ? feito : 'O navegador não deixou copiar'
  clearTimeout(Number(botao.dataset.relogio))
  botao.dataset.relogio = String(setTimeout(() => (botao.textContent = antes), 3200))
}
