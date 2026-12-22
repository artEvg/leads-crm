import express from 'express'
import mongoose from 'mongoose'
import multer from 'multer'
import Project from '../models/Project.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { readCsvBuffer } from '../services/csvReader.js'
import { importLeads } from '../services/leadImportService.js'

const router = express.Router()

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: 1,
    fileSize: 15 * 1024 * 1024,
  },
  fileFilter(request, file, callback) {
    if (!file.originalname.toLowerCase().endsWith('.csv')) {
      return callback(new Error('Можно загрузить только CSV-файл'))
    }

    return callback(null, true)
  },
})

router.use(requireAuth)

function normalizeFilename(filename) {
  if (!/[ÐÑ]/.test(filename)) {
    return filename
  }

  return Buffer.from(filename, 'latin1').toString('utf8')
}

async function getUserProject(projectId, userId) {
  if (!mongoose.isValidObjectId(projectId)) {
    return null
  }

  return Project.findOne({
    _id: projectId,
    userId,
    archived: false,
  })
}

router.post('/:projectId/preview', upload.single('file'), async (request, response, next) => {
  try {
    const project = await getUserProject(request.params.projectId, request.user.id)

    if (!project) {
      return response.status(404).json({
        message: 'Проект не найден',
      })
    }

    if (!request.file) {
      return response.status(400).json({
        message: 'Выберите CSV-файл для предпросмотра',
      })
    }

    const csv = readCsvBuffer(request.file.buffer)

    if (!csv.headers.includes('Наименование')) {
      return response.status(400).json({
        message: 'В CSV отсутствует обязательная колонка «Наименование»',
      })
    }

    return response.json({
      filename: normalizeFilename(request.file.originalname),
      encoding: csv.encoding,
      delimiter: csv.delimiter,
      totalRows: csv.rows.length,
      headers: csv.headers,
      preview: csv.rows.slice(0, 5),
    })
  } catch (error) {
    return next(error)
  }
})

router.post('/:projectId', upload.single('file'), async (request, response, next) => {
  try {
    const project = await getUserProject(request.params.projectId, request.user.id)

    if (!project) {
      return response.status(404).json({
        message: 'Проект не найден',
      })
    }

    if (!request.file) {
      return response.status(400).json({
        message: 'Выберите CSV-файл для импорта',
      })
    }

    const csv = readCsvBuffer(request.file.buffer)

    if (!csv.headers.includes('Наименование')) {
      return response.status(400).json({
        message: 'В CSV отсутствует обязательная колонка «Наименование»',
      })
    }

    const result = await importLeads({
      projectId: project._id,
      filename: normalizeFilename(request.file.originalname),
      rows: csv.rows,
    })

    return response.status(201).json({
      filename: normalizeFilename(request.file.originalname),
      encoding: csv.encoding,
      delimiter: csv.delimiter,
      summary: result.summary,
      batch: result.batch,
    })
  } catch (error) {
    return next(error)
  }
})

export default router
