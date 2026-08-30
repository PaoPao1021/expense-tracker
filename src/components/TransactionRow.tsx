import type { Category, Transaction } from '../types'
import { txAmountLabel } from '../utils/money'

interface Props {
  tx: Transaction
  category?: Category
  onClick: () => void
}

export default function TransactionRow({ tx, category, onClick }: Props) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 active:bg-white/10"
    >
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg"
        style={{ backgroundColor: (category?.color ?? '#9ca3af') + '3d' }}
      >
        {category?.icon ?? '📌'}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium text-white">
          {category?.name ?? '未知分类'}
        </span>
        {tx.note && <span className="block truncate text-xs text-white/50">{tx.note}</span>}
      </span>
      <span
        className={`shrink-0 text-[15px] font-semibold tabular-nums ${
          tx.type === 'income' ? 'text-emerald-300' : 'text-white'
        }`}
      >
        {txAmountLabel(tx.amountCents, tx.type)}
      </span>
    </button>
  )
}
