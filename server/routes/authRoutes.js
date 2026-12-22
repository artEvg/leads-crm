import bcrypt from 'bcryptjs'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { loginSchema, registerSchema } from '../utils/authValidation.js'

const router = express.Router()

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Слишком много попыток. Попробуйте снова через 15 минут.',
  },
})

const cookieSettings = {
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === 'true',
  sameSite: process.env.COOKIE_SAME_SITE || 'lax',
  path: '/',
}

function getValidationMessage(result) {
  return result.error.issues[0]?.message || 'Проверьте введённые данные'
}

function createToken(userId) {
  const secret = process.env.JWT_SECRET
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d'

  if (!secret || secret === 'replace_with_a_long_random_secret') {
    throw new Error('Не настроен JWT_SECRET')
  }

  return jwt.sign({ userId }, secret, { expiresIn })
}

function sendUser(response, user, statusCode = 200) {
  response.status(statusCode).json({
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
    },
  })
}

router.post('/register', authLimiter, async (request, response, next) => {
  try {
    const result = registerSchema.safeParse(request.body)

    if (!result.success) {
      return response.status(400).json({
        message: getValidationMessage(result),
      })
    }

    const usersCount = await User.countDocuments()

    if (usersCount > 0) {
      return response.status(403).json({
        message: 'Регистрация уже завершена. Войдите в аккаунт.',
      })
    }

    const passwordHash = await bcrypt.hash(result.data.password, 12)
    const user = await User.create({
      name: result.data.name,
      email: result.data.email,
      passwordHash,
    })

    const token = createToken(user._id.toString())

    response.cookie('token', token, {
      ...cookieSettings,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    })

    return sendUser(response, user, 201)
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({
        message: 'Пользователь с таким email уже существует',
      })
    }

    return next(error)
  }
})

router.post('/login', authLimiter, async (request, response, next) => {
  try {
    const result = loginSchema.safeParse(request.body)

    if (!result.success) {
      return response.status(400).json({
        message: getValidationMessage(result),
      })
    }

    const user = await User.findOne({ email: result.data.email }).select('+passwordHash')

    if (!user) {
      return response.status(401).json({
        message: 'Email или пароль неверны',
      })
    }

    const passwordMatches = await bcrypt.compare(result.data.password, user.passwordHash)

    if (!passwordMatches) {
      return response.status(401).json({
        message: 'Email или пароль неверны',
      })
    }

    const token = createToken(user._id.toString())

    response.cookie('token', token, {
      ...cookieSettings,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    })

    return sendUser(response, user)
  } catch (error) {
    return next(error)
  }
})

router.get('/me', requireAuth, (request, response) => {
  response.json({
    user: {
      id: request.user._id,
      name: request.user.name,
      email: request.user.email,
    },
  })
})

router.post('/logout', (request, response) => {
  response.clearCookie('token', cookieSettings)
  response.status(204).send()
})

export default router
