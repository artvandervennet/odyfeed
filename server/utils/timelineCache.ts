import type { TimelineResponse } from '~~/shared/types/api'
import { logError } from './logger'

// The timeline is the same for every visitor and costs one request to a pod per post, so the
// server keeps the last one it built. A visitor gets that one at once. When it is older than
// a minute, they still get it, and a new one is built behind their back for the next visitor.
// Anything that changes a post (a new post, a like, a reply) throws it away.

export interface BuiltTimeline {
	timeline: TimelineResponse
	// false when a pod could not be read: such a timeline is passed on, never kept
	complete: boolean
}

const FRESH_FOR_MS = 60_000

let kept: { timeline: TimelineResponse, builtAt: number } | null = null
let building: Promise<TimelineResponse> | null = null

export const cachedTimeline = function (build: () => Promise<BuiltTimeline>): Promise<TimelineResponse> {
	const rebuild = function (): Promise<TimelineResponse> {
		if (building) return building

		const thisBuild: Promise<TimelineResponse> = build()
			.then(({ timeline, complete }) => {
				// thrown away while it was being built: it may miss what caused that
				if (building === thisBuild && complete) {
					kept = { timeline, builtAt: Date.now() }
				}
				return timeline
			})
			.finally(() => {
				if (building === thisBuild) building = null
			})

		building = thisBuild
		return thisBuild
	}

	if (!kept) return rebuild()

	if (Date.now() - kept.builtAt > FRESH_FOR_MS) {
		rebuild().catch((error) => logError('[Timeline] Failed to rebuild the timeline in the background', error))
	}

	return Promise.resolve(kept.timeline)
}

export const invalidateTimeline = function (): void {
	kept = null
	building = null
}
