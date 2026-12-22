import { useEffect, useState } from 'react'
import { templateApi } from '../api/client.js'
import { toast } from 'react-toastify'

function TemplatesPage({ project }) {
  const [templates, setTemplates] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [content, setContent] = useState('')
  const [query, setQuery] = useState('')

  useEffect(() => {
    let isActive = true

    templateApi
      .list(project._id)
      .then(data => {
        if (isActive) {
          setTemplates(data.templates || [])
        }
      })
      .catch(requestError => {
        if (isActive) {
          setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить шаблоны')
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
  }, [project._id])

  function resetForm() {
    setName('')
    setContent('')
    setError('')
  }

  function reload() {
    templateApi
      .list(project._id)
      .then(data => {
        setTemplates(data.templates || [])
        setError('')
      })
      .catch(() => {})
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (!name.trim() || !content.trim()) {
      return
    }

    setIsSaving(true)

    try {
      await templateApi.create(project._id, name.trim(), content.trim())

      toast.success('Шаблон сохранён')
      resetForm()
      reload()
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Не удалось сохранить шаблон')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete(templateId) {
    setIsDeleting(true)

    try {
      await templateApi.delete(templateId)

      toast.success('Шаблон удалён')
      reload()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось удалить шаблон')
    } finally {
      setIsDeleting(false)
    }
  }

  if (isLoading) {
    return <p className="text-sm text-[var(--muted)]">Загружаем шаблоны...</p>
  }

  const visibleTemplates = templates.filter(template => {
    const search = query.trim().toLowerCase()

    if (!search) return true

    return [template.name, template.content].filter(Boolean).some(value => String(value).toLowerCase().includes(search))
  })

  return (
    <section>
      <div className="mb-6">
        <p className="text-sm text-[var(--muted)]">
          {project.industry} · {project.name}
        </p>
        <h1 className="mt-1 text-2xl font-bold">Шаблоны сообщений</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Шаблоны общие для всех проектов. Сохраните тексты, которые будете отправлять лидам, чтобы не вводить их каждый
          раз вручную.
        </p>
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="text-lg font-semibold">Создать шаблон</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">Название — короткий ярлык, текст — содержимое шаблона.</p>

        <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
          <label className="block text-sm font-medium">
            Название шаблона
            <input
              type="text"
              value={name}
              onChange={event => setName(event.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
              placeholder="Например, Приветствие"
              maxLength="120"
            />
          </label>

          <label className="block text-sm font-medium">
            Текст шаблона
            <textarea
              value={content}
              onChange={event => setContent(event.target.value)}
              rows={6}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono text-sm"
              placeholder="Привет! Мы связались с вами по поводу..."
              maxLength="4000"
            />
          </label>

          <button
            type="submit"
            disabled={!name.trim() || !content.trim() || isSaving}
            className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
            {isSaving ? 'Сохраняем...' : 'Сохранить шаблон'}
          </button>
        </form>
      </div>

      {error && <p className="mt-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      <div className="mt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Сохранённые шаблоны</h2>
          <p className="text-sm text-[var(--muted)]">Всего: {templates.length}</p>
        </div>

        {templates.length > 0 && (
          <input
            className="mb-4 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Поиск по названию или тексту"
          />
        )}

        {templates.length === 0 ? (
          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
            <h3 className="font-semibold">Пока нет шаблонов</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Создайте первый шаблон выше. Он будет доступен во всех проектах.
            </p>
          </section>
        ) : visibleTemplates.length === 0 ? (
          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
            <h3 className="font-semibold">Ничего не найдено</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">Попробуйте изменить запрос.</p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="mt-4 rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium transition hover:bg-[var(--surface-2)]">
              Сбросить поиск
            </button>
          </section>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {visibleTemplates.map(template => (
              <li key={template._id} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold">{template.name}</h3>

                  <button
                    type="button"
                    onClick={() => handleDelete(template._id)}
                    disabled={isDeleting}
                    className="rounded-lg border border-[var(--border)] px-2 py-1 text-xs font-medium text-[var(--rejected)] transition hover:bg-[var(--surface-2)] disabled:cursor-not-allowed disabled:opacity-50">
                    {isDeleting ? 'Удаляем...' : 'Удалить'}
                  </button>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm text-[var(--muted)]">{template.content}</p>

                <p className="mt-3 text-xs text-[var(--muted)]">
                  {new Date(template.createdAt).toLocaleString('ru-RU')}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

export default TemplatesPage
