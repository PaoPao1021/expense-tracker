/** 分 -> '1,234.56'，withSymbol 时加 ¥ 前缀；负数自动带 - 号 */
export function fenToYuan(cents: number, withSymbol = false): string {
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  const s = (abs / 100).toFixed(2)
  const [int, dec] = s.split('.')
  const grouped = Number(int).toLocaleString('en-US')
  return `${sign}${withSymbol ? '¥' : ''}${grouped}.${dec}`
}

/** 用户输入的元字符串 -> 分；非法或 <=0 返回 null */
export function yuanToFen(input: string): number | null {
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(input)) return null
  const [int, dec = ''] = input.split('.')
  return parseInt(int, 10) * 100 + parseInt((dec + '00').slice(0, 2), 10)
}

/** 分 -> 记账页可继续编辑的输入串（去掉多余的 0） */
export function fenToInput(cents: number): string {
  if (!cents) return ''
  const s = (Math.abs(cents) / 100).toFixed(2)
  const trimmed = s.replace(/\.?0+$/, '')
  return cents < 0 ? `-${trimmed}` : trimmed
}

export function txAmountLabel(cents: number, type: 'expense' | 'income'): string {
  return type === 'expense' ? `-${fenToYuan(cents)}` : `+${fenToYuan(cents)}`
}

/** 环比变化文案：返回 null 表示无变化/无法计算 */
export function percentChange(cur: number, prev: number): { dir: 'up' | 'down'; pct: number } | null {
  if (prev === 0) return cur > 0 ? { dir: 'up', pct: 100 } : null
  if (cur === prev) return null
  const pct = Math.round(Math.abs(cur - prev) / Math.abs(prev) * 100)
  if (pct === 0) return null
  return { dir: cur > prev ? 'up' : 'down', pct }
}
