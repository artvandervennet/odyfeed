import { mf2 } from 'microformats-parser'
import type { Webmention } from '~~/shared/types/webmention'

interface MicroformatEntry {
  type?: string[]
  properties: Record<string, any[]>
  children?: MicroformatEntry[]
  value?: any
}

export const fetchAndParseMicroformats = async function (
  sourceUrl: string,
  targetUrl: string
): Promise<Partial<Webmention> | null> {
  try {
    const response = await fetch(sourceUrl, {
      headers: {
        'User-Agent': 'OdyFeed/1.0 (Webmention)',
      },
    })

    if (!response.ok) {
      return null
    }

    const html = await response.text()

    if (!sourceLinksToTarget(html, sourceUrl, targetUrl)) {
      return null
    }

    const parsedUrl = new URL(sourceUrl)
    const mfData = mf2(html, { baseUrl: `${parsedUrl.protocol}//${parsedUrl.host}` })

    if (!mfData || !mfData.items || mfData.items.length === 0) {
      const fallbackAuthor = extractFallbackAuthor(html, sourceUrl)
      return {
        type: 'mention',
        verified: true,
        author: fallbackAuthor,
      }
    }

    // The post is often inside a feed (h-feed). Of several posts, the one that answers the target.
    const entries = collectEntries(mfData.items)
    const entry = entries.find((item) => responseKind(item, targetUrl))
      || entries[0]
      || mfData.items[0]

    let author = extractAuthor(entry)

    if (!author || !author.name) {
      const pageAuthor = mfData.items.find((item) =>
        item.type?.includes('h-card')
      )
      if (pageAuthor) {
        author = extractAuthor(pageAuthor)
      }
    }

    if (!author || !author.name) {
      author = extractFallbackAuthor(html, sourceUrl)
    }

    const content = extractContent(entry)
    const type = determineWebmentionType(entry, targetUrl)
    const published = entry.properties?.published?.[0]

    return {
      type,
      verified: true,
      author,
      content,
      published: typeof published === 'string' ? published : undefined,
    }
  } catch (error) {
    logError('Error fetching microformats:', error)
    return null
  }
}

const extractAuthor = function (entry: MicroformatEntry) {
  const authorProp = entry.properties?.author?.[0]

  if (!authorProp) {
    if (entry.type?.includes('h-card')) {
      return {
        name: entry.properties?.name?.[0],
        url: entry.properties?.url?.[0],
        photo: entry.properties?.photo?.[0],
      }
    }
    return undefined
  }

  if (typeof authorProp === 'object' && 'properties' in authorProp) {
    return {
      name: authorProp.properties?.name?.[0],
      url: authorProp.properties?.url?.[0],
      photo: authorProp.properties?.photo?.[0],
    }
  }

  if (typeof authorProp === 'string') {
    return {
      name: authorProp,
    }
  }

  return undefined
}

const extractContent = function (entry: MicroformatEntry) {
  const contentProp = entry.properties?.content?.[0]
  const summary = entry.properties?.summary?.[0]

  if (!contentProp && !summary) return undefined

  if (contentProp && typeof contentProp === 'object' && 'html' in contentProp) {
    return {
      html: contentProp.html,
      text: contentProp.value,
    }
  }

  const textContent = typeof contentProp === 'string' ? contentProp : summary

  return {
    html: undefined,
    text: typeof textContent === 'string' ? textContent : undefined,
  }
}

const extractFallbackAuthor = function (html: string, sourceUrl: string) {
  const metaAuthorMatch = html.match(/<meta[^>]+name=["']author["'][^>]+content=["']([^"']+)["']/i)
  if (metaAuthorMatch?.[1]) {
    return {
      name: metaAuthorMatch[1].trim(),
    }
  }

  const ogSiteNameMatch = html.match(/<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']+)["']/i)
  if (ogSiteNameMatch?.[1]) {
    return {
      name: ogSiteNameMatch[1].trim(),
    }
  }

  const twitterCreatorMatch = html.match(/<meta[^>]+name=["']twitter:creator["'][^>]+content=["']([^"']+)["']/i)
  if (twitterCreatorMatch?.[1]) {
    return {
      name: twitterCreatorMatch[1].trim().replace(/^@/, ''),
    }
  }

  try {
    const url = new URL(sourceUrl)
    return {
      name: url.hostname.replace(/^www\./, ''),
    }
  } catch {
    return undefined
  }
}

const determineWebmentionType = function (
  entry: MicroformatEntry,
  targetUrl: string
): 'like' | 'comment' | 'mention' | 'repost' {
  const kind = responseKind(entry, targetUrl)
  if (kind) {
    return kind
  }

  const hasContent = entry.properties?.content?.[0]?.value || entry.properties?.summary?.[0]
  if (hasContent && hasContent.length > 50) {
    return 'comment'
  }

  return 'mention'
}

const RESPONSE_KINDS: Array<[string, 'like' | 'comment' | 'repost']> = [
  ['like-of', 'like'],
  ['repost-of', 'repost'],
  ['in-reply-to', 'comment'],
]

const responseKind = function (
  entry: MicroformatEntry,
  targetUrl: string
): 'like' | 'comment' | 'repost' | null {
  for (const [property, kind] of RESPONSE_KINDS) {
    if (entry.properties?.[property]?.some((value) => refersTo(value, targetUrl))) {
      return kind
    }
  }

  return null
}

// A property holds a plain address, or a whole object (an h-cite) with the address inside.
const refersTo = function (value: any, targetUrl: string): boolean {
  const address = typeof value === 'string'
    ? value
    : value?.properties?.url?.[0] ?? value?.value

  return typeof address === 'string' && sameAddress(address, targetUrl)
}

const collectEntries = function (items: MicroformatEntry[]): MicroformatEntry[] {
  return items.flatMap((item) => [
    ...(item.type?.includes('h-entry') ? [item] : []),
    ...collectEntries(item.children || []),
  ])
}

const sourceLinksToTarget = function (html: string, sourceUrl: string, targetUrl: string): boolean {
  const attributes = html.matchAll(/\b(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi)

  for (const [, double, single, bare] of attributes) {
    const address = (double ?? single ?? bare ?? '').trim().replace(/&amp;/g, '&')

    if (sameAddress(address, targetUrl, sourceUrl)) {
      return true
    }
  }

  return false
}

// https://site and https://site/ are one page, and so are /about and /about#top.
export const sameAddress = function (address: string, targetUrl: string, base?: string): boolean {
  const normalized = normalizeAddress(address, base)
  return normalized !== null && normalized === normalizeAddress(targetUrl)
}

const normalizeAddress = function (address: string, base?: string): string | null {
  try {
    const url = new URL(address, base)
    url.hash = ''
    url.pathname = url.pathname.replace(/\/+$/, '') || '/'
    return url.href
  } catch {
    return null
  }
}
