import iconv from 'iconv-lite'
import { parse } from 'csv-parse/sync'

function countDelimiter(line, delimiter) {
  return line.split(delimiter).length - 1
}

function detectDelimiter(text) {
  const firstLine = text.split(/\r?\n/).find(line => line.trim().length > 0)

  if (!firstLine) {
    return ','
  }

  const delimiters = [',', ';', '\t']

  return delimiters.reduce((selected, delimiter) => {
    return countDelimiter(firstLine, delimiter) > countDelimiter(firstLine, selected) ? delimiter : selected
  }, ',')
}

function decodeBuffer(buffer) {
  if (buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
    return {
      encoding: 'utf-8-bom',
      text: buffer.toString('utf8'),
    }
  }

  const utf8Text = buffer.toString('utf8')
  const replacementCharacters = (utf8Text.match(/\uFFFD/g) || []).length

  if (replacementCharacters > 0) {
    return {
      encoding: 'windows-1251',
      text: iconv.decode(buffer, 'win1251'),
    }
  }

  return {
    encoding: 'utf-8',
    text: utf8Text,
  }
}

export function readCsvBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error('CSV-файл пустой или не был получен')
  }

  const { encoding, text } = decodeBuffer(buffer)
  const delimiter = detectDelimiter(text)

  const rows = parse(text, {
    bom: true,
    columns: true,
    delimiter,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
    max_record_size: 1024 * 1024,
  })

  if (rows.length === 0) {
    throw new Error('В CSV-файле нет строк с организациями')
  }

  const headers = Object.keys(rows[0])

  if (headers.length === 0) {
    throw new Error('В CSV-файле не найдены заголовки колонок')
  }

  return {
    encoding,
    delimiter,
    headers,
    rows,
  }
}
