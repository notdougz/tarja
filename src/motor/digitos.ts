/** Contas de dígito verificador. Um número que fecha a conta quase nunca é coincidência. */

export const soDigitos = (t: string) => t.replace(/\D/g, '')
const repetido = (d: string) => /^(.)\1+$/.test(d)

export function cpf(t: string): boolean {
  const d = soDigitos(t)
  if (d.length !== 11 || repetido(d)) return false
  const digito = (n: number) => {
    let s = 0
    for (let i = 0; i < n; i++) s += +d[i] * (n + 1 - i)
    return ((s * 10) % 11) % 10
  }
  return digito(9) === +d[9] && digito(10) === +d[10]
}

/** Desde julho de 2026 o CNPJ novo tem letras. Cada letra vale o código ASCII menos 48. */
export function cnpj(t: string): boolean {
  const d = t.toUpperCase().replace(/[^A-Z\d]/g, '')
  if (!/^[A-Z\d]{12}\d{2}$/.test(d) || repetido(d)) return false
  const digito = (n: number) => {
    let s = 0
    for (let i = 0; i < n; i++) s += (d.charCodeAt(i) - 48) * (((n - 1 - i) % 8) + 2)
    const r = s % 11
    return r < 2 ? 0 : 11 - r
  }
  return digito(12) === +d[12] && digito(13) === +d[13]
}

export function cartao(t: string): boolean {
  const d = soDigitos(t)
  if (d.length < 13 || d.length > 19 || repetido(d)) return false
  let s = 0
  for (let i = 0; i < d.length; i++) {
    let x = +d[d.length - 1 - i]
    if (i % 2) x = x * 2 > 9 ? x * 2 - 9 : x * 2
    s += x
  }
  return s % 10 === 0
}

/** PIS, PASEP, NIT e NIS são o mesmo número. */
export function pis(t: string): boolean {
  const d = soDigitos(t)
  if (d.length !== 11 || repetido(d)) return false
  const pesos = [3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  const r = 11 - (pesos.reduce((s, p, i) => s + p * +d[i], 0) % 11)
  return (r > 9 ? 0 : r) === +d[10]
}
