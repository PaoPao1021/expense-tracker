import type { ReactNode } from 'react'

interface ModalProps {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}

/** 底部弹出玻璃面板（移动端风格弹层） */
export default function Modal({ open, title, onClose, children }: ModalProps) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col justify-end">
      <div className="absolute inset-0 bg-[#05050a]/70" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="glass-strong glass-blur-xl relative max-h-[85vh] overflow-y-auto rounded-t-3xl border-x border-t border-white/10 bg-transparent px-5 pt-4"
        style={{
          paddingBottom: 'calc(env(safe-area-inset-bottom) + 1.5rem)',
          boxShadow: '0 -12px 48px 0 rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255,255,255,0.08)',
        }}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold text-white">{title}</h3>
          <button
            onClick={onClose}
            aria-label="关闭"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/70 transition-colors duration-200 hover:bg-white/20 active:scale-95"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
