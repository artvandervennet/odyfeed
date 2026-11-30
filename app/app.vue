<script setup lang="ts">
import headingFont from '@vandervennet/gesso/design-kit/fonts/YoungSerif-Regular.ttf?url'
import bodyFont from '@vandervennet/gesso/design-kit/fonts/AtkinsonHyperlegibleNext[wght].ttf?url'

// The two fonts every page starts with. A browser fetches a font when it first meets text
// set in it, which here is after the app has drawn the page: asking now saves that wait.
useHead({
	link: [headingFont, bodyFont].map((href) => ({
		rel: 'preload',
		as: 'font',
		type: 'font/ttf',
		href,
		crossorigin: 'anonymous',
	})),
})
</script>

<template>
	<NuxtLayout>
		<NuxtPage />
	</NuxtLayout>
</template>
