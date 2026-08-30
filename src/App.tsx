import { useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppProvider } from './store/AppContext'
import { ToastProvider } from './components/Toast'
import BottomNav from './components/BottomNav'
import RecordsPage from './pages/RecordsPage'
import StatsPage from './pages/StatsPage'
import AddPage from './pages/AddPage'
import BudgetPage from './pages/BudgetPage'
import SettingsPage from './pages/SettingsPage'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

const AURORA_BLOBS = [
  { size: 'h-96 w-96', style: { top: '-8%', right: '-12%', background: 'rgba(124, 58, 237, 0.2)', animationDelay: '0s' } },
  { size: 'h-80 w-80', style: { bottom: '-10%', left: '-14%', background: 'rgba(37, 99, 235, 0.14)', animationDelay: '-14s' } },
  { size: 'h-64 w-64', style: { top: '42%', right: '-16%', background: 'rgba(219, 39, 119, 0.08)', animationDelay: '-28s' } },
]

function Shell() {
  const { pathname } = useLocation()
  const hideNav = pathname === '/add'
  return (
    <div className="glass-bg relative min-h-screen overflow-x-hidden">
      {/* 极光光斑：缓慢漂移的彩色辉光 */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {AURORA_BLOBS.map((p, i) => (
          <span key={i} className={`aurora ${p.size}`} style={p.style} />
        ))}
      </div>

      <div className="relative mx-auto min-h-screen max-w-md">
        <ScrollToTop />
        <main className={hideNav ? '' : 'pb-28'}>
          <Routes>
            <Route path="/" element={<RecordsPage />} />
            <Route path="/stats" element={<StatsPage />} />
            <Route path="/add" element={<AddPage />} />
            <Route path="/budget" element={<BudgetPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        {!hideNav && <BottomNav />}
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <ToastProvider>
        <HashRouter>
          <Shell />
        </HashRouter>
      </ToastProvider>
    </AppProvider>
  )
}
