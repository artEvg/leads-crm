import { z } from 'zod'

export const createTemplateSchema = z.object({
  projectId: z.string().trim().min(24, 'projectId должен быть валидным идентификатором').max(24),
  name: z.string().trim().min(2, 'Название должно содержать минимум 2 символа').max(120, 'Название слишком длинное'),
  content: z.string().trim().min(2, 'Текст шаблона должен содержать минимум 2 символа').max(4000, 'Текст шаблона слишком длинный'),
}).strict()
