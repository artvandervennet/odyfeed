import type { TimelineResponse } from '~~/shared/types/api'
import { apiHeaders } from '~/utils/fetch'

declare global {
  interface Window {
    // the timeline the page asked for in its <head>, before the app had loaded (nuxt.config.ts)
    __earlyTimeline?: Promise<TimelineResponse | null>
  }
}

export const fetchTimeline = async function (): Promise<TimelineResponse> {
  // The first call takes the answer that is already on its way. It is used once: after that
  // the timeline is asked for again, so a like or a reply shows up.
  const early = window.__earlyTimeline
  if (early) {
    window.__earlyTimeline = undefined
    const timeline = await early
    if (timeline) return timeline
  }

  return await $fetch('/api/timeline', {
    headers: apiHeaders,
  })
}
