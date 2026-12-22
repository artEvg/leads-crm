import { z } from 'zod'

export const updateSettingSchema = z
  .object({
    site: z.string().trim().max(500, 'Сайт слишком длинный').optional().default(''),
    category: z.string().trim().max(120, 'Категория слишком длинная').optional().default(''),
    senderName: z.string().trim().max(120).optional().default(''),
  })
  .strict()
