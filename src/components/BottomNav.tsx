import { NavLink, useLocation } from 'react-router-dom'

const tabs = [
  {
    to: '/',
    label: '明细',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
        <rect x="4" y="3.5" width="16" height="17" rx="2.5" />
        <path d="M8 8.5h8M8 12.5h8M8 16.5h4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    to: '/stats',
    label: '统计',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
        <path d="M4 20V10M10 20V4M16 20v-7M21 20H3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    to: '/budget',
    label: '预算',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="12" r="4.5" />
        <circle cx="12" cy="12" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    to: '/settings',
    label: '设置',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
        <circle cx="12" cy="12" r="3.2" />
        <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M5.9 5.9l1.6 1.6M16.5 16.5l1.6 1.6M18.1 5.9l-1.6 1.6M7.5 16.5l-1.6 1.6" strokeLinecap="round" />
      </svg>
    ),
  },
]

/** 底部玻璃导航：四个页签 + 中央霓虹渐变「记一笔」按钮 */
export default function BottomNav() {
  const { pathname } = useLocation()

  const left = tabs.slice(0, 2)
  const right = tabs.slice(2)

  const renderItem = (t: (typeof tabs)[number]) => (
    <NavLink
      key={t.to}
      to={t.to}
      className={({ isActive }) =>
        `flex flex-col items-center gap-0.5 py-1 text-[11px] transition-colors duration-200 ${
          isActive ? 'text-white' : 'text-white/50 hover:text-white/75'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span className={isActive ? 'drop-shadow-[0_0_8px_rgba(255,255,255,0.45)]' : ''}>{t.icon}</span>
          {t.label}
        </>
      )}
    </NavLink>
  )

  return (
    <nav
      className="glass-blur-xl fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md border-t border-white/10 bg-[#08080f]/60"
      style={{
        boxShadow: '0 -4px 16px 0 rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      <div className="grid grid-cols-5 items-end px-2">
        {left.map(renderItem)}
        <div className="flex justify-center">
          <NavLink
            to="/add"
            aria-label="记一笔"
            className={`-mt-5 flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-gradient-to-br from-[#4f7df9] to-[#8b5cf6] text-white shadow-[0_8px_32px_0_rgba(79,125,249,0.4)] transition-all duration-200 hover:brightness-110 active:scale-95 ${
              pathname === '/add' ? 'brightness-110' : ''
            }`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-7 w-7">
              <path d="M12 5v14M5 12h14" strokeLinecap="round" />
            </svg>
          </NavLink>
        </div>
        {right.map(renderItem)}
      </div>
    </nav>
  )
}
