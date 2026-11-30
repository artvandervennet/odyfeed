import { createDataStorage } from '~~/server/utils/fileStorage'
import { postWebmentionsPath, SITE_WEBMENTIONS_PATH } from '~~/server/utils/webmentionStorage'
import type { Webmention, WebmentionCollection } from '~~/shared/types/webmention'

// /api/webmentions/site, and /api/webmentions/posts/<username>/<statusId>
export default defineEventHandler((event): WebmentionCollection => {
  const path = getRouterParam(event, 'path') || ''
  const [kind, username, statusId, ...rest] = path.split('/')

  let storagePath: string | null = null

  if (path === 'site') {
    storagePath = SITE_WEBMENTIONS_PATH
  } else if (kind === 'posts' && username && statusId && rest.length === 0) {
    storagePath = postWebmentionsPath(username, statusId)
  }

  const items = storagePath
    ? createDataStorage().read<{ items?: Webmention[] }>(storagePath).items || []
    : []

  return {
    total: items.length,
    items,
  }
})
