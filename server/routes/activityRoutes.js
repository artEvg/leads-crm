import express from 'express'
import mongoose from 'mongoose'
import { z } from 'zod'
import Activity, { channels } from '../models/Activity.js'
import Lead from '../models/Lead.js'
import Project from '../models/Project.js'
import Notification from '../models/Notification.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = express.Router()

const contactSchema = z
  .object({
    channel: z.enum(channels, {
      message: 'Выберите доступный канал связи',
    }),
    comment: z.string().trim().max(2000).optional().default(''),
    confirmed: z.boolean().optional().default(false),
  })
  .strict()

router.use(requireAuth)

router.post('/:leadId/contact', async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.leadId)) {
      return response.status(404).json({
        message: 'Лид не найден',
      })
    }

    const result = contactSchema.safeParse(request.body)

    if (!result.success) {
      return response.status(400).json({
        message: result.error.issues[0]?.message || 'Проверьте данные контакта',
      })
    }

    const lead = await Lead.findById(request.params.leadId)

    if (!lead) {
      return response.status(404).json({
        message: 'Лид не найден',
      })
    }

    const project = await Project.exists({
      _id: lead.projectId,
      userId: request.user.id,
      archived: false,
    })

    if (!project) {
      return response.status(404).json({
        message: 'Лид не найден',
      })
    }

    if (lead.status !== 'new' && !result.data.confirmed) {
      return response.status(409).json({
        message: 'С лидом уже связывались. Подтвердите новое действие.',
        requiresConfirmation: true,
      })
    }

    const now = new Date()

    if (lead.status === 'new') {
      lead.status = 'written'
      lead.lastContactAt = now
      lead.nextFollowUpAt = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)
      await lead.save()
    }

    const activity = await Activity.create({
      leadId: lead._id,
      type: 'contact_opened',
      channel: result.data.channel,
      comment: result.data.comment,
    })

    await Notification.create({
      userId: request.user.id,
      projectId: lead.projectId,
      leadId: lead._id,
      type: 'contacted',
      title: 'Вы связались с лидом',
      message: `${lead.name}: контакт через ${result.data.channel}`,
      dedupeKey: `contacted:${activity._id}`,
    })

    return response.status(201).json({
      lead: {
        id: lead._id,
        status: lead.status,
        lastContactAt: lead.lastContactAt,
        nextFollowUpAt: lead.nextFollowUpAt,
      },
      activity: {
        id: activity._id,
        type: activity.type,
        channel: activity.channel,
        createdAt: activity.createdAt,
      },
    })
  } catch (error) {
    return next(error)
  }
})

export default router
