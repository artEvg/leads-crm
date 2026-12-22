import express from 'express'
import mongoose from 'mongoose'
import Lead from '../models/Lead.js'
import Notification from '../models/Notification.js'
import Project from '../models/Project.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = express.Router()

router.use(requireAuth)

async function createDueReminders(userId) {
  const projects = await Project.find({
    userId,
    archived: false,
  })
    .select('_id')
    .lean()

  const projectIds = projects.map(project => project._id)

  if (projectIds.length === 0) return

  const now = new Date()

  const leads = await Lead.find({
    projectId: { $in: projectIds },
    status: 'written',
    nextFollowUpAt: { $ne: null, $lte: now },
  })
    .select('_id projectId name nextFollowUpAt')
    .lean()

  if (leads.length === 0) return

  await Notification.bulkWrite(
    leads.map(lead => ({
      updateOne: {
        filter: {
          dedupeKey: `follow_up:${lead._id}:${lead.nextFollowUpAt.toISOString()}`,
        },
        update: {
          $setOnInsert: {
            userId,
            projectId: lead.projectId,
            leadId: lead._id,
            type: 'follow_up',
            title: 'Пора связаться с лидом',
            message: `Прошло 3 дня с контакта с «${lead.name}». Обновите статус.`,
            dedupeKey: `follow_up:${lead._id}:${lead.nextFollowUpAt.toISOString()}`,
          },
        },
        upsert: true,
      },
    })),
  )
}

router.get('/', async (request, response, next) => {
  try {
    await createDueReminders(request.user.id)

    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ userId: request.user.id }).sort({ createdAt: -1 }).limit(50).lean(),
      Notification.countDocuments({
        userId: request.user.id,
        readAt: null,
      }),
    ])

    return response.json({ notifications, unreadCount })
  } catch (error) {
    return next(error)
  }
})

router.patch('/:notificationId/read', async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.notificationId)) {
      return response.status(404).json({ message: 'Уведомление не найдено' })
    }

    const notification = await Notification.findOneAndUpdate(
      {
        _id: request.params.notificationId,
        userId: request.user.id,
      },
      { readAt: new Date() },
      { new: true },
    )

    if (!notification) {
      return response.status(404).json({ message: 'Уведомление не найдено' })
    }

    return response.json({ notification })
  } catch (error) {
    return next(error)
  }
})

router.post('/read-all', async (request, response, next) => {
  try {
    await Notification.updateMany({ userId: request.user.id, readAt: null }, { readAt: new Date() })

    return response.json({ ok: true })
  } catch (error) {
    return next(error)
  }
})

router.delete('/', async (request, response, next) => {
  try {
    await Notification.deleteMany({
      userId: request.user.id,
    })

    return response.status(204).end()
  } catch (error) {
    return next(error)
  }
})

export default router
