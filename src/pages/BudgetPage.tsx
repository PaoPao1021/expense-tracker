import { useMemo, useState } from 'react'
import { useApp } from '../store/AppContext'
import { dayjs, monthLabel } from '../utils/date'
import { fenToYuan, yuanToFen } from '../utils/money'
import Modal from '../components/Modal'
import MonthNav from '../components/MonthNav'
import { useToast } from '../components/Toast'

/** 按使用比例返回进度条填充样式（霓虹渐变 + 光晕） */
function progressFill(ratio: number): React.CSSProperties {
  if (ratio > 1) {
    return {
      background: 'linear-gradient(90deg, #f87171, #f472b6)',
      boxShadow: '0 0 16px rgba(248, 113, 113, 0.5)',
    }
  }
  if (ratio >= 0.7) {
    return {
      background: 'linear-gradient(90deg, #fbbf24, #fb923c)',
      boxShadow: '0 0 16px rgba(251, 191, 36, 0.5)',
    }
  }
  return {
    background: 'linear-gradient(90deg, #60a5fa, #a78bfa)',
    boxShadow: '0 0 16px rgba(96, 165, 250, 0.5)',
  }
}

export default function BudgetPage() {
  const { state, dispatch, categoryMap, budget } = useApp()
  const { show } = useToast()
  const [month, setMonth] = useState(() => dayjs().startOf('month'))
  const [totalModal, setTotalModal] = useState(false)
  const [totalInput, setTotalInput] = useState('')
  const [addModal, setAddModal] = useState(false)
  const [newCatId, setNewCatId] = useState('')
  const [newCatInput, setNewCatInput] = useState('')
  const [editCatId, setEditCatId] = useState<string | null>(null)
  const [editCatInput, setEditCatInput] = useState('')

  const prefix = month.format('YYYY-MM')
  const monthTxs = useMemo(
    () => state.transactions.filter((t) => t.date.startsWith(prefix) && t.type === 'expense'),
    [state.transactions, prefix],
  )
  const monthSpent = monthTxs.reduce((s, t) => s + t.amountCents, 0)
  const spentByCat = useMemo(() => {
    const map = new Map<string, number>()
    for (const t of monthTxs) map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + t.amountCents)
    return map
  }, [monthTxs])

  const totalCents = budget.monthlyTotalCents
  const hasTotal = totalCents > 0
  const usedPct = hasTotal ? Math.min(monthSpent / totalCents, 1) : 0
  const usedRatio = hasTotal ? Math.round((monthSpent / totalCents) * 100) : 0

  const isCurrentMonth = month.isSame(dayjs(), 'month')
  const isFutureMonth = month.isAfter(dayjs(), 'month')
  const daysInMonth = month.daysInMonth()
  const daysLeft = isCurrentMonth ? daysInMonth - dayjs().date() + 1 : 0
  const remaining = totalCents - monthSpent
  const dailyAvailable = remaining > 0 && daysLeft > 0 ? Math.floor(remaining / daysLeft) : 0
  const timePct = isCurrentMonth ? Math.round((dayjs().date() / daysInMonth) * 100) : 100

  const budgetedCats = useMemo(
    () =>
      Object.entries(budget.categoryBudgets)
        .map(([catId, cents]) => ({ catId, cents }))
        .sort((a, b) => b.cents - a.cents),
    [budget.categoryBudgets],
  )
  const availableCats = state.categories
    .filter((c) => c.type === 'expense' && !(c.id in budget.categoryBudgets))
    .sort((a, b) => a.order - b.order)

  function saveTotal() {
    const cents = yuanToFen(totalInput)
    if (cents === null) {
      show('请输入正确的金额')
      return
    }
    dispatch({ type: 'SET_BUDGET_TOTAL', cents })
    setTotalModal(false)
    show(cents === 0 ? '已清除总预算' : '预算已保存')
  }

  function saveCategoryBudget() {
    const cents = yuanToFen(newCatInput)
    if (cents === null) {
      show('请输入正确的金额')
      return
    }
    if (!newCatId) {
      show('请选择分类')
      return
    }
    dispatch({ type: 'SET_CATEGORY_BUDGET', categoryId: newCatId, cents })
    setAddModal(false)
    setNewCatId('')
    setNewCatInput('')
    show('分类预算已保存')
  }

  return (
    <div>
      {/* 吸顶玻璃导航 */}
      <div
        className="glass-nav sticky top-0 z-40 px-4 py-3"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.75rem)' }}
      >
        <h1 className="text-lg font-semibold text-white drop-shadow-[0_1px_4px_rgba(31,38,135,0.4)]">
          预算
        </h1>
      </div>

      <div className="px-4 pt-4">
        {/* 总预算玻璃卡片 */}
        <section className="glass-card relative overflow-hidden p-5">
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
          <div className="mt-4 flex items-center justify-between">
            <h2 className="text-sm font-medium text-white/60">本月总预算</h2>
            <button
              onClick={() => {
                setTotalInput(totalCents ? fenToYuan(totalCents) : '')
                setTotalModal(true)
              }}
              className="glass-chip border px-3 py-1 text-xs"
            >
              {hasTotal ? '修改' : '设置'}
            </button>
          </div>

          {!hasTotal ? (
            <div className="py-6 text-center">
              <p className="text-sm text-white/60">还没有设置月总预算</p>
              <button
                onClick={() => {
                  setTotalInput('')
                  setTotalModal(true)
                }}
                className="glass-cta mt-4 rounded-full px-6 py-2.5 text-sm"
              >
                去设置
              </button>
            </div>
          ) : (
            <>
              <div className="mt-3 flex items-baseline gap-2">
                <span
                  className={`text-3xl font-semibold tabular-nums drop-shadow-[0_2px_8px_rgba(31,38,135,0.35)] ${
                    remaining < 0 ? 'text-red-300' : 'text-white'
                  }`}
                >
                  {fenToYuan(remaining, true)}
                </span>
                <span className="text-xs text-white/60">{remaining < 0 ? '已超支' : '剩余可用'}</span>
              </div>
              <div className="glass-progress mt-3 h-2.5">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${usedPct * 100}%`, ...progressFill(monthSpent / totalCents) }}
                />
              </div>
              <div className="mt-2 flex justify-between text-xs text-white/50">
                <span>
                  已支出 <span className="font-medium text-white/90">{fenToYuan(monthSpent)}</span>
                </span>
                <span>
                  预算 {fenToYuan(totalCents)} · 已用 {usedRatio}%
                </span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center">
                <div>
                  <p className="text-[10px] text-white/50">日均可用</p>
                  <p className="mt-0.5 text-sm font-semibold tabular-nums text-white">
                    {isFutureMonth ? '-' : remaining <= 0 ? '0' : fenToYuan(dailyAvailable)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-white/50">剩余天数</p>
                  <p className="mt-0.5 text-sm font-semibold tabular-nums text-white">
                    {isFutureMonth ? '-' : isCurrentMonth ? daysLeft : '已结束'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-white/50">节奏</p>
                  <p
                    className={`mt-0.5 text-sm font-semibold ${
                      usedRatio > timePct ? 'text-red-300' : 'text-emerald-300'
                    }`}
                  >
                    {usedRatio > timePct ? '偏快' : usedRatio === 0 ? '-' : '正常'}
                  </p>
                </div>
              </div>
            </>
          )}
          </div>
        </section>

        {/* 分类预算玻璃卡片 */}
        <section className="glass-card mt-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">分类预算</h2>
            <button
              onClick={() => {
                setNewCatId(availableCats[0]?.id ?? '')
                setNewCatInput('')
                setAddModal(true)
              }}
              disabled={availableCats.length === 0}
              className="glass-chip border px-3 py-1 text-xs disabled:opacity-40"
            >
              + 添加
            </button>
          </div>

          {budgetedCats.length === 0 ? (
            <p className="py-6 text-center text-sm text-white/50">
              可为餐饮、购物等高频分类单独设置预算
            </p>
          ) : (
            <ul className="mt-4 space-y-4">
              {budgetedCats.map(({ catId, cents }) => {
                const cat = categoryMap.get(catId)
                const spent = spentByCat.get(catId) ?? 0
                const ratio = spent / cents
                const pct = Math.round(ratio * 100)
                return (
                  <li key={catId} className="flex items-center gap-3">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base"
                      style={{ backgroundColor: (cat?.color ?? '#9ca3af') + '3d' }}
                    >
                      {cat?.icon ?? '📌'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[13px] font-medium text-white">
                          {cat?.name ?? '未知'}
                        </span>
                        <span className="shrink-0 text-xs tabular-nums text-white/70">
                          {fenToYuan(spent)} / {fenToYuan(cents)}
                          <span
                            className={`ml-1.5 font-medium ${pct > 100 ? 'text-red-300' : 'text-white/50'}`}
                          >
                            {pct}%
                          </span>
                        </span>
                      </div>
                      <div className="glass-progress mt-1.5 h-1.5">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${Math.min(pct, 100)}%`, ...progressFill(ratio) }}
                        />
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setEditCatId(catId)
                        setEditCatInput(fenToYuan(cents))
                      }}
                      className="glass-chip glass-chip-active shrink-0 border px-2.5 py-1 text-xs"
                    >
                      编辑
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      {/* 总预算编辑 */}
      <Modal open={totalModal} title="月总预算" onClose={() => setTotalModal(false)}>
        <div className="glass-subtle flex items-center gap-2 px-4 py-3">
          <span className="text-lg font-medium text-white/60">¥</span>
          <input
            autoFocus
            inputMode="decimal"
            value={totalInput}
            onChange={(e) => setTotalInput(e.target.value.replace(/[^\d.]/g, ''))}
            placeholder="0.00"
            className="w-full bg-transparent text-xl font-semibold text-white placeholder:text-white/30 focus:outline-none"
          />
        </div>
        <p className="mt-2 text-xs text-white/50">填 0 表示清除总预算</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button onClick={() => setTotalModal(false)} className="glass-btn py-2.5 text-sm">
            取消
          </button>
          <button onClick={saveTotal} className="glass-cta py-2.5 text-sm">
            保存
          </button>
        </div>
      </Modal>

      {/* 添加分类预算 */}
      <Modal open={addModal} title="添加分类预算" onClose={() => setAddModal(false)}>
        {availableCats.length === 0 ? (
          <p className="py-4 text-center text-sm text-white/50">所有支出分类都已设置预算</p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-2">
              {availableCats.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setNewCatId(c.id)}
                  className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 transition-all duration-200 ${
                    newCatId === c.id
                      ? 'border-white/40 bg-white/20'
                      : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <span className="text-lg">{c.icon}</span>
                  <span className="text-[10px] text-white/70">{c.name}</span>
                </button>
              ))}
            </div>
            <div className="glass-subtle flex items-center gap-2 px-4 py-3">
              <span className="text-lg font-medium text-white/60">¥</span>
              <input
                autoFocus
                inputMode="decimal"
                value={newCatInput}
                onChange={(e) => setNewCatInput(e.target.value.replace(/[^\d.]/g, ''))}
                placeholder="每月预算金额"
                className="w-full bg-transparent text-xl font-semibold text-white placeholder:text-white/30 focus:outline-none"
              />
            </div>
            <button onClick={saveCategoryBudget} className="glass-cta w-full py-3 text-sm">
              保存
            </button>
          </div>
        )}
      </Modal>

      {/* 编辑/移除分类预算 */}
      <Modal open={!!editCatId} title="编辑分类预算" onClose={() => setEditCatId(null)}>
        <div className="glass-subtle flex items-center gap-2 px-4 py-3">
          <span className="text-lg font-medium text-white/60">¥</span>
          <input
            autoFocus
            inputMode="decimal"
            value={editCatInput}
            onChange={(e) => setEditCatInput(e.target.value.replace(/[^\d.]/g, ''))}
            className="w-full bg-transparent text-xl font-semibold text-white focus:outline-none"
          />
        </div>
        <div className="mt-5 grid grid-cols-3 gap-3">
          <button
            onClick={() => {
              if (editCatId) dispatch({ type: 'SET_CATEGORY_BUDGET', categoryId: editCatId, cents: null })
              setEditCatId(null)
              show('已移除')
            }}
            className="glass-danger py-2.5 text-sm"
          >
            移除
          </button>
          <button onClick={() => setEditCatId(null)} className="glass-btn py-2.5 text-sm">
            取消
          </button>
          <button
            onClick={() => {
              const cents = yuanToFen(editCatInput)
              if (cents === null) {
                show('请输入正确的金额')
                return
              }
              if (editCatId) dispatch({ type: 'SET_CATEGORY_BUDGET', categoryId: editCatId, cents })
              setEditCatId(null)
              show('已保存')
            }}
            className="glass-cta py-2.5 text-sm"
          >
            保存
          </button>
        </div>
      </Modal>
    </div>
  )
}
