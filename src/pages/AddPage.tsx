import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useApp } from '../store/AppContext'
import { genId } from '../store/storage'
import type { TxType } from '../types'
import { dayjs, todayStr, yesterdayStr } from '../utils/date'
import { fenToInput, fenToYuan, yuanToFen } from '../utils/money'
import Modal from '../components/Modal'
import { useToast } from '../components/Toast'

const KEYS = ['1', '2', '3', 'back', '4', '5', '6', '.', '7', '8', '9', 'save', '0'] as const

export default function AddPage() {
  const navigate = useNavigate()
  const { show } = useToast()
  const { state, dispatch, categoryMap } = useApp()
  const [searchParams] = useSearchParams()
  const editId = searchParams.get('edit')
  const editTx = useMemo(
    () => state.transactions.find((t) => t.id === editId) ?? null,
    [editId, state.transactions],
  )

  const [type, setType] = useState<TxType>(editTx?.type ?? 'expense')
  const [categoryId, setCategoryId] = useState<string>(() => {
    if (editTx) return editTx.categoryId
    const last = state.lastCategoryId['expense']
    return last && categoryMap.get(last)?.type === 'expense' ? last : ''
  })
  const [amountInput, setAmountInput] = useState(editTx ? fenToInput(editTx.amountCents) : '')
  const [note, setNote] = useState(editTx?.note ?? '')
  const [date, setDate] = useState(editTx?.date ?? todayStr())
  const [saved, setSaved] = useState<{ amount: string; category: string } | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const categories = useMemo(
    () => state.categories.filter((c) => c.type === type).sort((a, b) => a.order - b.order),
    [state.categories, type],
  )

  useEffect(() => {
    if (editTx) return
    const last = state.lastCategoryId[type]
    if (last && categoryMap.get(last)?.type === type) {
      setCategoryId(last)
    } else if (!categoryMap.get(categoryId)?.type || categoryMap.get(categoryId)?.type !== type) {
      setCategoryId(categories[0]?.id ?? '')
    }
    // 切换收支类型时联动选择分类
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type])

  function pressKey(key: string) {
    if (key === 'back') {
      setAmountInput((s) => s.slice(0, -1))
      return
    }
    setAmountInput((s) => {
      if (key === '.') return s.includes('.') ? s : s === '' ? '0.' : s + '.'
      let base = s
      if (s === '0') base = ''
      const [int, dec] = base.split('.')
      if (dec !== undefined) {
        if (dec.length >= 2) return s
      } else if (int.length >= 8) return s
      return base + key
    })
  }

  function handleSave() {
    const cents = yuanToFen(amountInput)
    if (cents === null) {
      show('请输入正确的金额')
      return
    }
    if (!categoryId) {
      show('请选择分类')
      return
    }
    const now = Date.now()
    if (editTx) {
      dispatch({
        type: 'UPDATE_TX',
        tx: { ...editTx, type, amountCents: cents, categoryId, note: note.trim(), date, updatedAt: now },
      })
      show('已更新')
      navigate(-1)
      return
    }
    dispatch({
      type: 'ADD_TX',
      tx: {
        id: genId(),
        type,
        amountCents: cents,
        categoryId,
        note: note.trim(),
        date,
        createdAt: now,
        updatedAt: now,
      },
    })
    const cat = categoryMap.get(categoryId)
    setSaved({ amount: fenToYuan(cents, true), category: `${cat?.icon ?? ''} ${cat?.name ?? ''}` })
  }

  function handleAgain() {
    setAmountInput('')
    setNote('')
    setSaved(null)
  }

  const headerBtn =
    'flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/85 transition-all duration-200 hover:bg-white/20 active:scale-95'

  return (
    <div className="flex min-h-screen flex-col">
      {/* 顶部栏 */}
      <header
        className="flex items-center justify-between px-3 py-2"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.5rem)' }}
      >
        <button className={headerBtn} onClick={() => navigate(-1)} aria-label="返回">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
            <path d="M15 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="text-base font-semibold text-white drop-shadow-[0_1px_4px_rgba(31,38,135,0.4)]">
          {editTx ? '编辑记账' : '记一笔'}
        </h1>
        <span className="h-9 w-9" />
      </header>

      {/* 收支切换 */}
      <div className="glass-subtle mx-4 mt-1 grid grid-cols-2 p-1">
        {(['expense', 'income'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setType(t)}
            className={`rounded-lg border py-2 text-sm font-medium transition-all duration-200 active:scale-[0.98] ${
              type === t
                ? 'border-white/30 bg-white/20 text-white shadow-[0_4px_16px_0_rgba(31,38,135,0.2)]'
                : 'border-transparent text-white/50 hover:text-white/75'
            }`}
          >
            {t === 'expense' ? '支出' : '收入'}
          </button>
        ))}
      </div>

      {/* 分类网格 */}
      <div className="grid grid-cols-4 gap-y-4 px-4 py-5">
        {categories.map((c) => {
          const selected = c.id === categoryId
          return (
            <button
              key={c.id}
              onClick={() => setCategoryId(c.id)}
              className="flex flex-col items-center gap-1.5 transition-transform duration-150 active:scale-95"
            >
              <span
                className={`flex h-12 w-12 items-center justify-center rounded-full text-xl transition-all duration-200 ${
                  selected ? 'bg-white/25 ring-2 ring-white/60' : 'bg-white/10'
                }`}
                style={
                  selected
                    ? { backgroundColor: c.color + '59', boxShadow: `0 0 16px 0 ${c.color}59` }
                    : undefined
                }
              >
                {c.icon}
              </span>
              <span
                className={`text-xs transition-colors duration-200 ${
                  selected ? 'font-semibold text-white' : 'text-white/60'
                }`}
              >
                {c.name}
              </span>
            </button>
          )
        })}
      </div>

      {/* 备注 */}
      <div className="px-4">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="点击填写备注（可选）"
          maxLength={30}
          className="glass-input w-full px-4 py-2.5 text-sm"
        />
      </div>

      {/* 日期 */}
      <div className="flex items-center gap-2 px-4 py-3 text-xs">
        {(
          [
            ['今天', todayStr()],
            ['昨天', yesterdayStr()],
          ] as const
        ).map(([label, d]) => (
          <button
            key={label}
            onClick={() => setDate(d)}
            className={`border px-3 py-1.5 ${date === d ? 'glass-chip-active' : 'glass-chip'}`}
          >
            {label}
          </button>
        ))}
        <label
          className={`flex cursor-pointer items-center gap-1 border px-3 py-1.5 ${
            date !== todayStr() && date !== yesterdayStr() ? 'glass-chip-active' : 'glass-chip'
          }`}
        >
          {date !== todayStr() && date !== yesterdayStr() ? dayjs(date).format('M月D日') : '自选'}
          <input
            type="date"
            value={date}
            max="2100-12-31"
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="sr-only"
            aria-label="选择日期"
          />
        </label>
      </div>

      <div className="flex-1" />

      {/* 金额显示 */}
      <div className="flex items-baseline justify-end gap-1 px-5 pb-3">
        <span className="text-xl font-medium text-white/60">¥</span>
        <span className="text-4xl font-semibold tabular-nums text-white drop-shadow-[0_2px_8px_rgba(31,38,135,0.35)]">
          {amountInput || '0.00'}
        </span>
      </div>

      {/* 数字键盘 */}
      <div
        className="grid grid-cols-4 gap-1.5 border-t border-white/10 bg-white/[0.04] p-2"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 0.5rem)' }}
      >
        {KEYS.map((k) => {
          if (k === 'save') {
            return (
              <button key={k} onClick={handleSave} className="glass-key-cta row-span-2 text-base">
                {editTx ? '更新' : '保存'}
              </button>
            )
          }
          if (k === 'back') {
            return (
              <button key={k} onClick={() => pressKey(k)} aria-label="退格" className="glass-key">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="mx-auto h-6 w-6">
                  <path d="M9 5h9a2 2 0 012 2v10a2 2 0 01-2 2H9l-6-7 6-7z" strokeLinejoin="round" />
                  <path d="M12 10l4 4M16 10l-4 4" strokeLinecap="round" />
                </svg>
              </button>
            )
          }
          return (
            <button
              key={k}
              onClick={() => pressKey(k)}
              className={`glass-key py-3 text-xl font-medium ${k === '0' ? 'col-span-3' : ''}`}
            >
              {k}
            </button>
          )
        })}
      </div>

      {/* 保存成功浮层 */}
      {saved && (
        <div className="glass-blur-xl fixed inset-0 z-50 mx-auto flex max-w-md flex-col items-center justify-center bg-[#1e1b4b]/55 px-8">
          <div className="glass-strong flex h-16 w-16 items-center justify-center rounded-full text-3xl text-emerald-300">
            ✓
          </div>
          <p className="mt-4 text-lg font-semibold text-white">已记一笔</p>
          <p className="mt-1 text-sm text-white/70">
            {saved.category} · <span className="font-medium text-white">{saved.amount}</span>
          </p>
          <div className="mt-8 grid w-full grid-cols-2 gap-3">
            <button onClick={handleAgain} className="glass-btn rounded-xl py-3 text-sm">
              再记一笔
            </button>
            <button onClick={() => navigate(-1)} className="glass-cta rounded-xl py-3 text-sm">
              完成
            </button>
          </div>
        </div>
      )}

      {/* 编辑态删除确认 */}
      {editTx && (
        <>
          <button
            onClick={() => setConfirmDelete(true)}
            className="glass-danger mx-4 mb-4 py-2.5 text-sm"
          >
            删除这条记录
          </button>
          <Modal open={confirmDelete} title="删除记录" onClose={() => setConfirmDelete(false)}>
            <p className="text-sm text-white/80">删除后无法恢复，确定删除这条记录吗？</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button onClick={() => setConfirmDelete(false)} className="glass-btn py-2.5 text-sm">
                取消
              </button>
              <button
                onClick={() => {
                  dispatch({ type: 'DELETE_TX', id: editTx.id })
                  setConfirmDelete(false)
                  show('已删除')
                  navigate(-1)
                }}
                className="glass-danger py-2.5 text-sm"
              >
                删除
              </button>
            </div>
          </Modal>
        </>
      )}
    </div>
  )
}
