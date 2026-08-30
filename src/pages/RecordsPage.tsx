import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../store/AppContext'
import type { Transaction, TxType } from '../types'
import { dayjs, dateLabel, monthLabel } from '../utils/date'
import { fenToYuan } from '../utils/money'
import MonthNav from '../components/MonthNav'
import Modal from '../components/Modal'
import TransactionRow from '../components/TransactionRow'

interface Filter {
  type: 'all' | TxType
  categoryIds: string[]
  rangeStart: string
  rangeEnd: string
  min: string
  max: string
}

const EMPTY_FILTER: Filter = {
  type: 'all',
  categoryIds: [],
  rangeStart: '',
  rangeEnd: '',
  min: '',
  max: '',
}

export default function RecordsPage() {
  const navigate = useNavigate()
  const { state, dispatch, categoryMap } = useApp()
  const [month, setMonth] = useState(() => dayjs().startOf('month'))
  const [keyword, setKeyword] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [filter, setFilter] = useState<Filter>(EMPTY_FILTER)
  const [selectedTxId, setSelectedTxId] = useState<string | null>(null)

  const kw = keyword.trim().toLowerCase()
  const filtering =
    kw !== '' ||
    filter.type !== 'all' ||
    filter.categoryIds.length > 0 ||
    filter.rangeStart !== '' ||
    filter.rangeEnd !== '' ||
    filter.min !== '' ||
    filter.max !== ''

  const matchFilter = (t: Transaction): boolean => {
    if (filter.type !== 'all' && t.type !== filter.type) return false
    if (filter.categoryIds.length > 0 && !filter.categoryIds.includes(t.categoryId)) return false
    if (kw) {
      const cat = categoryMap.get(t.categoryId)
      const hay = `${t.note} ${cat?.name ?? ''}`.toLowerCase()
      if (!hay.includes(kw)) return false
    }
    if (filter.rangeStart && t.date < filter.rangeStart) return false
    if (filter.rangeEnd && t.date > filter.rangeEnd) return false
    if (filter.min !== '') {
      const min = Number(filter.min)
      if (!Number.isNaN(min) && t.amountCents < Math.round(min * 100)) return false
    }
    if (filter.max !== '') {
      const max = Number(filter.max)
      if (!Number.isNaN(max) && t.amountCents > Math.round(max * 100)) return false
    }
    return true
  }

  const scope = useMemo(() => {
    if (filtering) return state.transactions.filter(matchFilter)
    const prefix = month.format('YYYY-MM')
    return state.transactions
      .filter((t) => t.date.startsWith(prefix))
      .filter(matchFilter)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.transactions, filtering, month.format('YYYY-MM'), keyword, filter, categoryMap])

  const grouped = useMemo(() => {
    const sorted = [...scope].sort((a, b) =>
      a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1,
    )
    const map = new Map<string, Transaction[]>()
    for (const t of sorted) {
      const list = map.get(t.date)
      if (list) list.push(t)
      else map.set(t.date, [t])
    }
    return map
  }, [scope])

  const scopeTotals = useMemo(() => {
    let expense = 0
    let income = 0
    for (const t of scope) {
      if (t.type === 'expense') expense += t.amountCents
      else income += t.amountCents
    }
    return { expense, income }
  }, [scope])

  const selectedTx = selectedTxId ? state.transactions.find((t) => t.id === selectedTxId) ?? null : null
  const selectedCat = selectedTx ? categoryMap.get(selectedTx.categoryId) : undefined

  const activeFilterCount =
    (filter.type !== 'all' ? 1 : 0) +
    (filter.categoryIds.length > 0 ? 1 : 0) +
    ((filter.rangeStart || filter.rangeEnd) ? 1 : 0) +
    ((filter.min || filter.max) ? 1 : 0)

  const balance = scopeTotals.income - scopeTotals.expense

  return (
    <div>
      {/* 吸顶玻璃导航 */}
      <div
        className="glass-nav sticky top-0 z-40 px-4 py-3"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.75rem)' }}
      >
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold text-white drop-shadow-[0_1px_4px_rgba(31,38,135,0.4)]">
            轻记账
          </h1>
          <button
            onClick={() => setShowSearch((v) => !v)}
            aria-label="搜索"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/85 transition-all duration-200 hover:bg-white/20 active:scale-95"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {showSearch && (
          <div className="mt-3 flex items-center gap-2">
            <div className="glass-input glass-blur-md flex flex-1 items-center gap-2 px-3.5 py-2">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 text-white/50">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
              </svg>
              <input
                autoFocus
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜索备注或分类"
                className="w-full bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none"
              />
            </div>
            <button
              onClick={() => setFilterOpen(true)}
              className={`relative rounded-full px-3.5 py-2 text-sm transition-all duration-200 active:scale-95 ${
                activeFilterCount > 0 ? 'glass-chip-active border' : 'glass-chip border'
              }`}
            >
              筛选
              {activeFilterCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#f472b6] text-[10px] font-semibold text-white shadow-[0_0_8px_rgba(244,114,182,0.6)]">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        )}
      </div>

      <div className="px-4 pt-4">
        {!filtering ? (
          /* 月度汇总玻璃卡片 */
          <section className="glass-card relative overflow-hidden p-4">
            <span aria-hidden className="glass-watermark">
              ¥
            </span>
            <div className="relative">
              <MonthNav
                label={monthLabel(month)}
                onPrev={() => setMonth((m) => m.subtract(1, 'month'))}
                onNext={() => setMonth((m) => m.add(1, 'month'))}
                nextDisabled={!month.add(1, 'month').startOf('month').isBefore(dayjs(), 'month')}
              />
              <div className="mt-4 grid grid-cols-3 text-center">
                <div>
                  <p className="text-xs text-white/60">支出</p>
                  <p className="mt-0.5 text-lg font-semibold tabular-nums text-white">
                    {fenToYuan(scopeTotals.expense)}
                  </p>
                </div>
                <div className="border-x border-white/10">
                  <p className="text-xs text-white/60">收入</p>
                  <p className="mt-0.5 text-lg font-semibold tabular-nums text-white">
                    {fenToYuan(scopeTotals.income)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-white/60">结余</p>
                  <p
                    className={`mt-0.5 text-lg font-semibold tabular-nums ${
                      balance < 0 ? 'text-red-300' : 'text-white'
                    }`}
                  >
                    {fenToYuan(balance)}
                  </p>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <div className="glass-card flex items-center justify-between px-4 py-3">
            <span className="text-xs text-white/80">
              搜索结果 {scope.length} 笔 · 支出 {fenToYuan(scopeTotals.expense)} · 收入{' '}
              {fenToYuan(scopeTotals.income)}
            </span>
            <button
              onClick={() => {
                setKeyword('')
                setFilter(EMPTY_FILTER)
              }}
              className="glass-chip shrink-0 border px-3 py-1 text-xs"
            >
              清除
            </button>
          </div>
        )}

        {/* 流水列表：每天一张玻璃卡片 */}
        {grouped.size === 0 ? (
          <div className="glass-card mt-4 flex flex-col items-center p-8 text-center">
            <span className="text-5xl drop-shadow-[0_4px_12px_rgba(31,38,135,0.4)]">🧾</span>
            <p className="mt-4 text-sm text-white/70">
              {filtering ? '没有符合条件的记录' : `${monthLabel(month)} 暂无记录`}
            </p>
            {!filtering && (
              <button
                onClick={() => navigate('/add')}
                className="glass-cta mt-5 rounded-full px-6 py-2.5 text-sm"
              >
                去记一笔
              </button>
            )}
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {[...grouped.entries()].map(([date, txs]) => {
              let dayExpense = 0
              let dayIncome = 0
              for (const t of txs) {
                if (t.type === 'expense') dayExpense += t.amountCents
                else dayIncome += t.amountCents
              }
              return (
                <section key={date} className="glass-card overflow-hidden">
                  <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.04] px-4 py-2">
                    <span className="text-xs font-medium text-white/80">{dateLabel(date)}</span>
                    <span className="text-xs text-white/50">
                      {dayExpense > 0 && <span>支出 {fenToYuan(dayExpense)}</span>}
                      {dayExpense > 0 && dayIncome > 0 && <span className="mx-1.5">·</span>}
                      {dayIncome > 0 && <span>收入 {fenToYuan(dayIncome)}</span>}
                    </span>
                  </div>
                  <div className="divide-y divide-white/5">
                    {txs.map((t) => (
                      <TransactionRow
                        key={t.id}
                        tx={t}
                        category={categoryMap.get(t.categoryId)}
                        onClick={() => setSelectedTxId(t.id)}
                      />
                    ))}
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </div>

      {/* 记录操作面板 */}
      <Modal open={!!selectedTx} title="记录详情" onClose={() => setSelectedTxId(null)}>
        {selectedTx && (
          <>
            <div className="glass-subtle flex items-center gap-3 p-4">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl"
                style={{ backgroundColor: (selectedCat?.color ?? '#9ca3af') + '3d' }}
              >
                {selectedCat?.icon ?? '📌'}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-medium text-white">{selectedCat?.name ?? '未知分类'}</p>
                <p className="mt-0.5 text-xs text-white/50">
                  {dateLabel(selectedTx.date)}
                  {selectedTx.note ? ` · ${selectedTx.note}` : ''}
                </p>
              </div>
              <p
                className={`text-lg font-semibold tabular-nums ${
                  selectedTx.type === 'income' ? 'text-emerald-300' : 'text-white'
                }`}
              >
                {selectedTx.type === 'expense' ? '-' : '+'}
                {fenToYuan(selectedTx.amountCents)}
              </p>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                onClick={() => navigate(`/add?edit=${selectedTx.id}`)}
                className="glass-btn py-2.5 text-sm"
              >
                编辑
              </button>
              <button
                onClick={() => {
                  dispatch({ type: 'DELETE_TX', id: selectedTx.id })
                  setSelectedTxId(null)
                }}
                className="glass-danger py-2.5 text-sm"
              >
                删除
              </button>
            </div>
          </>
        )}
      </Modal>

      {/* 筛选面板 */}
      <Modal open={filterOpen} title="筛选" onClose={() => setFilterOpen(false)}>
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-xs font-medium text-white/50">类型</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['all', '全部'],
                  ['expense', '支出'],
                  ['income', '收入'],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  onClick={() => setFilter((f) => ({ ...f, type: v }))}
                  className={`border py-2 text-sm transition-all duration-200 active:scale-[0.98] ${
                    filter.type === v ? 'glass-chip-active' : 'glass-chip'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-white/50">分类（可多选）</p>
            <div className="flex flex-wrap gap-2">
              {state.categories
                .filter((c) => filter.type === 'all' || c.type === filter.type)
                .sort((a, b) => a.order - b.order)
                .map((c) => {
                  const on = filter.categoryIds.includes(c.id)
                  return (
                    <button
                      key={c.id}
                      onClick={() =>
                        setFilter((f) => ({
                          ...f,
                          categoryIds: on
                            ? f.categoryIds.filter((x) => x !== c.id)
                            : [...f.categoryIds, c.id],
                        }))
                      }
                      className={`border px-3 py-1.5 text-xs ${on ? 'glass-chip-active' : 'glass-chip'}`}
                    >
                      {c.icon} {c.name}
                    </button>
                  )
                })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-white/50">日期范围</p>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={filter.rangeStart}
                onChange={(e) => setFilter((f) => ({ ...f, rangeStart: e.target.value }))}
                className="glass-input flex-1 px-3 py-2 text-sm"
              />
              <span className="text-white/50">至</span>
              <input
                type="date"
                value={filter.rangeEnd}
                onChange={(e) => setFilter((f) => ({ ...f, rangeEnd: e.target.value }))}
                className="glass-input flex-1 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-white/50">金额范围（元）</p>
            <div className="flex items-center gap-2">
              <input
                inputMode="decimal"
                value={filter.min}
                onChange={(e) => setFilter((f) => ({ ...f, min: e.target.value.replace(/[^\d.]/g, '') }))}
                placeholder="最小"
                className="glass-input w-full px-3 py-2 text-sm"
              />
              <span className="text-white/50">-</span>
              <input
                inputMode="decimal"
                value={filter.max}
                onChange={(e) => setFilter((f) => ({ ...f, max: e.target.value.replace(/[^\d.]/g, '') }))}
                placeholder="最大"
                className="glass-input w-full px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => {
                setFilter(EMPTY_FILTER)
                setKeyword('')
              }}
              className="glass-btn py-2.5 text-sm"
            >
              清除筛选
            </button>
            <button onClick={() => setFilterOpen(false)} className="glass-cta py-2.5 text-sm">
              确定
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
