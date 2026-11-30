import { createDataStorage } from '~~/server/utils/fileStorage'
import { parseActors, parseEvents } from '~~/server/utils/rdf'
import { FILE_PATHS, POD_CONTAINERS, DEFAULTS } from '~~/shared/constants'
import { logError, logInfo } from '~~/server/utils/logger'
import { listActivitiesFromPod, getActivitiesFromPod } from '~~/server/utils/podStorage'
import { extractNoteFromActivity } from '~~/server/utils/authHelpers'
import { extractPodUrlFromWebId, createActorProfile } from '~~/server/utils/actorHelpers'
import type { ASNote, EnrichedPost, ASActivity, ASActor, MythActor } from '~~/shared/types/activitypub'
import type { BuiltTimeline } from '~~/server/utils/timelineCache'

interface WebIdMappings {
	[webId: string]: {
		username: string
		actorId: string
		createdAt: string
	}
}

// The last part of a resource's address: "08-zeus-storm" for ".../events/08-zeus-storm".
// Posts in the Pods name their event by the address this site had when they were written.
// Comparing only this part keeps them with their event now that the site has another domain.
const getResourceKey = function (resourceUrl: string): string {
	try {
		const pathname = new URL(resourceUrl).pathname.replace(/\/+$/, '')
		return pathname.split('/').pop() || resourceUrl
	} catch {
		return resourceUrl
	}
}

// One storyteller's posts, read from their pod. complete is false when the pod gave nothing
// or one of the posts could not be read.
const readPostsOf = async function (
	webId: string,
	username: string,
	mythActor: MythActor,
	baseUrl: string
): Promise<{ posts: EnrichedPost[], complete: boolean }> {
	try {
		const outboxContainer = `${extractPodUrlFromWebId(webId)}${POD_CONTAINERS.OUTBOX}`

		logInfo(`[Timeline] Fetching outbox for ${username} from ${outboxContainer}`)

		const activityUrls = await listActivitiesFromPod(webId, outboxContainer)

		if (activityUrls.length === 0) {
			logInfo(`[Timeline] No activities found for ${username}`)
			return { posts: [], complete: false }
		}

		logInfo(`[Timeline] Found ${activityUrls.length} activities for ${username}`)

		const actorProfile: ASActor = createActorProfile({
			username,
			baseUrl,
			isMatchedActor: true,
			matchingActor: mythActor,
			webId,
			avatar: mythActor.avatar,
			name: mythActor.name || username,
			summary: mythActor.summary,
		})

		const activities = await getActivitiesFromPod(webId, activityUrls)
		const posts: EnrichedPost[] = []
		let complete = true

		activities.forEach((activity, index) => {
			if (!activity) {
				logError(`[Timeline] Failed to fetch activity: ${activityUrls[index]}`)
				complete = false
				return
			}

			const extractedNote = extractNoteFromActivity(activity as ASActivity)
			if (extractedNote.type !== 'Note') return

			const note = extractedNote as ASNote
			if (note.inReplyTo) return

			posts.push({ ...note, actor: actorProfile })
		})

		logInfo(`[Timeline] Processed activities for ${username}`)
		return { posts, complete }
	} catch (error) {
		logError(`[Timeline] Failed to fetch posts for ${username}`, error)
		return { posts: [], complete: false }
	}
}

// The posts of the story's actors, newest first, and the same posts under their events.
// The pods are read side by side: one after the other, the page waited for every one of them.
export const buildTimeline = async function (): Promise<BuiltTimeline> {
	const storage = createDataStorage()
	const mappingsPath = FILE_PATHS.WEBID_MAPPINGS

	logInfo('[Timeline] Starting timeline fetch from Solid Pods')

	if (!storage.exists(mappingsPath)) {
		logInfo('[Timeline] No registered users found - returning empty timeline')
		return {
			timeline: { orderedItems: [], totalItems: 0, groupedByEvent: [] },
			complete: true,
		}
	}

	const mythActors = parseActors()
	const mythEvents = parseEvents()
	const baseUrl = process.env.BASE_URL || DEFAULTS.BASE_URL
	const registeredUsers = Object.entries(storage.read<WebIdMappings>(mappingsPath))

	logInfo(`[Timeline] Found ${registeredUsers.length} registered user(s)`)
	logInfo(`[Timeline] Myth actors: ${mythActors.map(actor => actor.preferredUsername).join(', ')}`)

	const perActor = await Promise.all(registeredUsers.map(([webId, { username }]) => {
		const mythActor = mythActors.find(actor => actor.preferredUsername === username)

		if (!mythActor) {
			logInfo(`[Timeline] Skipping non-myth user: ${username}`)
			return { posts: [], complete: true }
		}

		logInfo(`[Timeline] Processing myth actor user: ${username}`)
		return readPostsOf(webId, username, mythActor, baseUrl)
	}))

	const allPosts = perActor.flatMap(actor => actor.posts)

	allPosts.sort((a, b) => {
		const dateA = new Date(a.published || 0).getTime()
		const dateB = new Date(b.published || 0).getTime()
		return dateB - dateA
	})

	const groupedByEvent = mythEvents.map(event => {
		const eventPosts = allPosts.filter(post => {
			const postEventUrl = (post as any)['myth:aboutEvent']
			return typeof postEventUrl === 'string' && getResourceKey(postEventUrl) === getResourceKey(event.id)
		})

		return {
			event,
			posts: eventPosts,
		}
	}).filter(group => group.posts.length > 0)

	logInfo(`[Timeline] Returning ${allPosts.length} total posts grouped into ${groupedByEvent.length} events`)

	return {
		timeline: {
			orderedItems: allPosts,
			totalItems: allPosts.length,
			groupedByEvent,
		},
		complete: perActor.every(actor => actor.complete),
	}
}
