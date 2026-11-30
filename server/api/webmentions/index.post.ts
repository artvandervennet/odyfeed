import { createDataStorage } from '~~/server/utils/fileStorage'
import { fetchAndParseMicroformats, sameAddress } from '~~/server/utils/microformats'
import { getWebIdFromUsername } from '~~/server/utils/actorHelpers'
import { getActivityFromPod } from '~~/server/utils/podStorage'
import { extractNoteFromActivity, checkNoteAuthorization } from '~~/server/utils/authHelpers'
import { postWebmentionsPath, SITE_WEBMENTIONS_PATH } from '~~/server/utils/webmentionStorage'
import type { Webmention, WebmentionRequest } from '~~/shared/types/webmention'
import type { ASNote } from '~~/shared/types/activitypub'
import { DEFAULTS, POD_CONTAINERS } from '~~/shared/constants'
import { generateUUID } from '~~/server/utils/crypto'

interface PostTarget {
  username: string
  statusId: string
}

export default defineEventHandler(async (event) => {
  const body = await readBody<WebmentionRequest>(event)

  if (!body?.source || !body?.target) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Missing source or target',
    })
  }

  const { source, target } = body

  if (!isWebUrl(source) || !isWebUrl(target)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid URL format',
    })
  }

  const baseUrl = process.env.BASE_URL || DEFAULTS.BASE_URL
  if (new URL(target).origin !== new URL(baseUrl).origin) {
    throw createError({
      statusCode: 400,
      statusMessage: `Target must be on this site (${baseUrl})`,
    })
  }

  const postTarget = extractPostTarget(target)
  let storagePath = SITE_WEBMENTIONS_PATH

  if (postTarget) {
    const path = postWebmentionsPath(postTarget.username, postTarget.statusId)

    if (!path || !(await isPublicPost(postTarget))) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Target post not found',
      })
    }

    storagePath = path
  }

  const parsedData = await fetchAndParseMicroformats(source, target)

  if (!parsedData || !parsedData.verified) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Source does not link to target',
    })
  }

  saveWebmention(storagePath, {
    id: `wm-${generateUUID()}`,
    source,
    target,
    type: parsedData.type || 'mention',
    verified: true,
    received: new Date().toISOString(),
    author: parsedData.author,
    content: parsedData.content?.text ? { text: parsedData.content.text } : undefined,
    published: parsedData.published,
  })

  setResponseStatus(event, 202)
  return {
    success: true,
    message: 'Webmention accepted',
  }
})

// The same source mentioning the same target again replaces its earlier mention, and
// https://site and https://site/ are the same target.
const saveWebmention = function (storagePath: string, webmention: Webmention): void {
  const storage = createDataStorage()
  const items = storage.read<{ items?: Webmention[] }>(storagePath).items || []

  const existingIndex = items.findIndex(
    (wm) => wm.source === webmention.source && sameAddress(wm.target, webmention.target)
  )

  if (existingIndex >= 0) {
    items[existingIndex] = webmention
  } else {
    items.push(webmention)
  }

  storage.write(storagePath, { items }, { pretty: true })
}

// A post's address is /actors/<username>/status/<statusId>, or the same under /api.
const extractPostTarget = function (targetUrl: string): PostTarget | null {
  const parts = new URL(targetUrl).pathname.split('/').filter(Boolean)

  const actorsIndex = parts.indexOf('actors')
  if (actorsIndex === -1 || parts[actorsIndex + 2] !== 'status') {
    return null
  }

  const username = parts[actorsIndex + 1]
  const statusId = parts[actorsIndex + 3]

  if (!username || !statusId) {
    return null
  }

  return { username, statusId }
}

// The posts are in the pods: a post can be mentioned when its file is there and anyone may read it.
const isPublicPost = async function ({ username, statusId }: PostTarget): Promise<boolean> {
  const userMapping = getWebIdFromUsername(username)
  if (!userMapping) {
    return false
  }

  const activityUrl = `${userMapping.podUrl}${POD_CONTAINERS.OUTBOX}${statusId}.json`
  const activity = await getActivityFromPod(userMapping.webId, activityUrl)
  if (!activity) {
    return false
  }

  const note = extractNoteFromActivity(activity)
  if (note.type !== 'Note') {
    return false
  }

  return checkNoteAuthorization(note as ASNote).isPublic
}

const isWebUrl = function (url: string): boolean {
  try {
    const { protocol } = new URL(url)
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}
