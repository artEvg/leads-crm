import { z } from 'zod'

export const createProjectSchema = z
  .object({
    name: z.string().trim().min(2, 'Название должно содержать минимум 2 символа').max(120, 'Название слишком длинное'),
    industry: z.string().trim().min(2, 'Выберите категорию').max(120, 'Название категории слишком длинное'),
    city: z.string().trim().max(100, 'Название города слишком длинное').optional().default(''),
    description: z.string().trim().max(2000, 'Описание слишком длинное').optional().default(''),
  })
  .strict()
