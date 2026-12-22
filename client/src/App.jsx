import { useEffect, useState } from 'react'
import { NavLink, Route, Routes } from 'react-router-dom'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { authApi, notificationApi } from './api/client.js'
import { loadAllLeads } from './api/loadAllLeads.js'
import AuthScreen from './components/AuthScreen.jsx'
import ProjectPicker from './components/ProjectPicker.jsx'
import LeadsPage from './pages/LeadsPage.jsx'
import ImportPage from './pages/ImportPage.jsx'
import TemplatesPage from './pages/TemplatesPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'

const navigation = [
  { label: 'Обзор', path: '/' },
  { label: 'Лиды', path: '/leads' },
  { label: 'Импорт CSV', path: '/import' },
  { label: 'Шаблоны', path: '/templates' },
  { label: 'Настройки', path: '/settings' },
]

const PRIORITY_META = {
  hot: { label: 'Горячие', color: 'bg-red-500' },
  warm: { label: 'Тёплые', color: 'bg-amber-500' },
  cold: { label: 'Холодные', color: 'bg-slate-400' },
}

function formatProjectMonth(value) {
  if (!value) return ''

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ''

  const formatted = new Intl.DateTimeFormat('ru-RU', {
    month: 'long',
    year: 'numeric',
  }).format(date)

  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
}

function getProjectDisplayName(project) {
  return [project.industry, formatProjectMonth(project.createdAt)].filter(Boolean).join(' · ')
}

function SunIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  )
}

function BellIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  )
}

function getInitialTheme() {
  const savedTheme = localStorage.getItem('leads-crm-theme')

  if (savedTheme === 'light' || savedTheme === 'dark') {
    return savedTheme
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function getInitialProject() {
  try {
    const savedProject = localStorage.getItem('leads-crm-active-project')
    return savedProject ? JSON.parse(savedProject) : null
  } catch {
    return null
  }
}

function PageTitle({ eyebrow, title, description }) {
  return (
    <div className="mb-6">
      <p className="text-sm text-[var(--muted)]">{eyebrow}</p>
      <h1 className="mt-1 text-2xl font-bold">{title}</h1>
      {description && <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">{description}</p>}
    </div>
  )
}

function FullScreenLoader() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-[var(--bg)]">
      <span className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--border)] border-t-[var(--accent)]" />
      <p className="text-sm font-medium text-[var(--muted)]">Загружаем лиды...</p>
    </div>
  )
}

function OverviewPage({ project, leads, leadsTotal, isLoading }) {
  const safeLeads = Array.isArray(leads) ? leads : []

  const total = leadsTotal || safeLeads.length
  const hot = safeLeads.filter(lead => lead.scoreDetails?.priority === 'hot').length
  const warm = safeLeads.filter(lead => lead.scoreDetails?.priority === 'warm').length
  const cold = safeLeads.filter(lead => (lead.scoreDetails?.priority || 'cold') === 'cold').length
  const written = safeLeads.filter(lead => lead.status && lead.status !== 'new').length
  const replied = safeLeads.filter(lead => ['replied', 'interested', 'meeting'].includes(lead.status)).length

  const replyRate = written > 0 ? Math.round((replied / written) * 100) : 0
  const hotRate = total > 0 ? Math.round((hot / total) * 100) : 0

  const metrics = [
    { label: 'Всего лидов', value: total, hint: 'в проекте' },
    { label: 'Горячие', value: hot, hint: `${hotRate}% от всех` },
    { label: 'Написал', value: written, hint: 'отправлено сообщений' },
    { label: 'Ответили', value: replied, hint: `${replyRate}% от написавших` },
  ]

  const funnel = [
    { label: 'Все лиды', value: total },
    { label: 'Горячие', value: hot },
    { label: 'Написали', value: written },
    { label: 'Ответили', value: replied },
  ]
  const maxFunnel = Math.max(total, 1)

  const priorities = [
    { key: 'hot', ...PRIORITY_META.hot, value: hot },
    { key: 'warm', ...PRIORITY_META.warm, value: warm },
    { key: 'cold', ...PRIORITY_META.cold, value: cold },
  ]

  const cityStats = Object.entries(
    safeLeads.reduce((acc, lead) => {
      const city = lead.city?.trim() || 'Город не указан'
      acc[city] = (acc[city] || 0) + 1
      return acc
    }, {}),
  ).sort((a, b) => b[1] - a[1])

  if (isLoading) {
    return <FullScreenLoader />
  }

  return (
    <>
      <PageTitle
        eyebrow={project.city || 'Город не указан'}
        title={getProjectDisplayName(project)}
        description={project.name ? `Проект: ${project.name}` : ''}
      />

      <section aria-label="Показатели лидов" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(metric => (
          <article key={metric.label} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-sm text-[var(--muted)]">{metric.label}</p>
            <p className="mt-2 text-3xl font-bold">{metric.value}</p>
            <p className="mt-1 text-xs text-[var(--muted)]">{metric.hint}</p>
          </article>
        ))}
      </section>

      {total > 0 && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <h2 className="text-sm font-semibold">Воронка</h2>
            <ul className="mt-4 space-y-3">
              {funnel.map(step => (
                <li key={step.label}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[var(--muted)]">{step.label}</span>
                    <span className="font-semibold">{step.value}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent)]"
                      style={{ width: `${Math.round((step.value / maxFunnel) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
            style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <h2 className="text-sm font-semibold">Приоритеты</h2>

            <ul style={{ display: 'flex', flexDirection: 'column', flex: 1, marginTop: 16 }}>
              {priorities.map(item => (
                <li
                  key={item.key}
                  className="border-b border-[var(--border)] last:border-b-0"
                  style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                      {item.label}
                    </span>
                    <span className="font-semibold">{item.value}</span>
                  </div>

                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{ width: `${Math.round((item.value / Math.max(total, 1)) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-2">
            <h2 className="text-sm font-semibold">Лиды по городам</h2>
            <ul className="mt-4 space-y-3">
              {cityStats.map(([city, count]) => (
                <li key={city}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="truncate text-[var(--muted)]">{city}</span>
                    <span className="font-semibold">{count}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent)]"
                      style={{ width: `${Math.round((count / total) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      <section className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-sm font-semibold">Быстрые действия</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          <NavLink
            to="/import"
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90">
            Импортировать CSV
          </NavLink>
          <NavLink
            to="/leads"
            className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--muted)] transition hover:bg-[var(--surface-2)]">
            Открыть лиды
          </NavLink>
        </div>
      </section>

      {total === 0 && (
        <section className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center sm:p-10">
          <h2 className="text-lg font-semibold">Пока нет лидов</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">
            Импортируйте CSV-файл из 2GIS, чтобы начать оценивать организации.
          </p>
          <NavLink
            className="mt-5 inline-block rounded-lg border border-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
            to="/import">
            Перейти к импорту CSV
          </NavLink>
        </section>
      )}
    </>
  )
}

function LoadingScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] p-4">
      <p className="text-sm text-[var(--muted)]">Проверяем сессию...</p>
    </main>
  )
}

function App() {
  const [theme, setTheme] = useState(getInitialTheme)
  const [user, setUser] = useState(null)
  const [activeProject, setActiveProject] = useState(getInitialProject)
  const [isSessionLoading, setIsSessionLoading] = useState(true)
  const [leads, setLeads] = useState([])
  const [leadsTotal, setLeadsTotal] = useState(0)
  const [isLeadsLoading, setIsLeadsLoading] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [isClearingNotifications, setIsClearingNotifications] = useState(false)

  useEffect(() => {
    document.documentElement.classList.remove('theme-light', 'theme-dark')
    document.documentElement.classList.add(`theme-${theme}`)
    localStorage.setItem('leads-crm-theme', theme)
  }, [theme])

  useEffect(() => {
    let isActive = true

    authApi
      .getCurrentUser()
      .then(data => {
        if (isActive) {
          setUser(data.user)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isActive) {
          setIsSessionLoading(false)
        }
      })

    return () => {
      isActive = false
    }
  }, [])

  useEffect(() => {
    if (!user) return

    let isActive = true

    notificationApi
      .list()
      .then(data => {
        if (!isActive) return
        setNotifications(data.notifications || [])
        setUnreadCount(data.unreadCount || 0)
      })
      .catch(() => {})

    return () => {
      isActive = false
    }
  }, [user, activeProject?._id])

  useEffect(() => {
    let isActive = true

    if (!activeProject) {
      setLeads([])
      setLeadsTotal(0)
      setIsLeadsLoading(false)

      return () => {
        isActive = false
      }
    }

    setIsLeadsLoading(true)

    loadAllLeads(activeProject._id)
      .then(result => {
        if (isActive) {
          setLeads(result.leads)
          setLeadsTotal(result.total)
        }
      })
      .catch(() => {
        if (isActive) {
          setLeads([])
          setLeadsTotal(0)
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLeadsLoading(false)
        }
      })

    return () => {
      isActive = false
    }
  }, [activeProject])

  function selectProject(project) {
    setActiveProject(project)
    localStorage.setItem('leads-crm-active-project', JSON.stringify(project))
    setLeads([])
    setLeadsTotal(0)
    setIsLeadsLoading(true)
  }

  function toggleNotifications() {
    const nextOpen = !isNotificationsOpen
    setIsNotificationsOpen(nextOpen)

    if (nextOpen && unreadCount > 0) {
      notificationApi
        .markAllRead()
        .then(() => setUnreadCount(0))
        .catch(() => {})
    }
  }

  async function handleClearNotifications() {
    if (notifications.length === 0) return

    if (!window.confirm('Очистить все уведомления?')) return

    setIsClearingNotifications(true)

    try {
      await notificationApi.clearAll()

      setNotifications([])
      setUnreadCount(0)

      toast.success('Уведомления очищены')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось очистить уведомления')
    } finally {
      setIsClearingNotifications(false)
    }
  }

  function toggleTheme() {
    const nextTheme = theme === 'light' ? 'dark' : 'light'

    setTheme(nextTheme)
    toast.info(nextTheme === 'dark' ? 'Включена тёмная тема' : 'Включена светлая тема')
  }

  async function handleLogout() {
    try {
      await authApi.logout()
      setUser(null)
      setActiveProject(null)
      localStorage.removeItem('leads-crm-active-project')
      toast.success('Вы вышли из аккаунта')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось выйти из аккаунта')
    }
  }

  if (isSessionLoading) {
    return <LoadingScreen />
  }

  if (!user) {
    return (
      <>
        <AuthScreen onAuthenticated={setUser} />
        <ToastContainer position="bottom-right" autoClose={3500} theme={theme} />
      </>
    )
  }

  if (!activeProject) {
    return (
      <>
        <ProjectPicker onProjectSelected={selectProject} />
        <ToastContainer position="bottom-right" autoClose={3500} theme={theme} />
      </>
    )
  }

  const themeLabel = theme === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему'

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="flex min-h-16 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 sm:px-6">
        <NavLink className="text-lg font-bold tracking-tight" to="/">
          Leads CRM
        </NavLink>

        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-[var(--muted)] lg:inline">{getProjectDisplayName(activeProject)}</span>
          <button
            className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-medium"
            type="button"
            onClick={() => setActiveProject(null)}>
            Проекты
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={toggleNotifications}
              className="relative rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-2 text-[var(--text)] transition hover:opacity-80"
              aria-label="Уведомления">
              <BellIcon />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {isNotificationsOpen && (
              <div className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xl">
                <div className="flex items-center justify-between border-b border-[var(--border)] px-3 py-2">
                  <p className="text-sm font-semibold">Уведомления</p>

                  <button
                    type="button"
                    onClick={handleClearNotifications}
                    disabled={isClearingNotifications || notifications.length === 0}
                    title="Очистить все уведомления"
                    aria-label="Очистить все уведомления"
                    className="rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)] disabled:cursor-not-allowed disabled:opacity-40">
                    <svg
                      aria-hidden="true"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      viewBox="0 0 24 24">
                      <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                {notifications.length === 0 ? (
                  <p className="p-3 text-sm text-[var(--muted)]">Уведомлений пока нет</p>
                ) : (
                  <ul className="max-h-96 space-y-1 overflow-y-auto p-2">
                    {notifications.map(notification => (
                      <li key={notification._id} className="rounded-lg p-3 text-sm hover:bg-[var(--surface-2)]">
                        <p className="font-medium">{notification.title}</p>
                        <p className="mt-1 text-xs text-[var(--muted)]">{notification.message}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          <button
            aria-label={themeLabel}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-2 text-[var(--text)] transition hover:opacity-80"
            title={themeLabel}
            type="button"
            onClick={toggleTheme}>
            {theme === 'light' ? <MoonIcon /> : <SunIcon />}
          </button>
          <button
            className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-medium"
            type="button"
            onClick={handleLogout}>
            Выйти
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        <aside className="hidden w-56 shrink-0 border-r border-[var(--border)] p-4 md:block">
          <nav aria-label="Основная навигация">
            <ul className="space-y-1">
              {navigation.map(item => (
                <li key={item.path}>
                  <NavLink
                    className={({ isActive }) =>
                      `block rounded-lg px-3 py-2 text-sm font-medium ${
                        isActive
                          ? 'bg-[var(--accent-soft)] text-[var(--text)]'
                          : 'text-[var(--muted)] hover:bg-[var(--surface-2)]'
                      }`
                    }
                    end={item.path === '/'}
                    to={item.path}>
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <Routes>
            <Route
              path="/"
              element={
                <OverviewPage
                  project={activeProject}
                  leads={leads}
                  leadsTotal={leadsTotal}
                  isLoading={isLeadsLoading}
                />
              }
            />
            <Route path="/leads" element={<LeadsPage project={activeProject} userName={user.name} />} />
            <Route path="/import" element={<ImportPage project={activeProject} />} />
            <Route path="/templates" element={<TemplatesPage project={activeProject} />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route
              path="*"
              element={
                <OverviewPage
                  project={activeProject}
                  leads={leads}
                  leadsTotal={leadsTotal}
                  isLoading={isLeadsLoading}
                />
              }
            />
          </Routes>
        </main>
      </div>

      <ToastContainer position="bottom-right" autoClose={3500} theme={theme} />
    </div>
  )
}

export default App
