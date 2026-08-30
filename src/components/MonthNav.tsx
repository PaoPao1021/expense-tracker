interface MonthNavProps {
  label: string
  onPrev: () => void
  onNext: () => void
  /** 未来没有数据可看时禁用下一步 */
  nextDisabled?: boolean
}

export default function MonthNav({ label, onPrev, onNext, nextDisabled }: MonthNavProps) {
  const btn =
    'flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/80 transition-all duration-200 hover:bg-white/20 active:scale-95 disabled:opacity-30'
  return (
    <div className="flex items-center justify-between">
      <button className={btn} onClick={onPrev} aria-label="上一期">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-5 w-5">
          <path d="M14.5 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <span className="text-[15px] font-medium text-white">{label}</span>
      <button className={btn} onClick={onNext} disabled={nextDisabled} aria-label="下一期">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-5 w-5">
          <path d="M9.5 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  )
}
