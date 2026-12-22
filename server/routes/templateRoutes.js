import express from 'express'
import mongoose from 'mongoose'
import Template from '../models/Template.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { createTemplateSchema } from '../utils/templateValidation.js'

const router = express.Router()

router.use(requireAuth)

async function getUserTemplates(userId) {
  return Template.find({
    userId,
  }).sort({ createdAt: -1 })
}

async function getTemplate(templateId, userId) {
  if (!mongoose.isValidObjectId(templateId)) {
    return null
  }

  return Template.findOne({ _id: templateId, userId })
}

router.get('/', async (request, response, next) => {
  try {
    const templates = await getUserTemplates(request.user.id)

    return response.json({
      templates,
    })
  } catch (error) {
    return next(error)
  }
})

router.post('/', async (request, response, next) => {
  try {
    const result = createTemplateSchema.safeParse(request.body)

    if (!result.success) {
      return response.status(400).json({
        message: result.error.issues[0]?.message || 'Проверьте введённые данные',
      })
    }

    const { projectId, name, content } = result.data

    const template = await Template.create({
      userId: request.user.id,
      projectId,
      name,
      content,
    })

    return response.status(201).json({
      template,
    })
  } catch (error) {
    return next(error)
  }
})

router.delete('/:templateId', async (request, response, next) => {
  try {
    const template = await getTemplate(request.params.templateId, request.user.id)

    if (!template) {
      return response.status(404).json({
        message: 'Шаблон не найден',
      })
    }

    await template.deleteOne()

    return response.status(204).end()
  } catch (error) {
    next(error)
  }
})

export default router
