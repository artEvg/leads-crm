import express from 'express'
import mongoose from 'mongoose'
import { z } from 'zod'
import Activity from '../models/Activity.js'
import Lead from '../models/Lead.js'
import Project from '../models/Project.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = express.Router()

const siteTypes = ['none', 'own_site', 'constructor', 'link_page', 'social', 'booking', 'dead']

const statuses = ['new', 'written', 'replied', 'interested', 'meeting', 'rejected']

const updateStatusSchema = z
  .object({
    status: z.enum(statuses),
    comment: z.string().trim().max(2000).optional().default(''),
  })
  .strict()

function toPositiveNumber(value, fallback, maximum) {
  const number = Number.parseInt(value, 10)

  if (!Number.isInteger(number) || number < 1) {
    return fallback
  }

  return Math.min(number, maximum)
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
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

function getSort(sort) {
  const sorts = {
    score_desc: { score: -1, createdAt: -1 },
    rating_desc: { rating: -1, score: -1 },
    created_desc: { createdAt: -1 },
    name_asc: { name: 1 },
  }

  return sorts[sort] || sorts.score_desc
}

router.use(requireAuth)

router.get('/:projectId', async (request, response, next) => {
  try {
    const project = await getUserProject(request.params.projectId, request.user.id)

    if (!project) {
      return response.status(404).json({
        message: 'Проект не найден',
      })
    }

    const page = toPositiveNumber(request.query.page, 1, 100000)
    const limit = toPositiveNumber(request.query.limit, 24, 100)
    const filter = { projectId: project._id }
    const conditions = []

    const search = String(request.query.search || '')
      .trim()
      .slice(0, 100)

    if (search) {
      const searchExpression = new RegExp(escapeRegExp(search), 'i')

      conditions.push({
        $or: [{ name: searchExpression }, { address: searchExpression }, { city: searchExpression }],
      })
    }

    if (siteTypes.includes(request.query.siteType)) {
      filter.siteType = request.query.siteType
    }

    if (statuses.includes(request.query.status)) {
      filter.status = request.query.status
    }

    if (request.query.city) {
      filter.city = String(request.query.city).trim().slice(0, 100)
    }

    if (request.query.district) {
      filter.district = String(request.query.district).trim().slice(0, 100)
    }

    if (request.query.priority === 'hot') {
      filter.score = { $gte: 70 }
    }

    if (request.query.priority === 'warm') {
      filter.score = { $gte: 40, $lte: 69 }
    }

    if (request.query.priority === 'cold') {
      filter.score = { $lte: 39 }
    }

    const channelFields = {
      whatsapp: { whatsapp1: { $ne: '' } },
      telegram: { telegram1: { $ne: '' } },
      email: { email1: { $ne: '' } },
      phone: { phone1: { $ne: '' } },
    }

    if (channelFields[request.query.channel]) {
      conditions.push({
        $or: [channelFields[request.query.channel]],
      })
    }

    if (conditions.length > 0) {
      filter.$and = conditions
    }

    const [leads, total] = await Promise.all([
      Lead.find(filter)
        .sort(getSort(request.query.sort))
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Lead.countDocuments(filter),
    ])

    return response.json({
      project: {
        id: project._id,
        name: project.name,
        industry: project.industry,
        city: project.city,
      },
      leads,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    })
  } catch (error) {
    return next(error)
  }
})

router.patch('/:leadId/status', async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.leadId)) {
      return response.status(404).json({ message: 'Лид не найден' })
    }

    const result = updateStatusSchema.safeParse(request.body)

    if (!result.success) {
      return response.status(400).json({
        message: result.error.issues[0]?.message || 'Проверьте статус',
      })
    }

    const lead = await Lead.findById(request.params.leadId)

    if (!lead) {
      return response.status(404).json({ message: 'Лид не найден' })
    }

    const project = await Project.exists({
      _id: lead.projectId,
      userId: request.user.id,
      archived: false,
    })

    if (!project) {
      return response.status(404).json({ message: 'Лид не найден' })
    }

    const previousStatus = lead.status
    lead.status = result.data.status

    if (lead.status === 'written') {
      lead.lastContactAt = lead.lastContactAt || new Date()
      lead.nextFollowUpAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
    } else {
      lead.nextFollowUpAt = null
    }

    await lead.save()

    await Activity.create({
      leadId: lead._id,
      type: 'status_changed',
      channel: null,
      comment: result.data.comment || `Статус изменён: ${previousStatus} → ${lead.status}`,
    })

    return response.json({
      lead: {
        id: lead._id,
        status: lead.status,
        lastContactAt: lead.lastContactAt,
        nextFollowUpAt: lead.nextFollowUpAt,
      },
    })
  } catch (error) {
    return next(error)
  }
})

router.delete('/project/:projectId', async (request, response, next) => {
  try {
    const project = await getUserProject(request.params.projectId, request.user.id)

    if (!project) {
      return response.status(404).json({
        message: 'Проект не найден',
      })
    }

    const result = await Lead.deleteMany({ projectId: project._id })

    return response.json({
      deletedCount: result.deletedCount,
    })
  } catch (error) {
    return next(error)
  }
})

export default router
