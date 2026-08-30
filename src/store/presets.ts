import type { Category, TxType } from '../types'

interface PresetDef {
  id: string
  name: string
  icon: string
  color: string
}

const EXPENSE_PRESETS: PresetDef[] = [
  { id: 'exp_food', name: '餐饮', icon: '🍜', color: '#f97316' },
  { id: 'exp_shop', name: '购物', icon: '🛍️', color: '#ec4899' },
  { id: 'exp_traffic', name: '交通', icon: '🚇', color: '#3b82f6' },
  { id: 'exp_daily', name: '日用', icon: '🧻', color: '#14b8a6' },
  { id: 'exp_fruit', name: '水果', icon: '🍎', color: '#ef4444' },
  { id: 'exp_fun', name: '娱乐', icon: '🎮', color: '#8b5cf6' },
  { id: 'exp_phone', name: '通讯', icon: '📱', color: '#06b6d4' },
  { id: 'exp_home', name: '住房', icon: '🏠', color: '#84cc16' },
  { id: 'exp_medical', name: '医疗', icon: '💊', color: '#f43f5e' },
  { id: 'exp_study', name: '学习', icon: '📚', color: '#6366f1' },
  { id: 'exp_travel', name: '旅行', icon: '✈️', color: '#0ea5e9' },
  { id: 'exp_pet', name: '宠物', icon: '🐱', color: '#a855f7' },
  { id: 'exp_gift', name: '人情', icon: '🎁', color: '#f59e0b' },
  { id: 'exp_other', name: '其他', icon: '📌', color: '#6b7280' },
]

const INCOME_PRESETS: PresetDef[] = [
  { id: 'inc_salary', name: '工资', icon: '💰', color: '#10b981' },
  { id: 'inc_parttime', name: '兼职', icon: '💼', color: '#22c55e' },
  { id: 'inc_invest', name: '理财', icon: '📈', color: '#059669' },
  { id: 'inc_redpacket', name: '红包', icon: '🧧', color: '#e11d48' },
  { id: 'inc_refund', name: '退款', icon: '↩️', color: '#0d9488' },
  { id: 'inc_other', name: '其他', icon: '📌', color: '#6b7280' },
]

export const EXPENSE_EMOJIS = [
  '🍜', '🍚', '☕', '🛍️', '🚇', '🚌', '🚕', '⛽', '🧻', '🍎',
  '🎮', '🎬', '📱', '🏠', '💊', '📚', '✈️', '🐱', '🎁', '💇',
  '👕', '👟', '💡', '💧', '🔌', '🏀', '⚽', '🧸', '📌', '🧾',
]

export const INCOME_EMOJIS = [
  '💰', '💼', '📈', '🧧', '↩️', '🏦', '💎', '🎯', '🤝', '📌',
]

export const CATEGORY_COLORS = [
  '#f97316', '#ec4899', '#3b82f6', '#14b8a6', '#ef4444', '#8b5cf6',
  '#06b6d4', '#84cc16', '#f43f5e', '#6366f1', '#0ea5e9', '#a855f7',
  '#f59e0b', '#10b981', '#6b7280',
]

export function presetCategories(): Category[] {
  const build = (defs: PresetDef[], type: TxType): Category[] =>
    defs.map((d, i) => ({
      id: d.id,
      name: d.name,
      icon: d.icon,
      type,
      color: d.color,
      isPreset: true,
      order: i,
    }))
  return [...build(EXPENSE_PRESETS, 'expense'), ...build(INCOME_PRESETS, 'income')]
}
