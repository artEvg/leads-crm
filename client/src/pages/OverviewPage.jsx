import { NavLink } from 'react-router-dom'

const PRIORITY_META = {
  hot: { label: 'Горячие', color: 'bg-red-500' },
  warm: { label: 'Тёплые', color: 'bg-amber-500' },
  cold: { label: 'Холодные', color: 'bg-slate-400' },
}

function normalizeLeads(leads) {
  if (Array.isArray(leads)) return leads
  if (Array.isArray(leads?.leads)) return leads.leads
  if (Array.isArray(leads?.items)) return leads.items
  if (Array.isArray(leads?.data)) return leads.data
  return []
}

function OverviewPage({ project, leads, leadsTotal }) {
  const safeLeads = normalizeLeads(leads)

  const total = leadsTotal || safeLeads.length
  const hot = safeLeads.filter(lead => lead.scoreDetails?.priority === 'hot').length
  const warm = safeLeads.filter(lead => lead.scoreDetails?.priority === 'warm').length
  const cold = safeLeads.filter(lead => (lead.scoreDetails?.priority || 'cold') === 'cold').length
  const written = safeLeads.filter(lead => lead.leadStatuses?.includes('written')).length
  const replied = safeLeads.filter(lead => lead.leadStatuses?.includes('replied')).length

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

  return (
    <>
      <div className="mb-6">
        <p className="text-sm text-[var(--muted)]">
          {project.industry} · {project.city || 'Город не указан'}
        </p>
        <h1 className="mt-1 text-2xl font-bold">{project.name}</h1>
      </div>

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
            to="/import"
            className="mt-5 inline-block rounded-lg border border-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent)] transition hover:bg-[var(--accent-soft)]">
            Перейти к импорту CSV
          </NavLink>
        </section>
      )}
    </>
  )
}

export default OverviewPage
