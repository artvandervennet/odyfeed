import { logError } from '~~/server/utils/logger'
import { buildTimeline } from '~~/server/utils/timeline'
import { cachedTimeline } from '~~/server/utils/timelineCache'

export default defineEventHandler(async (event) => {
	try {
		const timeline = await cachedTimeline(buildTimeline)

		// the server keeps it; a browser asks again every time, so a like shows up at once
		setHeader(event, 'Content-Type', 'application/json')
		setHeader(event, 'Cache-Control', 'no-cache, no-store, must-revalidate')

		return timeline
	} catch (error) {
		logError('[Timeline] Failed to fetch timeline', error)
		throw createError({
			statusCode: 500,
			statusMessage: 'Failed to fetch timeline',
		})
	}
})
