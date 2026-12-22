import ImportBatch from '../models/ImportBatch.js'
import Lead from '../models/Lead.js'
import { mapCsvRowToLead } from './csvLeadMapper.js'

const chunkSize = 500
const maxSavedErrors = 100

function normalizeKeyPart(value) {
  return String(value || '')
    .trim()
    .toLocaleLowerCase('ru-RU')
}

function createDuplicateKey(lead) {
  if (lead.twoGisUrl) {
    return `url:${lead.twoGisUrl}`
  }

  return `name-address:${normalizeKeyPart(lead.name)}|${normalizeKeyPart(lead.address)}`
}

function splitIntoChunks(items, size) {
  const chunks = []

  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size))
  }

  return chunks
}

function addError(errors, row, message) {
  if (errors.length < maxSavedErrors) {
    errors.push({ row, message })
  }
}

export async function importLeads({ projectId, filename, rows }) {
  if (rows.length > 10000) {
    throw new Error('За один импорт можно загрузить не более 10 000 строк')
  }

  const existingLeads = await Lead.find({ projectId }, { twoGisUrl: 1, name: 1, address: 1 }).lean()

  const existingKeys = new Set(
    existingLeads.map(lead =>
      createDuplicateKey({
        twoGisUrl: lead.twoGisUrl,
        name: lead.name,
        address: lead.address,
      }),
    ),
  )

  const importedLeads = []
  const seenKeys = new Set()
  const errors = []
  let skippedRows = 0

  rows.forEach((row, index) => {
    const rowNumber = index + 2

    try {
      const lead = mapCsvRowToLead(row, projectId)
      const duplicateKey = createDuplicateKey(lead)

      if (existingKeys.has(duplicateKey) || seenKeys.has(duplicateKey)) {
        skippedRows += 1
        return
      }

      seenKeys.add(duplicateKey)
      importedLeads.push(lead)
    } catch (error) {
      addError(errors, rowNumber, error instanceof Error ? error.message : 'Не удалось обработать строку')
    }
  })

  let insertedRows = 0

  for (const chunk of splitIntoChunks(importedLeads, chunkSize)) {
    try {
      const inserted = await Lead.insertMany(chunk, {
        ordered: false,
      })

      insertedRows += inserted.length
    } catch (error) {
      const failedRows = error.writeErrors?.length || chunk.length

      addError(errors, 0, `Не удалось сохранить часть строк импорта: ${failedRows}`)
    }
  }

  const batch = await ImportBatch.create({
    projectId,
    filename,
    totalRows: rows.length,
    importedRows: insertedRows,
    skippedRows,
    errorRows: errors.length,
    errors,
  })

  return {
    batch,
    summary: {
      totalRows: rows.length,
      importedRows: insertedRows,
      skippedRows,
      errorRows: errors.length,
    },
  }
}
