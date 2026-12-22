const socialDomains = ['t.me', 'telegram.me', 'wa.me', 'whatsapp.com', 'vk.com', 'vk.ru']

const bookingDomains = ['yclients.com', 'dikidi.net', 'dikidi.ru']

const linkPageDomains = ['taplink.cc', 'taplink.ru', 'mst.link', 'linktr.ee']

const constructorDomains = ['tilda.ws', 'tilda.cc', 'tilda.ru', 'tilda.site', 'wixsite.com']

export function normalizeText(value) {
  return String(value || '').trim()
}

export function normalizePhone(value) {
  let phone = normalizeText(value).replace(/\D/g, '')

  if (!phone) {
    return ''
  }

  if (phone.length === 11 && phone.startsWith('8')) {
    phone = `7${phone.slice(1)}`
  }

  if (phone.length === 10 && phone.startsWith('9')) {
    phone = `7${phone}`
  }

  return phone
}

export function createWhatsAppUrl(value) {
  const phone = normalizePhone(value)

  if (phone.length !== 11 || !phone.startsWith('7')) {
    return ''
  }

  return `https://wa.me/${phone}`
}

export function normalizeTelegram(value) {
  const source = normalizeText(value)

  if (!source) {
    return {
      username: '',
      url: '',
      canMessage: false,
    }
  }

  const normalizedUrl = source
    .replace(/^@/, '')
    .replace(/^https?:\/\/telegram\.me\//i, 'https://t.me/')
    .replace(/^https?:\/\/t\.me\//i, 'https://t.me/')

  if (normalizedUrl.startsWith('https://t.me/+')) {
    return {
      username: '',
      url: normalizedUrl,
      canMessage: false,
    }
  }

  const username = normalizedUrl
    .replace(/^https?:\/\/t\.me\//i, '')
    .replace(/^@/, '')
    .split(/[/?#]/)[0]

  if (!/^[a-zA-Z0-9_]{5,}$/.test(username)) {
    return {
      username: '',
      url: source,
      canMessage: false,
    }
  }

  return {
    username,
    url: `https://t.me/${username}`,
    canMessage: true,
  }
}

export function toNullableNumber(value) {
  const normalized = normalizeText(value)
    .replace(',', '.')
    .replace(/[^\d.-]/g, '')

  if (!normalized) {
    return null
  }

  const number = Number(normalized)

  return Number.isFinite(number) ? number : null
}

export function normalizeCategories(value) {
  return normalizeText(value)
    .split(/[;,]/)
    .map(category => category.trim())
    .filter(Boolean)
}

function getHostname(value) {
  const source = normalizeText(value)

  if (!source) {
    return ''
  }

  try {
    const url = new URL(source.startsWith('http') ? source : `https://${source}`)

    return url.hostname.toLowerCase().replace(/^www\./, '')
  } catch {
    return ''
  }
}

function hostnameMatches(hostname, domains) {
  return domains.some(domain => hostname === domain || hostname.endsWith(`.${domain}`))
}

export function classifyWebsite(value) {
  const source = normalizeText(value)

  if (!source) {
    return 'none'
  }

  const hostname = getHostname(source)

  if (!hostname) {
    return 'link_page'
  }

  if (hostnameMatches(hostname, socialDomains)) {
    return 'social'
  }

  if (hostnameMatches(hostname, bookingDomains)) {
    return 'booking'
  }

  if (hostnameMatches(hostname, linkPageDomains)) {
    return 'link_page'
  }

  if (hostnameMatches(hostname, constructorDomains)) {
    return 'constructor'
  }

  return 'own_site'
}

export function getPrimaryWebsite(websites) {
  const foundWebsite = websites.map(website => normalizeText(website)).find(Boolean)

  return foundWebsite || ''
}
