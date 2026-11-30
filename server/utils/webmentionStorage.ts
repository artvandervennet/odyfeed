const WEBMENTIONS_DIR = 'webmentions'

export const SITE_WEBMENTIONS_PATH = `${WEBMENTIONS_DIR}/site.json`

// The username and the post's id come out of an address someone sent, and they end up in a
// file path: anything but letters, digits, "_" and "-" is refused.
export const postWebmentionsPath = function (username: string, statusId: string): string | null {
  const safe = /^[\w-]+$/

  if (!safe.test(username) || !safe.test(statusId)) {
    return null
  }

  return `${WEBMENTIONS_DIR}/posts/${username}/${statusId}.json`
}
