import express from 'express'
import mongoose from 'mongoose'
import Project from '../models/Project.js'
import Notification from '../models/Notification.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { createProjectSchema } from '../utils/projectValidation.js'

const router = express.Router()

router.use(requireAuth)

router.get('/', async (request, response, next) => {
  try {
    const projects = await Project.find({
      userId: request.user.id,
      archived: false,
    })
      .sort({ createdAt: -1 })
      .lean()

    return response.json({ projects })
  } catch (error) {
    return next(error)
  }
})

router.post('/', async (request, response, next) => {
  try {
    const result = createProjectSchema.safeParse(request.body)

    if (!result.success) {
      return response.status(400).json({
        message: result.error.issues[0]?.message || 'Проверьте данные проекта',
      })
    }

    const project = await Project.create({
      userId: request.user.id,
      ...result.data,
    })

    await Notification.create({
      userId: request.user.id,
      projectId: project._id,
      type: 'project_created',
      title: 'Создан новый проект',
      message: `Проект «${project.name}» создан`,
      dedupeKey: `project_created:${project._id}`,
    })

    return response.status(201).json({ project })
  } catch (error) {
    return next(error)
  }
})

router.delete('/:projectId', async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.projectId)) {
      return response.status(400).json({
        message: 'Некорректный проект',
      })
    }

    const project = await Project.findOneAndUpdate(
      {
        _id: request.params.projectId,
        userId: request.user.id,
        archived: false,
      },
      {
        archived: true,
      },
    )

    if (!project) {
      return response.status(404).json({
        message: 'Проект не найден',
      })
    }

    return response.status(204).end()
  } catch (error) {
    return next(error)
  }
})

export default router
