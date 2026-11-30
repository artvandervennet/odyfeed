import { buildTimeline } from '~~/server/utils/timeline'
import { cachedTimeline } from '~~/server/utils/timelineCache'

// Builds the timeline when the server starts, so the first visitor after a deploy does not
// have to wait for the pods.
export default defineNitroPlugin(() => {
	cachedTimeline(buildTimeline).catch(() => {})
})
