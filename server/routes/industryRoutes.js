import express from 'express'
import mongoose from 'mongoose'
import { z } from 'zod'
import Industry from '../models/Industry.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = express.Router()

const defaultIndustries = ['Тату-салон', 'Салон красоты', 'Барбершоп', 'Автосервис', 'Стоматология']

const createIndustrySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Название категории слишком короткое')
      .max(120, 'Название категории слишком длинное'),
  })
  .strict()

router.use(requireAuth)

router.get('/', async (request, response, next) => {
  try {
    const industries = await Industry.find({ userId: request.user.id }).sort({ name: 1 }).lean()

    return response.json({ industries })
  } catch (error) {
    return next(error)
  }
})

router.post('/', async (request, response, next) => {
  try {
    const result = createIndustrySchema.safeParse(request.body)

    if (!result.success) {
      return response.status(400).json({
        message: result.error.issues[0]?.message || 'Проверьте название категории',
      })
    }

    const name = result.data.name
    const nameKey = name.toLowerCase()

    const existing = await Industry.findOne({
      userId: request.user.id,
      nameKey,
    })

    if (existing) {
      return response.status(409).json({
        message: 'Такая категория уже существует',
      })
    }

    const industry = await Industry.create({
      userId: request.user.id,
      name,
      nameKey,
    })

    return response.status(201).json({ industry })
  } catch (error) {
    return next(error)
  }
})

router.post('/seed-defaults', async (request, response, next) => {
  try {
    await Industry.bulkWrite(
      defaultIndustries.map(name => ({
        updateOne: {
          filter: {
            userId: request.user.id,
            nameKey: name.toLowerCase(),
          },
          update: {
            $setOnInsert: {
              userId: request.user.id,
              name,
              nameKey: name.toLowerCase(),
            },
          },
          upsert: true,
        },
      })),
    )

    const industries = await Industry.find({ userId: request.user.id }).sort({ name: 1 }).lean()

    return response.json({ industries })
  } catch (error) {
    return next(error)
  }
})

router.delete('/:industryId', async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.industryId)) {
      return response.status(404).json({ message: 'Категория не найдена' })
    }

    const industry = await Industry.findOneAndDelete({
      _id: request.params.industryId,
      userId: request.user.id,
    })

    if (!industry) {
      return response.status(404).json({ message: 'Категория не найдена' })
    }

    return response.status(204).end()
  } catch (error) {
    return next(error)
  }
})

export default router
