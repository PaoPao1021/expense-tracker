import { useMemo, useRef, useState } from 'react'
import { useApp } from '../store/AppContext'
import { parseImportedState, genId } from '../store/storage'
import { CATEGORY_COLORS, EXPENSE_EMOJIS, INCOME_EMOJIS } from '../store/presets'
import type { Category, TxType } from '../types'
import { todayStr } from '../utils/date'
import Modal from '../components/Modal'
import { useToast } from '../components/Toast'

export default function SettingsPage() {
  const { state, dispatch } = useApp()
  const { show } = useToast()
  const fileRef = useRef<HTMLInputElement>(null)

  const [catModal, setCatModal] = useState(false)
  const [editingCat, setEditingCat] = useState<Category | null>(null)
  const [catType, setCatType] = useState<TxType>('expense')
  const [catName, setCatName] = useState('')
  const [catIcon, setCatIcon] = useState('🍜')
  const [catColor, setCatColor] = useState(CATEGORY_COLORS[0])

  const [imported, setImported] = useState<{ txCount: number; catCount: number; raw: string } | null>(null)
  const [clearStep, setClearStep] = useState<0 | 1 | 2>(0)

  const txCountByCat = useMemo(() => {
    const map = new Map<string, number>()
    for (const t of state.transactions) map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + 1)
    return map
  }, [state.transactions])

  const sortedByType = (type: TxType) =>
    state.categories.filter((c) => c.type === type).sort((a, b) => a.order - b.order)

  function openAdd(type: TxType) {
    setEditingCat(null)
    setCatType(type)
    setCatName('')
    setCatIcon(type === 'expense' ? EXPENSE_EMOJIS[0] : INCOME_EMOJIS[0])
    setCatColor(CATEGORY_COLORS[Math.floor(Math.random() * CATEGORY_COLORS.length)])
    setCatModal(true)
  }

  function openEdit(c: Category) {
    setEditingCat(c)
    setCatType(c.type)
    setCatName(c.name)
    setCatIcon(c.icon)
    setCatColor(c.color)
    setCatModal(true)
  }

  function saveCategory() {
    const name = catName.trim()
    if (!name) {
      show('请填写分类名称')
      return
    }
    if (editingCat) {
      dispatch({ type: 'UPDATE_CATEGORY', category: { ...editingCat, name, icon: catIcon, color: catColor } })
      show('分类已更新')
    } else {
      const maxOrder = Math.max(-1, ...state.categories.filter((c) => c.type === catType).map((c) => c.order))
      dispatch({
        type: 'ADD_CATEGORY',
        category: {
          id: genId(),
          name,
          icon: catIcon,
          type: catType,
          color: catColor,
          isPreset: false,
          order: maxOrder + 1,
        },
      })
      show('分类已添加')
    }
    setCatModal(false)
  }

  function deleteCategory(c: Category) {
    const used = txCountByCat.get(c.id) ?? 0
    if (used > 0) {
      show(`已有 ${used} 笔记录使用该分类`)
      return
    }
    if (sortedByType(c.type).length <= 1) {
      show('至少保留一个分类')
      return
    }
    dispatch({ type: 'DELETE_CATEGORY', id: c.id })
    setCatModal(false)
    show('分类已删除')
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `轻记账备份_${todayStr()}.json`
    a.click()
    URL.revokeObjectURL(url)
    show('已导出备份文件')
  }

  function handleImportFile(file: File) {
    const reader = new FileReader()
    reader.onload = () => {
      const raw = String(reader.result ?? '')
      const parsed = parseImportedState(raw)
      if (!parsed) {
        show('备份文件格式无效')
        return
      }
      setImported({ txCount: parsed.transactions.length, catCount: parsed.categories.length, raw })
    }
    reader.readAsText(file)
  }

  const emojiList = catType === 'expense' ? EXPENSE_EMOJIS : INCOME_EMOJIS

  const CategoryList = ({ type }: { type: TxType }) => {
    const list = sortedByType(type)
    return (
      <div className="mt-2">
        <div className="flex items-center justify-between px-1">
          <p className="text-xs font-medium text-white/50">{type === 'expense' ? '支出分类' : '收入分类'}</p>
          <button
            onClick={() => openAdd(type)}
            className="text-xs font-medium text-[#93c5fd] transition-colors duration-200 hover:text-white"
          >
            + 添加
          </button>
        </div>
        <ul className="mt-1 divide-y divide-white/5">
          {list.map((c, i) => (
            <li key={c.id} className="flex items-center gap-3 px-1 py-2.5">
              <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => openEdit(c)}>
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base"
                  style={{ backgroundColor: c.color + '3d' }}
                >
                  {c.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-white">
                    {c.name}
                    {!c.isPreset && (
                      <span className="ml-1.5 rounded bg-white/15 px-1 py-0.5 text-[10px] font-normal text-white/80">
                        自定义
                      </span>
                    )}
                  </span>
                  <span className="text-[10px] text-white/40">
                    {(txCountByCat.get(c.id) ?? 0) > 0 ? `${txCountByCat.get(c.id)} 笔记录` : '未使用'}
                  </span>
                </span>
              </button>
              <div className="flex shrink-0 flex-col gap-0.5">
                <button
                  onClick={() => dispatch({ type: 'MOVE_CATEGORY', id: c.id, dir: -1 })}
                  disabled={i === 0}
                  className="flex h-4 w-6 items-center justify-center text-white/40 transition-colors duration-150 hover:text-white disabled:opacity-20"
                  aria-label="上移"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="h-3 w-3">
                    <path d="M6 15l6-6 6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button
                  onClick={() => dispatch({ type: 'MOVE_CATEGORY', id: c.id, dir: 1 })}
                  disabled={i === list.length - 1}
                  className="flex h-4 w-6 items-center justify-center text-white/40 transition-colors duration-150 hover:text-white disabled:opacity-20"
                  aria-label="下移"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="h-3 w-3">
                    <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  const dataRow =
    'flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-left transition-all duration-200 hover:bg-white/10 active:scale-[0.99]'

  return (
    <div>
      {/* 吸顶玻璃导航 */}
      <div
        className="glass-nav sticky top-0 z-40 px-4 py-3"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.75rem)' }}
      >
        <h1 className="text-lg font-semibold text-white drop-shadow-[0_1px_4px_rgba(31,38,135,0.4)]">
          设置
        </h1>
      </div>

      {/* 分类管理 */}
      <section className="glass-card mx-4 mt-4 p-4">
        <h2 className="px-1 text-sm font-semibold text-white">分类管理</h2>
        <CategoryList type="expense" />
        <CategoryList type="income" />
      </section>

      {/* 数据管理 */}
      <section className="glass-card mx-4 mt-4 p-4">
        <h2 className="px-1 text-sm font-semibold text-white">数据管理</h2>
        <p className="mt-1 px-1 text-xs text-white/50">数据仅保存在本设备浏览器中，建议定期导出备份</p>
        <div className="mt-3 space-y-2">
          <button onClick={exportData} className={dataRow}>
            <span className="text-sm font-medium text-white/90">导出备份（JSON）</span>
            <span className="text-white/30">›</span>
          </button>
          <button onClick={() => fileRef.current?.click()} className={dataRow}>
            <span className="text-sm font-medium text-white/90">导入备份</span>
            <span className="text-white/30">›</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleImportFile(f)
              e.target.value = ''
            }}
          />
          <button
            onClick={() => setClearStep(1)}
            className="flex w-full items-center justify-between rounded-xl border border-red-300/20 bg-red-400/10 px-4 py-3 text-left transition-all duration-200 hover:bg-red-400/20 active:scale-[0.99]"
          >
            <span className="text-sm font-medium text-red-200">清空全部数据</span>
            <span className="text-red-200/40">›</span>
          </button>
        </div>
      </section>

      {/* 关于 */}
      <section className="glass-card mx-4 mb-2 mt-4 p-4">
        <h2 className="px-1 text-sm font-semibold text-white">关于</h2>
        <div className="mt-2 space-y-1.5 px-1 text-xs text-white/50">
          <p>轻记账 · 简单纯粹的记账本 v1.0</p>
          <p>
            当前共 {state.transactions.length} 笔记录 · {state.categories.length} 个分类
          </p>
        </div>
      </section>

      {/* 分类编辑弹层 */}
      <Modal open={catModal} title={editingCat ? '编辑分类' : '添加分类'} onClose={() => setCatModal(false)}>
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-medium text-white/50">类型</p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['expense', '支出'],
                  ['income', '收入'],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  disabled={!!editingCat}
                  onClick={() => {
                    setCatType(v)
                    setCatIcon(v === 'expense' ? EXPENSE_EMOJIS[0] : INCOME_EMOJIS[0])
                  }}
                  className={`border py-2 text-sm transition-all duration-200 ${
                    catType === v ? 'glass-chip-active' : 'glass-chip'
                  } ${editingCat ? 'opacity-60' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-white/50">名称</p>
            <input
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              maxLength={6}
              placeholder="最多 6 个字"
              className="glass-input w-full px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-white/50">图标</p>
            <div className="grid grid-cols-10 gap-1.5">
              {emojiList.map((e) => (
                <button
                  key={e}
                  onClick={() => setCatIcon(e)}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border text-lg transition-all duration-200 ${
                    catIcon === e
                      ? 'border-white/40 bg-white/25'
                      : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-white/50">颜色</p>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => setCatColor(color)}
                  className={`h-7 w-7 rounded-full transition-all duration-200 ${
                    catColor === color ? 'ring-2 ring-white/80 ring-offset-2 ring-offset-transparent' : ''
                  }`}
                  style={{ backgroundColor: color }}
                  aria-label={`颜色 ${color}`}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button onClick={() => setCatModal(false)} className="glass-btn py-2.5 text-sm">
              取消
            </button>
            <button onClick={saveCategory} className="glass-cta py-2.5 text-sm">
              保存
            </button>
          </div>

          {editingCat && (
            <button
              onClick={() => deleteCategory(editingCat)}
              disabled={(txCountByCat.get(editingCat.id) ?? 0) > 0 || sortedByType(editingCat.type).length <= 1}
              className="glass-danger w-full py-2.5 text-sm disabled:opacity-40"
            >
              删除该分类
              {(txCountByCat.get(editingCat.id) ?? 0) > 0 && '（已有记录使用，不可删除）'}
            </button>
          )}
        </div>
      </Modal>

      {/* 导入确认 */}
      <Modal open={!!imported} title="确认导入" onClose={() => setImported(null)}>
        <p className="text-sm text-white/80">
          备份中包含 <b className="text-white">{imported?.txCount ?? 0}</b> 笔记录、
          <b className="text-white">{imported?.catCount ?? 0}</b> 个分类。
        </p>
        <p className="mt-2 text-sm text-red-300">导入将覆盖当前设备上的全部数据，确定继续吗？</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button onClick={() => setImported(null)} className="glass-btn py-2.5 text-sm">
            取消
          </button>
          <button
            onClick={() => {
              if (!imported) return
              const parsed = parseImportedState(imported.raw)
              if (parsed) {
                dispatch({ type: 'IMPORT_STATE', state: parsed })
                show('导入成功')
              } else {
                show('备份文件格式无效')
              }
              setImported(null)
            }}
            className="glass-cta py-2.5 text-sm"
          >
            确认导入
          </button>
        </div>
      </Modal>

      {/* 清空确认（两步） */}
      <Modal open={clearStep > 0} title="清空全部数据" onClose={() => setClearStep(0)}>
        {clearStep === 1 && (
          <>
            <p className="text-sm text-white/80">
              将删除当前设备的 <b className="text-white">{state.transactions.length}</b> 笔记录与全部设置。
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button onClick={() => setClearStep(0)} className="glass-btn py-2.5 text-sm">
                取消
              </button>
              <button onClick={() => setClearStep(2)} className="glass-danger py-2.5 text-sm">
                下一步
              </button>
            </div>
          </>
        )}
        {clearStep === 2 && (
          <>
            <p className="text-sm text-red-300">真的要清空吗？此操作无法恢复，建议先导出备份。</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button onClick={() => setClearStep(0)} className="glass-btn py-2.5 text-sm">
                取消
              </button>
              <button
                onClick={() => {
                  dispatch({ type: 'RESET_STATE' })
                  setClearStep(0)
                  show('数据已清空')
                }}
                className="glass-danger py-2.5 text-sm"
              >
                确认清空
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  )
}
