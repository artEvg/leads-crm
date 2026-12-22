import { z } from 'zod'

const emailSchema = z.string().trim().min(1, 'Введите email').email('Введите корректный email').toLowerCase()

const passwordSchema = z
  .string()
  .min(8, 'Пароль должен содержать минимум 8 символов')
  .max(128, 'Пароль слишком длинный')

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Укажите имя').max(120),
    email: emailSchema,
    password: passwordSchema,
  })
  .strict()

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, 'Введите пароль').max(128, 'Пароль слишком длинный'),
  })
  .strict()
