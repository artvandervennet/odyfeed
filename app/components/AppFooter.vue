<script setup lang="ts">
import {useWebmentions} from '~/composables/useWebmentions'

const {webmentionCount, hasWebmentions, recentWebmentions, isLoading} = useWebmentions()

// The footer lists the mentions of the site, so its form sends one for the site, on every
// page: the home address, in full. A post has a form of its own, under the post.
const siteUrl = new URL('/', useRequestURL().origin).href
const year = new Date().getFullYear()

// The three who tell the story (public/actors.ttl), and where the rest of it is written down.
const storytellers = ['Odysseus', 'Poseidon', 'Athena']
const repo = 'https://github.com/artvandervennet/odyfeed'
</script>

<template>
  <div class="inner">
    <div class="footer-about">
      <!-- the name names it, so the logo has an empty alt -->
      <h2><img src="/logo.svg" alt="" width="32" height="32">OdyFeed</h2>
      <p class="footer-lead">The Odyssey, told through ActivityPub</p>
      <p>
        Odysseus, Poseidon and Athena each tell the story their own way. Their posts are kept in
        a Solid Pod of their own and travel over ActivityPub.
      </p>

      <nav class="footer-links" aria-label="Footer">
        <div>
          <h3>The story</h3>
          <ul>
            <li><NuxtLink to="/">Timeline</NuxtLink></li>
            <li><NuxtLink to="/about">About</NuxtLink></li>
          </ul>
        </div>
        <div>
          <h3>The storytellers</h3>
          <ul>
            <li v-for="name in storytellers" :key="name">
              <NuxtLink :to="`/actors/${name.toLowerCase()}`">{{ name }}</NuxtLink>
            </li>
          </ul>
        </div>
        <div>
          <h3>How it is made</h3>
          <ul>
            <li><a :href="`${repo}/blob/main/docs/how-it-works.md`">How it works</a></li>
            <li><a :href="`${repo}/blob/main/docs/webmentions.md`">Webmentions</a></li>
            <li><a :href="repo">Source on GitHub</a></li>
          </ul>
        </div>
      </nav>
    </div>

    <section class="footer-mentions" aria-labelledby="footer-mentions-h">
      <h2 id="footer-mentions-h">
        <template v-if="hasWebmentions">
          {{ webmentionCount }} Webmention{{ webmentionCount !== 1 ? 's' : '' }}
        </template>
        <template v-else>Webmentions</template>
      </h2>
      <p v-if="hasWebmentions && recentWebmentions.length > 0">Recent mentions from external sites</p>
      <p v-else-if="!isLoading && !hasWebmentions">No webmentions yet</p>

      <ul v-if="hasWebmentions && recentWebmentions.length > 0" class="stack">
        <li v-for="webmention in recentWebmentions" :key="webmention.id">
          <WebmentionCard :webmention="webmention"/>
        </li>
      </ul>

      <WebmentionForm :target-url="siteUrl"/>
    </section>

    <div class="footer-legal">
      <!-- Gesso's footer note: the same words on every site, with this site's repo. -->
      <p class="footer-note">
        Something not quite right, or something missing?
        <a href="https://github.com/artvandervennet/odyfeed/issues/new/choose">Open an issue on GitHub</a>.
      </p>
      <p>© {{ year }} OdyFeed. All rights reserved.</p>
    </div>
    <p class="signature" :data-year="String(year).slice(-2)"><span>Signed: Art Van der Vennet, {{ year }}</span></p>
  </div>
</template>
