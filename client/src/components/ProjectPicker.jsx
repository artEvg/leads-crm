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

function getProjectTitle(project) {
  return project.industry || project.name || 'Без категории'
}

function getProjectSubtitle(project) {
  return [formatMonth(project.createdAt), project.city || 'Город не указан'].filter(Boolean).join(' · ')
}

function ProjectPicker({ onProjectSelected }) {
  const [projects, setProjects] = useState([])
  const [industries, setIndustries] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isIndustriesLoading, setIsIndustriesLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [isSeeding, setIsSeeding] = useState(false)
  const [name, setName] = useState('')
  const [industry, setIndustry] = useState('')
  const [city, setCity] = useState('')
  const [description, setDescription] = useState('')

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
        if (!isActive) return

        const list = data.industries || []
        setIndustries(list)
        setIndustry(current => current || list[0]?.name || '')
      })
      .catch(error => {
        if (isActive) {
          toast.error(error instanceof Error ? error.message : 'Не удалось загрузить категории')
        }
      })
      .finally(() => {
        if (isActive) {
          setIsIndustriesLoading(false)
        }
      })

    return () => {
      isActive = false
    }
  }, [])

  async function handleSeedIndustries() {
    setIsSeeding(true)

    try {
      const data = await industryApi.seedDefaults()
      const list = data.industries || []

      setIndustries(list)
      setIndustry(current => current || list[0]?.name || '')
      toast.success('Стандартные категории добавлены')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось добавить категории')
    } finally {
      setIsSeeding(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (!industry) {
      toast.error('Сначала создайте категорию в настройках')
      return
    }

    setIsCreating(true)

    const fallbackName = [industry, formatMonth(new Date()), city.trim()].filter(Boolean).join(' · ')

    try {
      const data = await projectApi.create({
        name: name.trim() || fallbackName,
        industry,
        city: city.trim(),
        description: description.trim(),
      })

      setProjects(currentProjects => [data.project, ...currentProjects])
      setName('')
      setCity('')
      setDescription('')
      toast.success('Проект успешно создан')
      onProjectSelected(data.project)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось создать проект')
    } finally {
      setIsCreating(false)
    }
  }

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] p-4">
        <p className="text-sm text-[var(--muted)]">Загружаем проекты...</p>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[var(--bg)] p-4 sm:p-8">
      <section className="mx-auto max-w-3xl">
        <p className="text-sm font-semibold text-[var(--accent)]">Leads CRM</p>
        <h1 className="mt-2 text-2xl font-bold">Выберите проект</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">Проекты помогают разделить лиды по отрасли, городу и задаче.</p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {projects.map(project => (
            <button
              key={project._id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition hover:border-[var(--accent)]"
              type="button"
              onClick={() => onProjectSelected(project)}>
              <p className="font-semibold">{getProjectTitle(project)}</p>

              <p className="mt-1 text-sm text-[var(--muted)]">{getProjectSubtitle(project)}</p>

              <p className="mt-1 text-xs text-[var(--muted)]">Проект: {project.name}</p>

              {project.description && (
                <p className="mt-3 line-clamp-2 text-sm text-[var(--muted)]">{project.description}</p>
              )}
            </button>
          ))}
        </div>

        <section className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Новый проект</h2>

          <form className="mt-4 grid gap-4" onSubmit={handleSubmit}>
            <label className="text-sm font-medium">
              Название
              <input
                className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
                value={name}
                onChange={event => setName(event.target.value)}
                maxLength="120"
                placeholder="Можно оставить пустым"
              />
              <span className="mt-1 block text-xs font-normal text-[var(--muted)]">
                Если оставить пустым, название соберётся из категории, месяца и города.
              </span>
            </label>

            <label className="text-sm font-medium">
              Категория
              <select
                className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
                value={industry}
                onChange={event => setIndustry(event.target.value)}
                disabled={isIndustriesLoading || industries.length === 0}>
                {industries.map(item => (
                  <option key={item._id} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            {!isIndustriesLoading && industries.length === 0 && (
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-3 text-sm text-[var(--muted)]">
                <p>Категорий пока нет. Добавьте их в настройках.</p>
                <button
                  type="button"
                  onClick={handleSeedIndustries}
                  disabled={isSeeding}
                  className="mt-2 rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium transition hover:bg-[var(--surface)] disabled:opacity-50">
                  {isSeeding ? 'Добавляем...' : 'Добавить стандартные категории'}
                </button>
              </div>
            )}

            <label className="text-sm font-medium">
              Город
              <input
                className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
                value={city}
                onChange={event => setCity(event.target.value)}
                maxLength="100"
              />
            </label>

            <label className="text-sm font-medium">
              Описание
              <textarea
                className="mt-1 min-h-24 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
                value={description}
                onChange={event => setDescription(event.target.value)}
                maxLength="2000"
              />
            </label>

            <button
              className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
              disabled={isCreating || !industry}>
              {isCreating ? 'Создаём...' : 'Создать проект'}
            </button>
          </form>
        </section>
      </section>
    </main>
  )
}

export default ProjectPicker
