import cookieParser from 'cookie-parser'
import cors from 'cors'
import 'dotenv/config'
import express from 'express'
import mongoose from 'mongoose'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import authRoutes from './routes/authRoutes.js'
import activityRoutes from './routes/activityRoutes.js'
import importRoutes from './routes/importRoutes.js'
import leadRoutes from './routes/leadRoutes.js'
import projectRoutes from './routes/projectRoutes.js'
import settingsRoutes from './routes/settingsRoutes.js'
import templateRoutes from './routes/templateRoutes.js'
import notificationRoutes from './routes/notificationRoutes.js'
import industryRoutes from './routes/industryRoutes.js'

const app = express()
const port = process.env.PORT || 5000
const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173'
const mongoUri = process.env.MONGODB_URI

app.use(
  cors({
    origin: clientUrl,
    credentials: true,
  }),
)

app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())

app.get('/api/health', (request, response) => {
  const databaseConnected = mongoose.connection.readyState === 1

  response.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? 'ok' : 'error',
    database: databaseConnected ? 'connected' : 'disconnected',
    message: databaseConnected ? 'Сервер Leads CRM и MongoDB работают' : 'Нет подключения к MongoDB',
  })
})

app.use('/api/auth', authRoutes)
app.use('/api/activities', activityRoutes)
app.use('/api/projects', projectRoutes)
app.use('/api/imports', importRoutes)
app.use('/api/leads', leadRoutes)
app.use('/api/templates', templateRoutes)
app.use('/api/settings', settingsRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/industries', industryRoutes)

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const clientDist = path.resolve(__dirname, '../client/dist')

app.use(express.static(clientDist))

app.use((request, response, next) => {
  if (request.method !== 'GET' || request.path.startsWith('/api')) {
    return next()
  }

  return response.sendFile(path.join(clientDist, 'index.html'))
})

app.use((request, response) => {
  response.status(404).json({
    message: 'Маршрут не найден',
  })
})

app.use((error, request, response, next) => {
  console.error('Ошибка обработки запроса:', error.name)

  if (error.name === 'MulterError') {
    return response.status(400).json({
      message:
        error.code === 'LIMIT_FILE_SIZE'
          ? 'CSV-файл превышает максимальный размер 15 МБ'
          : 'Не удалось загрузить CSV-файл',
    })
  }

  if (
    error.message === 'Можно загрузить только CSV-файл' ||
    error.message === 'CSV-файл пустой или не был получен' ||
    error.message === 'В CSV-файле нет строк с организациями' ||
    error.message === 'В CSV-файле не найдены заголовки колонок'
  ) {
    return response.status(400).json({
      message: error.message,
    })
  }

  return response.status(500).json({
    message: 'Внутренняя ошибка сервера',
  })
})

async function startServer() {
  if (!mongoUri) {
    console.error('Не задана переменная MONGODB_URI')
    process.exit(1)
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
    })

    console.log('MongoDB Atlas подключена')

    app.listen(port, () => {
      console.log(`Leads CRM API запущен: http://localhost:${port}`)
    })
  } catch (error) {
    console.error('Не удалось подключиться к MongoDB Atlas')
    console.error('Тип ошибки:', error.name)
    console.error('Код ошибки:', error.code || 'нет кода')
    process.exit(1)
  }
}

startServer()
