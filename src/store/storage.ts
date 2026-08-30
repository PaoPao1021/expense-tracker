import type { AppState, Transaction } from '../types'
import { presetCategories } from './presets'

const STORAGE_KEY = 'qingjizhang_state_v1'

export function defaultState(): AppState {
  return {
    version: 1,
    transactions: [],
    categories: presetCategories(),
    budget: { monthlyTotalCents: 0, categoryBudgets: {} },
    lastCategoryId: {},
  }
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw) as Partial<AppState>
    if (parsed?.version !== 1) return defaultState()
    const base = defaultState()
    return {
      version: 1,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : base.categories,
      budget: parsed.budget ?? base.budget,
      lastCategoryId: parsed.lastCategoryId ?? {},
    }
  } catch {
    return defaultState()
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (e) {
    console.error('保存数据失败', e)
  }
}

/** 校验导入的备份数据结构，合法则返回规范化后的状态，否则返回 null */
export function parseImportedState(raw: string): AppState | null {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (!data || typeof data !== 'object') return null
  const obj = data as Partial<AppState>
  if (obj.version !== 1) return null
  if (!Array.isArray(obj.transactions) || !Array.isArray(obj.categories)) return null

  const isValidTx = (t: unknown): t is Transaction => {
    if (!t || typeof t !== 'object') return false
    const o = t as Record<string, unknown>
    return (
      typeof o.id === 'string' &&
      (o.type === 'expense' || o.type === 'income') &&
      typeof o.amountCents === 'number' &&
      Number.isInteger(o.amountCents) &&
      o.amountCents > 0 &&
      typeof o.categoryId === 'string' &&
      typeof o.date === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(o.date)
    )
  }
  if (!obj.transactions.every(isValidTx)) return null
  if (!obj.categories.every((c) => !!c && typeof c === 'object' && typeof (c as { id?: unknown }).id === 'string')) {
    return null
  }

  return {
    version: 1,
    transactions: obj.transactions,
    categories: obj.categories,
    budget: obj.budget?.monthlyTotalCents !== undefined ? obj.budget : defaultState().budget,
    lastCategoryId: obj.lastCategoryId ?? {},
  }
}

export function genId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}
