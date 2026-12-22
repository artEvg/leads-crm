import express from 'express'
import Setting from '../models/Setting.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { updateSettingSchema } from '../utils/settingValidation.js'

const router = express.Router()

router.use(requireAuth)

async function getSettings(userId) {
  return Setting.findOne({ userId })
}

router.get('/', async (request, response, next) => {
  try {
    const settings = await getSettings(request.user.id)

    return response.json({
      settings: settings || null,
    })
  } catch (error) {
    return next(error)
  }
})

router.put('/', async (request, response, next) => {
  try {
    const result = updateSettingSchema.safeParse(request.body)

    if (!result.success) {
      return response.status(400).json({
        message: result.error.issues[0]?.message || 'Проверьте введённые данные',
      })
    }

    const { site, category, senderName } = result.data

    let settings = await getSettings(request.user.id)

    if (!settings) {
      settings = await Setting.create({
        userId: request.user.id,
        senderName,
        site,
        category,
      })
    } else {
      settings.senderName = senderName
      settings.site = site
      settings.category = category
      await settings.save()
    }

    return response.json({
      settings,
    })
  } catch (error) {
    return next(error)
  }
})

export default router
