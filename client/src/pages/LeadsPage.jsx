import { useEffect, useState } from 'react'
import { leadApi, activityApi, templateApi, settingApi } from '../api/client.js'
import { toast } from 'react-toastify'

const siteTypeLabels = {
  none: 'Нет сайта',
  own_site: 'Свой сайт',
  constructor: 'Конструктор',
  link_page: 'Страница ссылок',
  social: 'Соцсеть',
  booking: 'Онлайн-запись',
  dead: 'Сайт недоступен',
}

const priorityStyles = {
  hot: 'bg-emerald-100 text-emerald-800',
  warm: 'bg-amber-100 text-amber-800',
  cold: 'bg-slate-200 text-slate-700',
}

const channelLabels = {
  whatsapp: 'WhatsApp',
  telegram: 'Telegram',
  email: 'Email',
  phone: 'Телефон',
}

const statusLabels = {
  new: 'Новый',
  written: 'Написали',
  replied: 'Ответили',
  interested: 'Интересно',
  meeting: 'Встреча',
  rejected: 'Отказ',
}

function getPriority(lead) {
  return lead.scoreDetails?.priority || 'cold'
}

function getSavedSenderName() {
  return localStorage.getItem('leads-crm-sender-name') || ''
}

function applyTemplate(content, lead, senderName) {
  const replacements = {
    '[Имя]': senderName || 'Ваше имя',
    '[Название]': lead.name || '',
    '[Город]': lead.city || '',
    '[Категория]': Array.isArray(lead.categories) && lead.categories.length > 0 ? lead.categories[0] : '',
    '[Район]': lead.district || '',
    '[Адрес]': lead.address || '',
  }

  return Object.entries(replacements).reduce(
    (text, [placeholder, value]) => text.split(placeholder).join(value),
    content,
  )
}

function normalizePhone(value) {
  let digits = String(value || '').replace(/\D/g, '')

  if (digits.startsWith('8') && digits.length === 11) {
    digits = `7${digits.slice(1)}`
  }

  return digits
}

function buildContactLink(channel, lead, message) {
  const text = encodeURIComponent(message)

  if (channel === 'whatsapp') {
    const phone = normalizePhone(lead.whatsapp1)
    if (!phone) return null
    return `https://wa.me/${phone}?text=${text}`
  }

  if (channel === 'telegram') {
    const raw = String(lead.telegram1 || '').trim()
    if (!raw) return null
    if (raw.startsWith('http')) return raw

    const handle = raw.replace(/^@/, '')

    if (/^\+?\d+$/.test(handle)) {
      return `https://t.me/+${normalizePhone(handle)}`
    }

    return `https://t.me/${handle}`
  }

  if (channel === 'email') {
    if (!lead.email1) return null

    const params = new URLSearchParams({
      to: lead.email1,
      subject: `Сотрудничество с ${lead.name || 'организацией'}`,
      body: message,
    })

    return `https://mail.yandex.ru/compose?${params.toString()}`
  }

  if (channel === 'phone') {
    const phone = normalizePhone(lead.phone1)
    if (!phone) return null
    return `sms:+${phone}?body=${text}`
  }

  return null
}

function ContactModal({ lead, projectId, userName, onClose, onContact }) {
  const [senderName, setSenderName] = useState(userName || getSavedSenderName())
  const [selectedChannel, setSelectedChannel] = useState(null)
  const [templates, setTemplates] = useState([])
  const [selectedTemplateId, setSelectedTemplateId] = useState('')
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(true)

  const available = []

  if (lead.whatsapp1) {
    available.push({ key: 'whatsapp', label: 'WhatsApp' })
  }
  if (lead.telegram1) {
    available.push({ key: 'telegram', label: 'Telegram' })
  }
  if (lead.email1) {
    available.push({ key: 'email', label: 'Email' })
  }
  if (lead.phone1) {
    available.push({ key: 'phone', label: 'Телефон' })
  }

  useEffect(() => {
    let isActive = true

    if (!projectId) {
      setIsLoadingTemplates(false)
      return () => {
        isActive = false
      }
    }

    templateApi
      .list(projectId)
      .then(data => {
        if (!isActive) return

        const list = data.templates || []
        setTemplates(list)
        setSelectedTemplateId(list[0]?._id || '')
      })
      .catch(error => {
        if (isActive) {
          toast.error(error instanceof Error ? error.message : 'Не удалось загрузить шаблоны')
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoadingTemplates(false)
        }
      })

    return () => {
      isActive = false
    }
  }, [projectId])

  useEffect(() => {
    let isActive = true

    settingApi
      .get()
      .then(data => {
        if (!isActive) return

        const savedName = data.settings?.senderName || ''
        if (savedName) {
          setSenderName(savedName)
          localStorage.setItem('leads-crm-sender-name', savedName)
        }
      })
      .catch(() => {})

    return () => {
      isActive = false
    }
  }, [])

  const selectedTemplate = templates.find(template => template._id === selectedTemplateId)
  const message = selectedTemplate ? applyTemplate(selectedTemplate.content, lead, senderName) : ''

  function handleSenderNameChange(event) {
    const value = event.target.value
    setSenderName(value)
    localStorage.setItem('leads-crm-sender-name', value)
  }

  function handleSubmit() {
    if (!selectedChannel || !selectedTemplate) {
      return
    }

    const link = buildContactLink(selectedChannel, lead, message)

    if (!link) {
      toast.error('Не удалось определить контакт для выбранного канала')
      return
    }

    if (selectedChannel === 'telegram') {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(message).catch(() => {})
      }
      toast.info('Текст скопирован. Вставьте его в чат Telegram.')
    }

    window.open(link, '_blank', 'noopener,noreferrer')
    onContact(lead._id, selectedChannel, channelLabels[selectedChannel])
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]"
        onClick={event => event.stopPropagation()}>
        <div className="border-b border-[var(--border)] p-6">
          <h2 className="text-lg font-semibold">Связаться с {lead.name}</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Выберите канал и шаблон. Данные лида подставятся автоматически.
          </p>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {available.length === 0 ? (
            <p className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-4 text-sm text-[var(--muted)]">
              У этого лида нет доступных каналов связи.
            </p>
          ) : (
            <>
              <div>
                <p className="text-sm font-medium">Куда отправить</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {available.map(channel => (
                    <button
                      key={channel.key}
                      type="button"
                      onClick={() => setSelectedChannel(channel.key)}
                      className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                        selectedChannel === channel.key
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)]'
                      }`}>
                      {channel.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm font-medium">Ваше имя</p>
                <input
                  type="text"
                  value={senderName}
                  onChange={handleSenderNameChange}
                  placeholder="Как к вам обращаться"
                  className="mt-2 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
                />
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Подставляется вместо [Имя]. Основное имя задаётся в настройках.
                </p>
              </div>

              <div>
                <p className="text-sm font-medium">Шаблон сообщения</p>

                {isLoadingTemplates ? (
                  <p className="mt-2 text-sm text-[var(--muted)]">Загружаем шаблоны...</p>
                ) : templates.length === 0 ? (
                  <p className="mt-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-3 text-sm text-[var(--muted)]">
                    Нет шаблонов. Создайте их на странице «Шаблоны».
                  </p>
                ) : (
                  <select
                    className="mt-2 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
                    value={selectedTemplateId}
                    onChange={event => setSelectedTemplateId(event.target.value)}>
                    {templates.map(template => (
                      <option key={template._id} value={template._id}>
                        {template.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {selectedTemplate && (
                <div>
                  <p className="text-sm font-medium">Предпросмотр</p>
                  <div className="mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-3 text-sm">
                    {message}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="space-y-2 border-t border-[var(--border)] p-6">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!selectedChannel || !selectedTemplate}
            className="w-full rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
            {selectedChannel ? `Отправить в ${channelLabels[selectedChannel]}` : 'Выберите канал'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--muted)] transition hover:bg-[var(--surface-2)]">
            Отмена
          </button>
        </div>
      </div>
    </div>
  )
}

function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('ru-RU')
}

function LeadDetailsModal({ lead, onClose, onStatusChange }) {
  const [isSaving, setIsSaving] = useState(false)

  async function handleStatus(status) {
    setIsSaving(true)

    try {
      await onStatusChange(lead._id, status)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6"
        onClick={event => event.stopPropagation()}>
        <h2 className="text-lg font-semibold">{lead.name}</h2>

        <div className="mt-4 space-y-2 text-sm">
          <p>
            <span className="text-[var(--muted)]">Текущий статус: </span>
            {statusLabels[lead.status] || lead.status}
          </p>
          <p>
            <span className="text-[var(--muted)]">Последний контакт: </span>
            {formatDate(lead.lastContactAt)}
          </p>
          <p>
            <span className="text-[var(--muted)]">Напоминание: </span>
            {formatDate(lead.nextFollowUpAt)}
          </p>
        </div>

        <p className="mt-5 text-sm font-medium">Обновить статус</p>

        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {Object.entries(statusLabels)
            .filter(([key]) => key !== 'new')
            .map(([key, label]) => (
              <button
                key={key}
                type="button"
                disabled={isSaving || lead.status === key}
                onClick={() => handleStatus(key)}
                className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-medium transition hover:bg-[var(--surface-2)] disabled:cursor-not-allowed disabled:opacity-50">
                {label}
              </button>
            ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-medium">
          Закрыть
        </button>
      </div>
    </div>
  )
}

function LeadsPage({ project, userName }) {
  const [leads, setLeads] = useState([])
  const [pagination, setPagination] = useState(null)
  const [detailsLead, setDetailsLead] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [priority, setPriority] = useState('')
  const [sort, setSort] = useState('score_desc')
  const [page, setPage] = useState(1)
  const [contactLead, setContactLead] = useState(null)
  const [isContactModalOpen, setIsContactModalOpen] = useState(false)

  function openDetails(lead) {
    setDetailsLead(lead)
  }

  async function handleStatusChange(leadId, status) {
    try {
      const data = await leadApi.updateStatus(leadId, status)

      setLeads(current =>
        current.map(lead =>
          lead._id === leadId
            ? {
                ...lead,
                status: data.lead.status,
                lastContactAt: data.lead.lastContactAt,
                nextFollowUpAt: data.lead.nextFollowUpAt,
              }
            : lead,
        ),
      )

      setDetailsLead(current =>
        current && current._id === leadId
          ? {
              ...current,
              status: data.lead.status,
              lastContactAt: data.lead.lastContactAt,
              nextFollowUpAt: data.lead.nextFollowUpAt,
            }
          : current,
      )

      toast.success('Статус обновлён')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось обновить статус')
    }
  }

  useEffect(() => {
    let isActive = true

    leadApi
      .list(project._id, {
        search,
        priority,
        sort,
        page,
        limit: 12,
      })
      .then(data => {
        if (isActive) {
          setLeads(data.leads)
          setPagination(data.pagination)
          setError('')
        }
      })
      .catch(requestError => {
        if (isActive) {
          setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить лиды')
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
  }, [page, priority, project._id, search, sort])

  function handleSearchChange(event) {
    setSearch(event.target.value)
    setPage(1)
  }

  function handlePriorityChange(event) {
    setPriority(event.target.value)
    setPage(1)
  }

  function handleSortChange(event) {
    setSort(event.target.value)
    setPage(1)
  }

  function openContact(lead) {
    setContactLead(lead)
    setIsContactModalOpen(true)
  }

  function submitContact(leadId, serverChannel, displayLabel) {
    setIsContactModalOpen(false)
    setContactLead(null)

    activityApi
      .contact(leadId, serverChannel)
      .then(data => {
        setLeads(current =>
          current.map(lead =>
            lead._id === leadId
              ? {
                  ...lead,
                  status: data.lead.status,
                  lastContactAt: data.lead.lastContactAt,
                  nextFollowUpAt: data.lead.nextFollowUpAt,
                }
              : lead,
          ),
        )

        toast.success(`Контакт через ${displayLabel} добавлен в историю лидов`)
      })
      .catch(error => toast.error(error instanceof Error ? error.message : 'Не удалось выполнить действие'))
  }

  function closeContact() {
    setIsContactModalOpen(false)
    setContactLead(null)
  }

  if (isLoading) {
    return <p className="text-sm text-[var(--muted)]">Загружаем лиды...</p>
  }

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-[var(--muted)]">{project.name}</p>
          <h1 className="mt-1 text-2xl font-bold">Лиды</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">{pagination?.total || 0} организаций в проекте</p>
        </div>
      </div>

      <div className="mb-6 grid gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 md:grid-cols-3">
        <label className="text-sm font-medium md:col-span-2">
          Поиск
          <input
            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
            value={search}
            onChange={handleSearchChange}
            placeholder="Название, адрес или город"
          />
        </label>

        <label className="text-sm font-medium">
          Приоритет
          <select
            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
            value={priority}
            onChange={handlePriorityChange}>
            <option value="">Все лиды</option>
            <option value="hot">Горячие</option>
            <option value="warm">Тёплые</option>
            <option value="cold">Холодные</option>
          </select>
        </label>

        <label className="text-sm font-medium md:col-span-3">
          Сортировка
          <select
            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
            value={sort}
            onChange={handleSortChange}>
            <option value="score_desc">Сначала высокий score</option>
            <option value="rating_desc">Сначала высокий рейтинг</option>
            <option value="created_desc">Сначала новые</option>
            <option value="name_asc">По названию</option>
          </select>
        </label>
      </div>

      {error && <p className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      {!error && leads.length === 0 && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
          <h2 className="font-semibold">Лиды не найдены</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">Измените параметры поиска или выберите другой приоритет.</p>
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {leads.map(lead => {
          const leadPriority = getPriority(lead)
          const categories = Array.isArray(lead.categories) ? lead.categories : []
          const channels = [
            lead.whatsapp1 && 'WhatsApp',
            lead.telegram1 && 'Telegram',
            lead.email1 && 'Email',
            lead.phone1 && 'Телефон',
          ].filter(Boolean)

          const ruleLabels = lead.scoreDetails?.rules?.map(rule => rule.label).filter(Boolean) || []

          return (
            <article
              key={lead._id}
              className="flex h-full flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="flex items-start justify-between gap-3">
                <h2 className="min-w-0 flex-1 truncate font-semibold" title={lead.name}>
                  {lead.name}
                </h2>
                <span
                  className={`shrink-0 whitespace-nowrap rounded-full px-2 py-1 text-xs font-semibold ${priorityStyles[leadPriority]}`}>
                  {lead.score} баллов
                </span>
              </div>

              <button
                type="button"
                onClick={() => openContact(lead)}
                className="mt-3 w-full rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white transition hover:opacity-90">
                Связаться
              </button>

              {lead.status && lead.status !== 'new' && (
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800">
                    {statusLabels[lead.status] || lead.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => openDetails(lead)}
                    className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--muted)] transition hover:bg-[var(--surface-2)]">
                    Подробнее
                  </button>
                </div>
              )}

              <p className="mt-3 line-clamp-2 text-sm text-[var(--muted)]">
                {categories.join(', ') || 'Рубрика не указана'}
              </p>

              <p className="mt-3 line-clamp-2 text-sm">{lead.address || 'Адрес не указан'}</p>

              <p className="mt-1 truncate text-sm text-[var(--muted)]">
                {[lead.district, lead.city].filter(Boolean).join(' · ') || 'Район не указан'}
              </p>

              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <span className="whitespace-nowrap rounded-full bg-[var(--surface-2)] px-2 py-1">
                  {siteTypeLabels[lead.siteType] || 'Сайт не указан'}
                </span>
                {lead.rating !== null && lead.rating !== undefined && (
                  <span className="whitespace-nowrap rounded-full bg-[var(--surface-2)] px-2 py-1">
                    ★ {lead.rating} · {lead.reviewsCount || 0} отзывов
                  </span>
                )}
                {channels.map(channel => (
                  <span key={channel} className="whitespace-nowrap rounded-full bg-[var(--accent-soft)] px-2 py-1">
                    {channel}
                  </span>
                ))}
              </div>

              <p className="mt-auto line-clamp-2 pt-4 text-xs text-[var(--muted)]">
                {ruleLabels.join(' · ') || 'Правила score не указаны'}
              </p>
            </article>
          )
        })}
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between gap-4">
          <button
            className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            type="button"
            disabled={pagination.page === 1}
            onClick={() => setPage(currentPage => currentPage - 1)}>
            Назад
          </button>

          <p className="text-sm text-[var(--muted)]">
            Страница {pagination.page} из {pagination.totalPages}
          </p>

          <button
            className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            type="button"
            disabled={pagination.page === pagination.totalPages}
            onClick={() => setPage(currentPage => currentPage + 1)}>
            Далее
          </button>
        </div>
      )}

      {isContactModalOpen && contactLead && (
        <ContactModal
          lead={contactLead}
          projectId={project._id}
          userName={userName}
          onClose={closeContact}
          onContact={submitContact}
        />
      )}

      {detailsLead && (
        <LeadDetailsModal lead={detailsLead} onClose={() => setDetailsLead(null)} onStatusChange={handleStatusChange} />
      )}
    </section>
  )
}

export default LeadsPage
