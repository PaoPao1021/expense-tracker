import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useApp } from '../store/AppContext'
import type { TxType } from '../types'
import { dayjs, eachDay, inRange, monthLabel, monthRange, weekLabel, weekRange } from '../utils/date'
import { fenToYuan, percentChange } from '../utils/money'

const OTHER_COLOR = '#9ca3af'

const CHART_TOOLTIP_STYLE: React.CSSProperties = {
  background: 'rgba(30, 27, 75, 0.85)',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  borderRadius: 12,
  fontSize: 12,
  boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.45)',
}

/** 环比变化标记：goodWhenUp 决定涨跌的颜色语义 */
function Trend({ cur, prev, goodWhenUp }: { cur: number; prev: number; goodWhenUp: boolean }) {
  const ch = percentChange(cur, prev)
  if (!ch) return <span className="text-[10px] text-white/50">与上期持平</span>
  const upGood = ch.dir === 'up' ? goodWhenUp : !goodWhenUp
  return (
    <span className={`text-[10px] font-medium ${upGood ? 'text-emerald-300' : 'text-pink-300'}`}>
      较上期 {ch.dir === 'up' ? '↑' : '↓'}
      {ch.pct}%
    </span>
  )
}

export default function StatsPage() {
  const { state, categoryMap } = useApp()
  const [mode, setMode] = useState<'week' | 'month'>('month')
  const [anchor, setAnchor] = useState(() => dayjs().startOf('day'))
  const [breakdown, setBreakdown] = useState<TxType>('expense')

  const range = useMemo(
    () => (mode === 'week' ? weekRange(anchor) : monthRange(anchor)),
    [mode, anchor],
  )
  const prevRange = useMemo(
    () =>
      mode === 'week'
        ? weekRange(anchor.subtract(7, 'day'))
        : monthRange(anchor.subtract(1, 'month')),
    [mode, anchor],
  )

  const txs = useMemo(
    () => state.transactions.filter((t) => inRange(t.date, range)),
    [state.transactions, range],
  )
  const totals = useMemo(() => {
    let expense = 0
    let income = 0
    for (const t of txs) {
      if (t.type === 'expense') expense += t.amountCents
      else income += t.amountCents
    }
    return { expense, income }
  }, [txs])

  const prevTotals = useMemo(() => {
    let expense = 0
    let income = 0
    for (const t of state.transactions) {
      if (!inRange(t.date, prevRange)) continue
      if (t.type === 'expense') expense += t.amountCents
      else income += t.amountCents
    }
    return { expense, income }
  }, [state.transactions, prevRange])

  const catSums = useMemo(() => {
    const map = new Map<string, { cents: number; count: number }>()
    for (const t of txs) {
      if (t.type !== breakdown) continue
      const entry = map.get(t.categoryId) ?? { cents: 0, count: 0 }
      entry.cents += t.amountCents
      entry.count += 1
      map.set(t.categoryId, entry)
    }
    return [...map.entries()]
      .map(([catId, v]) => ({ catId, ...v }))
      .sort((a, b) => b.cents - a.cents)
  }, [txs, breakdown])

  const totalOfSums = catSums.reduce((s, c) => s + c.cents, 0)

  const donutData = useMemo(() => {
    const top = catSums.slice(0, 8)
    const rest = catSums.slice(8)
    const items = top.map((c) => {
      const cat = categoryMap.get(c.catId)
      return {
        name: cat?.name ?? '未知',
        value: c.cents / 100,
        color: cat?.color ?? OTHER_COLOR,
      }
    })
    if (rest.length > 0) {
      items.push({
        name: '其他',
        value: rest.reduce((s, c) => s + c.cents, 0) / 100,
        color: OTHER_COLOR,
      })
    }
    return items
  }, [catSums, categoryMap])

  const trendData = useMemo(() => {
    const perDay = new Map<string, number>()
    for (const t of txs) {
      if (t.type !== breakdown) continue
      perDay.set(t.date, (perDay.get(t.date) ?? 0) + t.amountCents)
    }
    return eachDay(range).map((d) => ({
      label: mode === 'week' ? dayjs(d).format('M/D') : String(dayjs(d).date()),
      value: (perDay.get(d) ?? 0) / 100,
    }))
  }, [txs, range, breakdown, mode])

  const dailyAvg = useMemo(() => {
    const totalDays = eachDay(range).length
    const today = dayjs().startOf('day')
    let elapsed = totalDays
    if (today.isAfter(range[1], 'day')) elapsed = totalDays
    else if (today.isAfter(range[0], 'day')) elapsed = today.diff(range[0], 'day') + 1
    else elapsed = 1
    return Math.round(totals.expense / Math.max(elapsed, 1))
  }, [totals.expense, range])

  const navBtn =
    'flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/80 transition-all duration-200 hover:bg-white/20 active:scale-95 disabled:opacity-30'

  const nextDisabled =
    mode === 'week'
      ? !weekRange(anchor.add(7, 'day'))[0].isBefore(dayjs(), 'day')
      : !monthRange(anchor.add(1, 'month'))[0].isBefore(dayjs(), 'month')

  const balance = totals.income - totals.expense

  return (
    <div>
      {/* 吸顶玻璃导航 */}
      <div
        className="glass-nav sticky top-0 z-40 flex items-center justify-between px-4 py-3"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.75rem)' }}
      >
        <h1 className="text-lg font-semibold text-white drop-shadow-[0_1px_4px_rgba(31,38,135,0.4)]">
          统计
        </h1>
        <div className="glass-subtle flex rounded-full p-0.5 text-xs font-medium">
          {(
            [
              ['week', '周'],
              ['month', '月'],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              onClick={() => setMode(v)}
              className={`rounded-full px-4 py-1.5 transition-all duration-200 ${
                mode === v
                  ? 'border border-white/30 bg-white/20 text-white'
                  : 'border border-transparent text-white/60 hover:text-white/85'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pt-4">
        {txs.length === 0 ? (
          <div className="glass-card flex flex-col items-center p-8 text-center">
            <span className="text-5xl">📊</span>
            <p className="mt-4 text-sm text-white/70">本期暂无数据</p>
          </div>
        ) : (
          <>
            {/* 汇总玻璃卡片 */}
            <section className="glass-card relative overflow-hidden p-4">
              <span aria-hidden className="glass-watermark">
                %
              </span>
              <div className="relative">
              <div className="flex items-center justify-between">
                <button
                  onClick={() =>
                    setAnchor((a) => (mode === 'week' ? a.subtract(7, 'day') : a.subtract(1, 'month')))
                  }
                  className={navBtn}
                  aria-label="上一期"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-5 w-5">
                    <path d="M14.5 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <span className="text-[15px] font-medium text-white">
                  {mode === 'week' ? weekLabel(range) : monthLabel(anchor)}
                </span>
                <button
                  onClick={() =>
                    setAnchor((a) => (mode === 'week' ? a.add(7, 'day') : a.add(1, 'month')))
                  }
                  disabled={nextDisabled}
                  className={navBtn}
                  aria-label="下一期"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-5 w-5">
                    <path d="M9.5 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>

              <div className="mt-4 grid grid-cols-3 text-center">
                <div>
                  <p className="text-xs text-white/60">支出</p>
                  <p className="mt-0.5 text-lg font-semibold tabular-nums text-white">
                    {fenToYuan(totals.expense)}
                  </p>
                  <Trend cur={totals.expense} prev={prevTotals.expense} goodWhenUp={false} />
                </div>
                <div className="border-x border-white/10">
                  <p className="text-xs text-white/60">收入</p>
                  <p className="mt-0.5 text-lg font-semibold tabular-nums text-white">
                    {fenToYuan(totals.income)}
                  </p>
                  <Trend cur={totals.income} prev={prevTotals.income} goodWhenUp={true} />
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
                  <span className="text-[10px] text-white/50">收入-支出</span>
                </div>
              </div>
              </div>
            </section>

            {/* 支出/收入切换 */}
            <div className="mt-4 flex gap-2">
              {(
                [
                  ['expense', '支出分析'],
                  ['income', '收入分析'],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  onClick={() => setBreakdown(v)}
                  className={`flex-1 rounded-xl border py-2.5 text-sm font-medium transition-all duration-200 active:scale-[0.98] ${
                    breakdown === v
                      ? 'border-white/35 bg-white/20 text-white shadow-[0_4px_16px_0_rgba(31,38,135,0.25)]'
                      : 'border-white/10 bg-white/5 text-white/60 hover:text-white/85'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* 分类占比 */}
            {donutData.length > 0 && (
              <section className="glass-card mt-4 p-4">
                <h2 className="text-sm font-semibold text-white">分类占比</h2>
                <div className="mt-2 flex items-center">
                  <div className="relative h-44 w-1/2">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={donutData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius="62%"
                          outerRadius="92%"
                          paddingAngle={2}
                          stroke="rgba(255,255,255,0.12)"
                        >
                          {donutData.map((d) => (
                            <Cell key={d.name} fill={d.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={CHART_TOOLTIP_STYLE}
                          labelStyle={{ color: 'rgba(255,255,255,0.7)' }}
                          itemStyle={{ color: '#ffffff' }}
                          formatter={(value) =>
                            `¥${Number(value ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                          }
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[10px] text-white/60">
                        总{breakdown === 'expense' ? '支出' : '收入'}
                      </span>
                      <span className="text-sm font-semibold tabular-nums text-white">
                        {fenToYuan(totalOfSums)}
                      </span>
                    </div>
                  </div>
                  <ul className="grid w-1/2 gap-1.5">
                    {donutData.map((d) => (
                      <li key={d.name} className="flex items-center gap-1.5 text-xs">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: d.color, boxShadow: `0 0 6px ${d.color}80` }}
                        />
                        <span className="min-w-0 flex-1 truncate text-white/80">{d.name}</span>
                        <span className="tabular-nums text-white/50">
                          {totalOfSums > 0 ? Math.round((d.value * 100) / (totalOfSums / 100)) : 0}%
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            )}

            {/* 趋势 */}
            <section className="glass-card mt-4 p-4">
              <div className="flex items-baseline justify-between">
                <h2 className="text-sm font-semibold text-white">
                  每日{breakdown === 'expense' ? '支出' : '收入'}趋势
                </h2>
                {breakdown === 'expense' && (
                  <span className="text-xs text-white/50">日均 {fenToYuan(dailyAvg, true)}</span>
                )}
              </div>
              <div className="mt-2 h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trendData} margin={{ top: 8, right: 0, bottom: 0, left: -18 }}>
                    <defs>
                      <linearGradient id="neonBar" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#a78bfa" />
                        <stop offset="100%" stopColor="#60a5fa" />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.55)' }}
                      minTickGap={14}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.55)' }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      labelStyle={{ color: 'rgba(255,255,255,0.7)' }}
                      itemStyle={{ color: '#ffffff' }}
                      cursor={{ fill: 'rgba(255,255,255,0.08)' }}
                      formatter={(value) =>
                        `¥${Number(value ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                      }
                    />
                    <Bar dataKey="value" fill="url(#neonBar)" radius={[4, 4, 0, 0]} maxBarSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* 排行榜 */}
            {catSums.length > 0 && (
              <section className="glass-card mb-4 mt-4 p-4">
                <h2 className="text-sm font-semibold text-white">
                  {breakdown === 'expense' ? '支出' : '收入'}排行
                </h2>
                <ul className="mt-3 space-y-3.5">
                  {catSums.map((c, i) => {
                    const cat = categoryMap.get(c.catId)
                    const pct = totalOfSums > 0 ? (c.cents / totalOfSums) * 100 : 0
                    return (
                      <li key={c.catId} className="flex items-center gap-3">
                        <span className="w-4 text-center text-xs font-medium text-white/40">{i + 1}</span>
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base"
                          style={{ backgroundColor: (cat?.color ?? OTHER_COLOR) + '3d' }}
                        >
                          {cat?.icon ?? '📌'}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-[13px] font-medium text-white">
                              {cat?.name ?? '未知'}
                              <span className="ml-1 text-[10px] font-normal text-white/40">
                                {c.count}笔
                              </span>
                            </span>
                            <span className="shrink-0 text-[13px] font-semibold tabular-nums text-white">
                              {fenToYuan(c.cents)}
                            </span>
                          </div>
                          <div className="glass-progress mt-1.5 h-1.5">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${pct}%`,
                                background: `linear-gradient(90deg, ${cat?.color ?? OTHER_COLOR}, #a78bfa)`,
                                boxShadow: `0 0 12px ${(cat?.color ?? OTHER_COLOR) + '80'}`,
                              }}
                            />
                          </div>
                        </div>
                        <span className="w-9 shrink-0 text-right text-xs tabular-nums text-white/50">
                          {pct.toFixed(0)}%
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  )
}
