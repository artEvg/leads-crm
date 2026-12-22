import { createWhatsAppUrl, normalizeTelegram, toNullableNumber } from './leadNormalization.js'

function getPriority(score) {
  if (score >= 70) {
    return 'hot'
  }

  if (score >= 40) {
    return 'warm'
  }

  return 'cold'
}

function addRule(rules, key, label, points) {
  rules.push({ key, label, points })
}

export function calculateLeadScore(lead) {
  const rules = []
  const siteType = lead.siteType || 'none'
  const rating = toNullableNumber(lead.rating)
  const reviewsCount = toNullableNumber(lead.reviewsCount)

  if (siteType === 'none') {
    addRule(rules, 'no_site', 'Нет полноценного сайта', 30)
  }

  if (siteType === 'dead') {
    addRule(rules, 'dead_site', 'Сайт недоступен', 25)
  }

  if (['social', 'link_page', 'constructor', 'booking'].includes(siteType)) {
    addRule(rules, 'weak_site', 'Используется соцсеть, конструктор или сервис записи', 25)
  }

  if (rating !== null && rating >= 4.8) {
    addRule(rules, 'high_rating', 'Рейтинг 4.8 или выше', 20)
  }

  if (reviewsCount !== null && reviewsCount >= 30) {
    addRule(rules, 'many_reviews', '30 отзывов или больше', 15)
  }

  const hasWhatsApp = [lead.whatsapp1, lead.whatsapp2, lead.whatsapp3].some(value => Boolean(createWhatsAppUrl(value)))

  if (hasWhatsApp) {
    addRule(rules, 'whatsapp', 'Есть WhatsApp', 10)
  }

  const hasTelegramUsername = [lead.telegram1, lead.telegram2].some(value => normalizeTelegram(value).canMessage)

  if (hasTelegramUsername) {
    addRule(rules, 'telegram', 'Есть личный Telegram username', 5)
  }

  const score = Math.min(
    100,
    rules.reduce((total, rule) => total + rule.points, 0),
  )

  return {
    score,
    priority: getPriority(score),
    scoreDetails: {
      priority: getPriority(score),
      rules,
    },
  }
}
