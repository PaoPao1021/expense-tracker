export type TxType = 'expense' | 'income'

/** 一笔账单，金额以「分」为单位的正整数存储，避免浮点误差 */
export interface Transaction {
  id: string
  type: TxType
  amountCents: number
  categoryId: string
  note: string
  /** 'YYYY-MM-DD' */
  date: string
  createdAt: number
  updatedAt: number
}

export interface Category {
  id: string
  name: string
  /** emoji 图标 */
  icon: string
  type: TxType
  /** 十六进制色值，用于图表与图标底色 */
  color: string
  isPreset: boolean
  order: number
}

/** 预算金额同样以「分」为单位 */
export interface Budget {
  monthlyTotalCents: number
  categoryBudgets: Record<string, number>
}

export interface AppState {
  version: 1
  transactions: Transaction[]
  categories: Category[]
  budget: Budget
  /** 每种类型记住最近使用的分类，加快记账 */
  lastCategoryId: Partial<Record<TxType, string>>
}
