import {
  extractClientIpFromHeaders,
  isLikelyIp,
  isPrivateOrLocalIp,
  normalizeIp,
} from '@/utils/clientIp'

function publicIp(value: string | null | undefined): string {
  const ip = normalizeIp(value)
  if (!ip || !isLikelyIp(ip) || isPrivateOrLocalIp(ip)) return ''
  return ip
}

function formatPlace(data: {
  city?: string
  region?: string
  regionName?: string
  country?: string
  countryCode?: string
}): string {
  const city = (data.city || '').trim()
  const regionName = (data.regionName || '').trim()
  const regionCode = (data.region || '').trim()
  const country = (data.country || '').trim()
  const countryCode = (data.countryCode || '').trim()
  const placeBase = city || regionName
  const place = regionCode && placeBase ? `${placeBase}(${regionCode})` : placeBase
  const countryPart = country ? `${country}${countryCode ? `(${countryCode})` : ''}` : ''
  return [place, countryPart].filter(Boolean).join(' | ')
}

async function lookupLocation(ip: string): Promise<string> {
  try {
    const response = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,country,countryCode,region,regionName,city`,
      { cache: 'no-store', signal: AbortSignal.timeout(2500) }
    )
    if (response.ok) {
      const data = (await response.json()) as {
        status?: string
        city?: string
        region?: string
        regionName?: string
        country?: string
        countryCode?: string
      }
      if (data.status === 'success') {
        const label = formatPlace(data)
        if (label) return label
      }
    }
  } catch {
    /* thử nguồn khác */
  }

  try {
    const response = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
    })
    if (!response.ok) return ''
    const data = (await response.json()) as {
      success?: boolean
      city?: string
      region?: string
      region_code?: string
      country?: string
      country_code?: string
    }
    if (!data.success) return ''
    return formatPlace({
      city: data.city,
      region: data.region_code,
      regionName: data.region,
      country: data.country,
      countryCode: data.country_code,
    })
  } catch {
    return ''
  }
}

/** Gắn IP thật từ header proxy khi trình duyệt chưa kịp gửi IP, và vị trí nếu còn trống. */
export async function enrichClientNetwork(
  data: Record<string, unknown>,
  headers: Headers
): Promise<Record<string, unknown>> {
  const fromBody = publicIp(typeof data.ip === 'string' ? data.ip : '')
  const fromHeaders = publicIp(extractClientIpFromHeaders(headers))
  const ip = fromBody || fromHeaders
  const location = typeof data.location === 'string' ? data.location.trim() : ''

  const next: Record<string, unknown> = { ...data }
  if (ip) next.ip = ip
  if (ip && !location) {
    const lookedUp = await lookupLocation(ip)
    if (lookedUp) next.location = lookedUp
  }
  return next
}
