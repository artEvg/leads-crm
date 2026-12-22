import jwt from 'jsonwebtoken'
import User from '../models/User.js'

export async function requireAuth(request, response, next) {
  const token = request.cookies?.token
  const secret = process.env.JWT_SECRET

  if (!token) {
    return response.status(401).json({
      message: 'Требуется авторизация',
    })
  }

  if (!secret) {
    return response.status(500).json({
      message: 'Ошибка конфигурации сервера',
    })
  }

  try {
    const payload = jwt.verify(token, secret)
    const user = await User.findById(payload.userId)

    if (!user) {
      return response.status(401).json({
        message: 'Пользователь не найден',
      })
    }

    request.user = {
      id: user._id.toString(),
      email: user.email,
    }

    return next()
  } catch (error) {
    return response.status(401).json({
      message: 'Сессия недействительна или истекла',
    })
  }
}
