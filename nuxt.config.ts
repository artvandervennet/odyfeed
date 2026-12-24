// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
	compatibilityDate: '2025-07-15',
	devtools: {
		enabled: true,


		timeline: {
			enabled: true,
		},
	},
	modules: [
		'@nuxt/eslint',
		'@pinia/nuxt',
		'@nuxt/icon',
		'@pinia/colada-nuxt',
	],
	// The look comes from Gesso (https://github.com/artvandervennet/gesso): its fonts, tokens,
	// base styles, page anatomy and painted decoration, then artui's controls
	// (https://github.com/artvandervennet/artui) with Gesso's skin for them after, then
	// OdyFeed's own theme ("Aegean", generated from theme.json with `pnpm theme`) and the
	// styles that are specific to this app.
	css: [
		'@vandervennet/gesso/fonts.css',
		'@vandervennet/gesso/core.css',
		'@vandervennet/gesso/base.css',
		'@vandervennet/gesso/layout.css',
		'@vandervennet/gesso/decor.css',
		'~/lib/artui/artui-tokens.css',
		'~/components/ui/button.css',
		'~/components/ui/nav.css',
		'~/components/ui/scheme.css',
		'@vandervennet/gesso/artui.css',
		'~/assets/css/theme.css',
		'~/assets/css/main.css',
	],
	ssr: false,

	// The icons the components name are built into the app. Without this each one is asked
	// from api.iconify.design when it is first shown.
	icon: {
		clientBundle: {
			scan: true,
			// the scan reads components and pages; these three are named in useAuthProviders.ts
			icons: ['heroicons:building-office', 'heroicons:cube', 'heroicons:globe-alt'],
		},
	},

	vite: {
		server: {
			allowedHosts: [
				'.ngrok-free.dev',
				'.ngrok-free.app',
				'.ngrok.io',
				'.ngrok.app',
				'.ikdoeict.be',
				'odyfeed.artvandervennet.ikdoeict.be',
				'localhost',
			],
		},
	},

	runtimeConfig: {
		openaiApiKey: process.env.OPENAI_API_KEY,
		activitypubPageSize: process.env.ACTIVITYPUB_PAGE_SIZE || '20',
		public: {
			baseUrl: process.env.BASE_URL || 'http://localhost:3000',
		},
	},
	vue: {
		compilerOptions: {
			// artui's elements (artui-button, artui-nav, …) and the Solid vCard are native custom elements
			isCustomElement: (tag) => tag.startsWith('artui-') || tag === 'solid-vcard-card',
		},
	},
	app: {
		head: {
			title: 'OdyFeed',
			htmlAttrs: {
				lang: 'en',
				// light, dark, or "auto" to follow the visitor's system. <artui-scheme> changes it.
				'data-scheme': 'auto',
			},
			meta: [
				{charset: 'utf-8'},
				{name: 'viewport', content: 'width=device-width, initial-scale=1'},
				// Tells the browser before any CSS arrives that the page has both schemes, so the
				// canvas, scrollbars and form controls start out in the visitor's scheme. The
				// priority puts it right after the viewport: Nuxt sorts a script ahead of an
				// ordinary meta tag, and the script below has to find this one.
				{name: 'color-scheme', content: 'light dark', tagPriority: -14},
			],
			link: [
				// The logo (public/logo.svg): Odysseus's ship with a post's speech bubble for a sail.
				// The .ico is for browsers without SVG icons.
				{rel: 'icon', href: '/favicon.ico', sizes: '32x32 48x48'},
				{rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg'},
				{rel: 'apple-touch-icon', href: '/apple-touch-icon.png'},
				{rel: 'me', href: 'https://github.com/artvandervennet'},
				{rel: 'webmention', href: '/api/webmentions'},
			],
			script: [
				{
					// The home page is its timeline. Ask for it with the first bytes of the page,
					// while the app itself is still on its way; app/api/timeline.ts picks it up.
					innerHTML: 'if (location.pathname === \'/\') window.__earlyTimeline = fetch(\'/api/timeline\', { headers: { accept: \'application/json\' } }).then((r) => r.ok ? r.json() : null).catch(() => null);',
				},
				{
					// the visitor's remembered choice, applied before the first paint. The meta follows
					// it, for the moment before the stylesheets have loaded.
					innerHTML: 'try { const s = localStorage.getItem(\'gesso-scheme\'); if (s) { document.documentElement.dataset.scheme = s; document.querySelector(\'meta[name="color-scheme"]\').content = s === \'auto\' ? \'light dark\' : s; } } catch {}',
				},
			],
			// The pages are drawn in the browser (ssr: false), so with JavaScript off there is
			// nothing but this line. First in <body>, in the deep paint (.no-js in main.css).
			noscript: [
				{
					key: 'no-js',
					class: 'no-js',
					'data-paint': 'deep',
					textContent: 'OdyFeed needs JavaScript to show its pages. Turn it on in your browser and reload the page.',
					tagPosition: 'bodyOpen',
				},
			],
		},
	},
})
