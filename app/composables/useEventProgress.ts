import { useEventListener } from '@vueuse/core'
import type { TimelineResponse } from '~~/shared/types/api'

// Which event of the story is being read: the last one whose section has reached the reading
// line, a third of the way down the window. The boat in the sea chart sails to that island.
export const useEventProgress = function (timeline: Ref<TimelineResponse | undefined>) {
	const currentEventIndex = ref(0)
	const eventElements = new Map<string, HTMLElement>()

	// A function ref: Vue calls it with the section, and with null when the section goes.
	const registerEventElement = function (eventId: string, element: unknown) {
		if (element instanceof HTMLElement) {
			eventElements.set(eventId, element)
		} else {
			eventElements.delete(eventId)
		}
	}

	const totalEvents = computed(() => timeline.value?.groupedByEvent?.length || 0)

	const update = function () {
		const groups = timeline.value?.groupedByEvent ?? []
		if (groups.length === 0) return

		// the last sections can be too short to ever reach the line: the bottom of the page is the last event
		const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 50
		if (atBottom) {
			currentEventIndex.value = groups.length - 1
			return
		}

		const readingLine = window.innerHeight * 0.3
		let index = 0
		groups.forEach((group, i) => {
			const element = eventElements.get(group.event.id)
			if (element && element.getBoundingClientRect().top <= readingLine) index = i
		})
		currentEventIndex.value = index
	}

	if (import.meta.client) {
		// once per frame is enough, however often the scroll event fires
		let frame = 0
		const schedule = function () {
			if (frame) return
			frame = requestAnimationFrame(() => {
				frame = 0
				update()
			})
		}

		useEventListener(window, 'scroll', schedule, { passive: true })
		useEventListener(window, 'resize', schedule, { passive: true })
		watch(timeline, schedule, { flush: 'post' })
	}

	return {
		currentEventIndex,
		totalEvents,
		registerEventElement,
	}
}
