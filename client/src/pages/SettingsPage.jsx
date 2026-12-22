import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { industryApi, projectApi } from '../api/client.js'

function formatMonth(value) {
  if (!value) return 'Дата не указана'

  const formatted = new Intl.DateTimeFormat('ru-RU', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(value))

  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
}

function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('ru-RU')
}

function getProjectTitle(project) {
  return project.industry || project.name || 'Без категории'
}

function getActiveProjectId() {
  try {
    const saved = localStorage.getItem('leads-crm-active-project')
    return saved ? JSON.parse(saved)?._id : null
  } catch {
    return null
  }
}

function SettingsPage() {
  const [projects, setProjects] = useState([])
  const [industries, setIndustries] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [busyProjectId, setBusyProjectId] = useState(null)
  const [busyIndustryId, setBusyIndustryId] = useState(null)
  const [industryName, setIndustryName] = useState('')
  const [isIndustryCreating, setIsIndustryCreating] = useState(false)
  const [isSeeding, setIsSeeding] = useState(false)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('newest')

  const activeProjectId = getActiveProjectId()

  useEffect(() => {
    let isActive = true

    projectApi
      .list()
      .then(data => {
        if (isActive) {
          setProjects(data.projects || [])
        }
      })
      .catch(error => {
        if (isActive) {
          toast.error(error instanceof Error ? error.message : 'Не удалось загрузить проекты')
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false)
        }
      })

    return () => {
      isActive = false
    }
  }, [])

  useEffect(() => {
    let isActive = true

    industryApi
      .list()
      .then(data => {
        if (isActive) {
          setIndustries(data.industries || [])
        }
      })
      .catch(error => {
        if (isActive) {
          toast.error(error instanceof Error ? error.message : 'Не удалось загрузить категории')
        }
      })

    return () => {
      isActive = false
    }
  }, [])

  async function handleCreateIndustry(event) {
    event.preventDefault()

    const name = industryName.trim()

    if (!name) return

    setIsIndustryCreating(true)

    try {
      const data = await industryApi.create(name)

      setIndustries(current => [...current, data.industry].sort((a, b) => a.name.localeCompare(b.name, 'ru')))
      setIndustryName('')
      toast.success('Категория добавлена')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось добавить категорию')
    } finally {
      setIsIndustryCreating(false)
    }
  }

  async function handleSeedIndustries() {
    setIsSeeding(true)

    try {
      const data = await industryApi.seedDefaults()
      setIndustries(data.industries || [])
      toast.success('Стандартные категории добавлены')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось добавить категории')
    } finally {
      setIsSeeding(false)
    }
  }

  async function handleDeleteIndustry(industry) {
    const confirmed = window.confirm(`Удалить категорию «${industry.name}»?`)

    if (!confirmed) return

    setBusyIndustryId(industry._id)

    try {
      await industryApi.remove(industry._id)
      setIndustries(current => current.filter(item => item._id !== industry._id))
      toast.success('Категория удалена')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось удалить категорию')
    } finally {
      setBusyIndustryId(null)
    }
  }

  async function handleDelete(project) {
    const confirmed = window.confirm(
      `Удалить проект «${getProjectTitle(project)}»? Лиды останутся в базе, но проект скроется.`,
    )

    if (!confirmed) return

    setBusyProjectId(project._id)

    try {
      await projectApi.remove(project._id)
      setProjects(current => current.filter(item => item._id !== project._id))
      toast.success('Проект удалён')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось удалить проект')
    } finally {
      setBusyProjectId(null)
    }
  }

  async function handleClearLeads(project) {
    const confirmed = window.confirm(
      `Удалить всех лидов проекта «${getProjectTitle(project)}»? Это действие нельзя отменить.`,
    )

    if (!confirmed) return

    setBusyProjectId(project._id)

    try {
      const data = await projectApi.clearLeads(project._id)
      toast.success(`Удалено лидов: ${data.deletedCount}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось очистить лиды')
    } finally {
      setBusyProjectId(null)
    }
  }

  async function handleCopyId(project) {
    try {
      await navigator.clipboard.writeText(project._id)
      toast.success('ID проекта скопирован')
    } catch {
      toast.error('Не удалось скопировать ID')
    }
  }

  if (isLoading) {
    return <p className="text-sm text-[var(--muted)]">Загружаем проекты...</p>
  }

  const totalCities = new Set(projects.map(project => project.city).filter(Boolean)).size

  const visibleProjects = [...projects]
    .filter(project => {
      const search = query.trim().toLowerCase()

      if (!search) return true

      return [project.name, project.industry, project.city, project.description]
        .filter(Boolean)
        .some(value => String(value).toLowerCase().includes(search))
    })
    .sort((a, b) => {
      if (sort === 'oldest') {
        return new Date(a.createdAt) - new Date(b.createdAt)
      }

      if (sort === 'title') {
        return getProjectTitle(a).localeCompare(getProjectTitle(b), 'ru')
      }

      return new Date(b.createdAt) - new Date(a.createdAt)
    })

  return (
    <section>
      <div className="mb-6">
        <p className="text-sm text-[var(--muted)]">Leads CRM</p>
        <h1 className="mt-1 text-2xl font-bold">Проекты и категории</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Категории используются при создании проектов. Новый проект создаётся на экране выбора проекта.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-sm text-[var(--muted)]">Всего проектов</p>
          <p className="mt-2 text-3xl font-bold">{projects.length}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">активных в списке</p>
        </article>

        <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-sm text-[var(--muted)]">Категорий</p>
          <p className="mt-2 text-3xl font-bold">{industries.length}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">доступно для выбора</p>
        </article>

        <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-sm text-[var(--muted)]">Городов</p>
          <p className="mt-2 text-3xl font-bold">{totalCities}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">в проектах</p>
        </article>
      </div>

      <section className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Категории</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Эти категории доступны при создании проекта.</p>
          </div>

          {industries.length === 0 && (
            <button
              type="button"
              onClick={handleSeedIndustries}
              disabled={isSeeding}
              className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium transition hover:bg-[var(--surface-2)] disabled:opacity-50">
              {isSeeding ? 'Добавляем...' : 'Добавить стандартные'}
            </button>
          )}
        </div>

        <form className="mt-4 flex flex-wrap gap-2" onSubmit={handleCreateIndustry}>
          <input
            className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
            value={industryName}
            onChange={event => setIndustryName(event.target.value)}
            placeholder="Например, Магазин обуви"
            maxLength="120"
          />

          <button
            type="submit"
            disabled={isIndustryCreating || !industryName.trim()}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
            {isIndustryCreating ? 'Добавляем...' : 'Добавить'}
          </button>
        </form>

        {industries.length === 0 ? (
          <p className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-3 text-sm text-[var(--muted)]">
            Категорий пока нет. Добавьте первую вручную или нажмите «Добавить стандартные».
          </p>
        ) : (
          <ul className="mt-4 flex flex-wrap gap-2">
            {industries.map(industry => (
              <li
                key={industry._id}
                className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-sm">
                <span>{industry.name}</span>
                <button
                  type="button"
                  onClick={() => handleDeleteIndustry(industry)}
                  disabled={busyIndustryId === industry._id}
                  className="text-xs font-bold text-red-600 disabled:opacity-50"
                  aria-label={`Удалить категорию ${industry.name}`}>
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <label className="text-sm font-medium md:col-span-2">
            Поиск
            <input
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Название, категория, город или описание"
            />
          </label>

          <label className="text-sm font-medium">
            Сортировка
            <select
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
              value={sort}
              onChange={event => setSort(event.target.value)}>
              <option value="newest">Сначала новые</option>
              <option value="oldest">Сначала старые</option>
              <option value="title">По категории</option>
            </select>
          </label>
        </div>
      </div>

      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Сохранённые проекты</h2>
          <p className="text-sm text-[var(--muted)]">Найдено: {visibleProjects.length}</p>
        </div>

        {projects.length === 0 ? (
          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
            <h3 className="font-semibold">Пока нет проектов</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">Вернитесь на экран выбора проекта и создайте первый.</p>
          </section>
        ) : visibleProjects.length === 0 ? (
          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
            <h3 className="font-semibold">Ничего не найдено</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">Попробуйте изменить запрос или сбросить поиск.</p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="mt-4 rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium transition hover:bg-[var(--surface-2)]">
              Сбросить поиск
            </button>
          </section>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {visibleProjects.map(project => {
              const isActive = project._id === activeProjectId

              return (
                <li
                  key={project._id}
                  className={`rounded-xl border bg-[var(--surface)] p-4 transition ${
                    isActive ? 'border-[var(--accent)] shadow-sm' : 'border-[var(--border)]'
                  }`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold">{getProjectTitle(project)}</h3>

                      <p className="mt-1 text-sm text-[var(--muted)]">
                        {formatMonth(project.createdAt)} · {project.city || 'Город не указан'}
                      </p>
                    </div>

                    {isActive && (
                      <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-2 py-1 text-xs font-semibold text-[var(--accent)]">
                        Активный
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-xs text-[var(--muted)]">Проект: {project.name}</p>

                  {project.description && (
                    <p className="mt-3 line-clamp-2 text-sm text-[var(--muted)]">{project.description}</p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
                    <button
                      type="button"
                      onClick={() => handleClearLeads(project)}
                      disabled={busyProjectId === project._id}
                      className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium transition hover:bg-[var(--surface-2)] disabled:opacity-50">
                      Очистить лиды
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(project)}
                      disabled={busyProjectId === project._id}
                      className="rounded-lg border border-red-300 px-3 py-2 text-xs font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-50">
                      Удалить проект
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyId(project)}
                      className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--muted)] transition hover:bg-[var(--surface-2)]">
                      Копировать ID
                    </button>
                  </div>

                  <p className="mt-3 text-xs text-[var(--muted)]">Создан: {formatDate(project.createdAt)}</p>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}

export default SettingsPage
