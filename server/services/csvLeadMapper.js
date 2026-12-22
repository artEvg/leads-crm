import { calculateLeadScore } from './leadScoring.js'
import {
  classifyWebsite,
  createWhatsAppUrl,
  getPrimaryWebsite,
  normalizeCategories,
  normalizePhone,
  normalizeTelegram,
  normalizeText,
  toNullableNumber,
} from './leadNormalization.js'

export function mapCsvRowToLead(row, projectId) {
  const name = normalizeText(row['Наименование'])

  if (!name) {
    throw new Error('Не заполнено обязательное поле «Наименование»')
  }

  const website1 = normalizeText(row['Веб-сайт 1'])
  const website2 = normalizeText(row['Веб-сайт 2'])
  const website3 = normalizeText(row['Веб-сайт 3'])

  const telegram1 = normalizeTelegram(row['Telegram 1'])
  const telegram2 = normalizeTelegram(row['Telegram 2'])

  const lead = {
    projectId,
    name,
    description: normalizeText(row['Описание']),
    categories: normalizeCategories(row['Рубрики']),
    address: normalizeText(row['Адрес']),
    addressComment: normalizeText(row['Комментарий к адресу']),
    postalCode: normalizeText(row['Почтовый индекс']),
    district: normalizeText(row['Район']),
    city: normalizeText(row['Город']),
    region: normalizeText(row['Регион']),
    workHours: normalizeText(row['Часы работы']),
    rating: toNullableNumber(row['Рейтинг']),
    reviewsCount: toNullableNumber(row['Количество отзывов']),
    phone1: normalizePhone(row['Телефон 1']),
    phone2: normalizePhone(row['Телефон 2']),
    phone3: normalizePhone(row['Телефон 3']),
    email1: normalizeText(row['E-mail 1']),
    email2: normalizeText(row['E-mail 2']),
    website1,
    website2,
    website3,
    vk: normalizeText(row.ВКонтакте),
    whatsapp1: createWhatsAppUrl(row['WhatsApp 1']),
    whatsapp2: createWhatsAppUrl(row['WhatsApp 2']),
    whatsapp3: createWhatsAppUrl(row['WhatsApp 3']),
    viber: normalizeText(row.Viber),
    telegram1: telegram1.url,
    telegram2: telegram2.url,
    youtube: normalizeText(row.YouTube),
    latitude: toNullableNumber(row.Широта),
    longitude: toNullableNumber(row.Долгота),
    twoGisUrl: normalizeText(row['2GIS URL']) || null,
    type: normalizeText(row.Тип),
    siteType: classifyWebsite(getPrimaryWebsite([website1, website2, website3])),
  }

  const scoring = calculateLeadScore(lead)

  return {
    ...lead,
    score: scoring.score,
    scoreDetails: scoring.scoreDetails,
  }
}
