import { leadApi } from './client.js'

function extractBatch(data) {
  if (Array.isArray(data)) return data
  return data.leads || data.items || data.data || []
}

function extractTotal(data) {
  if (Array.isArray(data)) return 0

  return data.total ?? data.totalCount ?? data.pagination?.total ?? data.meta?.total ?? 0
}

function leadKey(lead, index) {
  return lead._id || lead.id || `row-${index}`
}

export async function loadAllLeads(projectId, options = {}) {
  const limit = options.limit || 100
  const maxPages = options.maxPages || 200

  let page = 1
  let total = 0
  const byId = new Map()

  while (page <= maxPages) {
    const data = await leadApi.list(projectId, { page, limit })
    const batch = extractBatch(data)

    total = extractTotal(data) || total

    if (batch.length === 0) break

    const sizeBefore = byId.size

    batch.forEach((lead, index) => {
      const key = leadKey(lead, `${page}-${index}`)
      if (!byId.has(key)) byId.set(key, lead)
    })

    if (total > 0 && byId.size >= total) break
    if (byId.size === sizeBefore) break
    if (total === 0 && batch.length < limit) break

    page += 1
  }

  const leads = Array.from(byId.values())

  return {
    leads,
    total: total || leads.length,
  }
}
