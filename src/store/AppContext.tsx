import { createContext, useContext, useEffect, useReducer } from 'react'
import type { ReactNode } from 'react'
import type { AppState, Budget, Category, Transaction, TxType } from '../types'
import { defaultState, loadState, saveState } from './storage'

export type Action =
  | { type: 'ADD_TX'; tx: Transaction }
  | { type: 'UPDATE_TX'; tx: Transaction }
  | { type: 'DELETE_TX'; id: string }
  | { type: 'ADD_CATEGORY'; category: Category }
  | { type: 'UPDATE_CATEGORY'; category: Category }
  | { type: 'MOVE_CATEGORY'; id: string; dir: -1 | 1 }
  | { type: 'DELETE_CATEGORY'; id: string }
  | { type: 'SET_BUDGET_TOTAL'; cents: number }
  | { type: 'SET_CATEGORY_BUDGET'; categoryId: string; cents: number | null }
  | { type: 'SET_LAST_CATEGORY'; txType: TxType; categoryId: string }
  | { type: 'IMPORT_STATE'; state: AppState }
  | { type: 'RESET_STATE' }

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'ADD_TX':
      return {
        ...state,
        transactions: [action.tx, ...state.transactions],
        lastCategoryId: { ...state.lastCategoryId, [action.tx.type]: action.tx.categoryId },
      }
    case 'UPDATE_TX':
      return {
        ...state,
        transactions: state.transactions.map((t) => (t.id === action.tx.id ? action.tx : t)),
        lastCategoryId: { ...state.lastCategoryId, [action.tx.type]: action.tx.categoryId },
      }
    case 'DELETE_TX':
      return { ...state, transactions: state.transactions.filter((t) => t.id !== action.id) }
    case 'ADD_CATEGORY':
      return { ...state, categories: [...state.categories, action.category] }
    case 'UPDATE_CATEGORY':
      return {
        ...state,
        categories: state.categories.map((c) => (c.id === action.category.id ? action.category : c)),
      }
    case 'MOVE_CATEGORY': {
      const target = state.categories.find((c) => c.id === action.id)
      if (!target) return state
      const siblings = state.categories
        .filter((c) => c.type === target.type)
        .sort((a, b) => a.order - b.order)
      const idx = siblings.findIndex((c) => c.id === action.id)
      const swapWith = idx + action.dir
      if (idx < 0 || swapWith < 0 || swapWith >= siblings.length) return state
      const a = siblings[idx]
      const b = siblings[swapWith]
      return {
        ...state,
        categories: state.categories.map((c) =>
          c.id === a.id ? { ...c, order: b.order } : c.id === b.id ? { ...c, order: a.order } : c,
        ),
      }
    }
    case 'DELETE_CATEGORY': {
      const cat = state.categories.find((c) => c.id === action.id)
      if (!cat) return state
      const remaining = state.categories
        .filter((c) => c.id !== action.id)
        .filter((c) => !(c.type === cat.type && c.order > cat.order))
        .map((c) => (c.type === cat.type && c.order > cat.order ? { ...c, order: c.order - 1 } : c))
      const budgets: Record<string, number> = { ...state.budget.categoryBudgets }
      delete budgets[action.id]
      return {
        ...state,
        categories: remaining,
        budget: { ...state.budget, categoryBudgets: budgets },
      }
    }
    case 'SET_BUDGET_TOTAL':
      return { ...state, budget: { ...state.budget, monthlyTotalCents: action.cents } }
    case 'SET_CATEGORY_BUDGET': {
      const budgets = { ...state.budget.categoryBudgets }
      if (action.cents === null) delete budgets[action.categoryId]
      else budgets[action.categoryId] = action.cents
      return { ...state, budget: { ...state.budget, categoryBudgets: budgets } }
    }
    case 'SET_LAST_CATEGORY':
      return {
        ...state,
        lastCategoryId: { ...state.lastCategoryId, [action.txType]: action.categoryId },
      }
    case 'IMPORT_STATE':
      return action.state
    case 'RESET_STATE':
      return defaultState()
    default:
      return state
  }
}

interface AppContextValue {
  state: AppState
  dispatch: React.Dispatch<Action>
  categoryMap: Map<string, Category>
  budget: Budget
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)

  useEffect(() => {
    saveState(state)
  }, [state])

  const categoryMap = new Map(state.categories.map((c) => [c.id, c]))

  return (
    <AppContext.Provider value={{ state, dispatch, categoryMap, budget: state.budget }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp 必须在 AppProvider 内使用')
  return ctx
}
