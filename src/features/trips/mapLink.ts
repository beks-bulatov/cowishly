import { safeHttpUrl, urlDomain } from '../../lib/format'

/**
 * Подпись пилюли ссылки места: «2GIS», «Google Maps» или домен.
 * 2gis.kz, go.2gis.com; google.com/maps, maps.google.com, maps.app.goo.gl, goo.gl/maps.
 */
export function mapLink(url: string | null | undefined): { href: string; label: string } | null {
  const href = safeHttpUrl(url)
  if (!href) return null
  const u = new URL(href)
  const host = u.hostname.toLowerCase().replace(/^www\./, '')
  const path = u.pathname.toLowerCase()
  // Только настоящие домены 2GIS (2gis.kz, go.2gis.com…), не «2gis.evil.com».
  if (/(^|\.)2gis\.(com|ru|kz|kg|uz|ae|az|am|ge|by|cz|it|cl|com\.cy)$/.test(host)) return { href, label: '2GIS' }
  if (host === 'maps.app.goo.gl' || (host === 'goo.gl' && path.startsWith('/maps'))) return { href, label: 'Google Maps' }
  // google.<tld> или google.com.<cc>/co.<cc>, не «google.evil.com».
  if (/^(maps\.)?google\.(com|[a-z]{2}|com\.[a-z]{2}|co\.[a-z]{2})$/.test(host) && (host.startsWith('maps.') || path === '/maps' || path.startsWith('/maps/')))
    return { href, label: 'Google Maps' }
  return { href, label: urlDomain(href) ?? host }
}
