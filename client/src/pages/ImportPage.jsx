import { useRef, useState } from 'react'
import { importApi } from '../api/client.js'
import { toast } from 'react-toastify'

const DELIMITER_LABELS = {
  ';': 'разделитель «;»',
  ',': 'разделитель «,»',
  '\t': 'разделитель «Tab»',
  '|': 'разделитель «|»',
}

function ImportPage({ project }) {
  const inputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [isPreviewing, setIsPreviewing] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [preview, setPreview] = useState(null)
  const [summary, setSummary] = useState(null)

  function resetAll() {
    setFile(null)
    setPreview(null)
    setSummary(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  async function handleFileChange(event) {
    const selectedFile = event.target.files?.[0]
    if (!selectedFile || !project) return

    setFile(selectedFile)
    setPreview(null)
    setSummary(null)
    setIsPreviewing(true)

    try {
      const data = await importApi.preview(project._id, selectedFile)
      setPreview(data)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось прочитать файл')
      resetAll()
    } finally {
      setIsPreviewing(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!file) return

    setIsUploading(true)
    try {
      const data = await importApi.upload(project._id, file)
      setSummary(data.summary)
      toast.success(`Импортировано лидов: ${data.summary.importedRows}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось импортировать лиды')
      setSummary(null)
    } finally {
      setIsUploading(false)
    }
  }

  function handleReset() {
    resetAll()
    toast.info('Файл сброшен')
  }

  if (!project) return null

  const errors = summary?.errors || []

  return (
    <section>
      <div className="mb-6">
        <p className="text-sm text-[var(--muted)]">{project.name}</p>
        <h1 className="mt-1 text-2xl font-bold">Импорт CSV</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Загрузите выгрузку организаций из 2GIS, чтобы создать лиды в проекте.
        </p>
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="text-lg font-semibold">Загрузить CSV-файл</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Файл должен содержать колонку «Наименование». Максимальный размер — 15 МБ.
        </p>

        <form className="mt-4" onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            id="csv-file"
            type="file"
            accept=".csv,application/csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-3 rounded-lg border-2 border-dashed border-[var(--border)] p-4">
            <label
              htmlFor="csv-file"
              className="cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-sm font-semibold transition hover:opacity-80">
              {file ? 'Выбрать другой файл' : 'Выбрать CSV-файл'}
            </label>

            <span className="min-w-0 flex-1 truncate text-sm text-[var(--muted)]">
              {isPreviewing ? 'Читаем файл...' : file ? file.name : 'Файл не выбран'}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={!file || !preview || isPreviewing || isUploading}
              className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
              {isUploading ? 'Импортируем...' : 'Импортировать'}
            </button>

            {(file || summary) && (
              <button
                type="button"
                onClick={handleReset}
                disabled={isUploading}
                className="rounded-lg border border-[var(--border)] px-4 py-2.5 text-sm font-semibold text-[var(--muted)] transition hover:bg-[var(--surface-2)] disabled:opacity-60">
                Сбросить файл
              </button>
            )}
          </div>
        </form>

        {preview && (
          <section className="mt-6 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
            <h3 className="text-sm font-semibold">Предпросмотр файла</h3>

            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-[var(--muted)]">Имя файла</dt>
                <dd className="truncate">{preview.filename}</dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">Кодировка</dt>
                <dd>{preview.encoding}</dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">Разделитель</dt>
                <dd>{DELIMITER_LABELS[preview.delimiter] || `«${preview.delimiter}»`}</dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">Строк с организациями</dt>
                <dd>{preview.totalRows}</dd>
              </div>
            </dl>

            <p className="mt-3 text-sm font-medium">Заголовки колонок</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {(preview.headers || []).map(header => (
                <li key={header} className="rounded-full bg-[var(--surface-2)] px-2 py-1 text-xs">
                  {header}
                </li>
              ))}
            </ul>

            {preview.preview?.length > 0 && (
              <>
                <p className="mt-4 text-sm font-medium">Первые строки</p>
                <ul className="mt-2 space-y-2">
                  {preview.preview.map((row, index) => (
                    <li key={index} className="rounded-lg bg-[var(--surface-2)] p-3 font-mono text-xs">
                      {Array.isArray(row) ? row.join(' | ') : JSON.stringify(row)}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}

        {summary && (
          <section className="mt-6 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
            <h3 className="text-sm font-semibold">Результат импорта</h3>

            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-[var(--muted)]">Импортировано</dt>
                <dd className="font-semibold text-emerald-500">{summary.importedRows}</dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">Пропущено</dt>
                <dd className="font-semibold text-[var(--muted)]">{summary.skippedRows}</dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">Ошибки</dt>
                <dd className="font-semibold text-[var(--rejected)]">{summary.errorRows}</dd>
              </div>
            </dl>

            {errors.length > 0 && (
              <>
                <p className="mt-4 text-sm font-medium text-[var(--rejected)]">Детали ошибок</p>
                <ul className="mt-2 space-y-1 font-mono text-xs">
                  {errors.map((error, index) => (
                    <li key={index} className="text-[var(--rejected)]">
                      Строка {error.row}: {error.message}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}
      </div>
    </section>
  )
}

export default ImportPage
