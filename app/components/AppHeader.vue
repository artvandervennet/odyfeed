<script setup lang="ts">
import {paintHeader} from '@vandervennet/gesso/components/header.js'
import {useAuthStore} from '~/stores/authStore'

const auth = useAuthStore()

const needsRegistration = computed(() => {
  return auth.isAuthenticated && !auth.isLoggedIn
})

const logout = async function () {
  console.log('logging out')
  await auth.logout()
  window.location.href = '/'
}

// Gesso paints the header as the page scrolls under it: the paint of the band above the one
// being read, its drips, and the home page's title that flies up into the wordmark. It only
// reads the page, so it starts once the header is there.
const header = useTemplateRef<HTMLElement>('header')
let stopPainting: (() => void) | undefined
onMounted(() => {
  if (header.value) stopPainting = paintHeader(header.value)
})
onBeforeUnmount(() => stopPainting?.())
</script>

<template>
  <!-- Gesso's sticky header around artui's navigation. Links are places to go, and fold under
       "Menu" on a narrow screen; what you can do sits in .actions and stays in the bar. -->
  <header ref="header" class="header" data-paint="deep">
    <!-- The logo stands before the name, inside the same link. The name names the link, so the
         picture has an empty alt. Gesso sizes it. -->
    <NuxtLink class="wordmark" to="/"><img src="/logo.svg" alt="" width="28" height="28">OdyFeed</NuxtLink>
    <artui-nav>
      <nav aria-label="Main">
        <button type="button" commandfor="header-links" command="--toggle">Menu</button>
        <ul id="header-links">
          <li><NuxtLink to="/about">About</NuxtLink></li>
          <li v-if="auth.isLoggedIn"><NuxtLink to="/inbox">Inbox</NuxtLink></li>
          <!-- on a narrow screen there is no room for the button below: the same link, in the menu -->
          <li v-if="needsRegistration" class="narrow-only"><NuxtLink to="/register">Complete profile</NuxtLink></li>
        </ul>
      </nav>
    </artui-nav>

    <div class="actions">
      <!-- The key is the one the script in <head> reads (nuxt.config.ts). -->
      <artui-scheme remember storage-key="gesso-scheme">
        <button type="button">
          <span class="artui-scheme-indicator" aria-hidden="true"/>
          <span class="artui-scheme-name" data-artui-when="auto">System</span>
          <span class="artui-scheme-name" data-artui-when="light">Light</span>
          <span class="artui-scheme-name" data-artui-when="dark">Dark</span>
        </button>
      </artui-scheme>

      <ActorMenu v-if="auth.isLoggedIn" :user-profile="auth.userProfile" @logout="logout"/>

      <NuxtLink v-else-if="needsRegistration" class="button wide-only" data-size="s" to="/register">Complete profile</NuxtLink>

      <LoginModal v-else/>
    </div>
  </header>
</template>
