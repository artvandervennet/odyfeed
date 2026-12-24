<script setup lang="ts">
import { useQuery } from '@pinia/colada'
import { usePostQuery } from '~/queries/post'
import { fetchActor } from '~/api/actors'
import type { EnrichedPost } from '~~/shared/types/activitypub'

const route = useRoute()
const username = route.params.username as string
const statusId = route.params.statusId as string

const { data: post, isLoading, error } = usePostQuery()(username, statusId)

const { data: actor } = useQuery<ASActor>({
  key: ['actor', username],
  query: () => fetchActor(username),
})

const enrichedPost = computed(() => {
  if (!post.value || !actor.value) return null

  return {
    ...post.value,
    actor: actor.value,
  } as EnrichedPost
})

const baseUrl = window?.location.origin || ''
const postUrl = computed(() => {
  return `${baseUrl}/actors/${username}/status/${statusId}`
})

useHead({
  title: () => post.value ? `${post.value.content.slice(0, 50)}... - OdyFeed` : 'Post - OdyFeed',
  meta: [
    {
      property: 'og:type',
      content: 'article',
    },
    {
      property: 'og:url',
      content: postUrl.value,
    },
    {
      property: 'og:title',
      content: () => post.value?.content.slice(0, 100) || 'Post',
    },
  ],
})
</script>

<template>
  <div>
    <div class="band page-head compact" data-paint="deep">
      <div class="inner narrow">
        <h1>Post</h1>
        <artui-button>
          <button data-variant="secondary" data-size="s" type="button" @click="$router.back()">
            <Icon name="i-heroicons-arrow-left" aria-hidden="true"/>
            Back
          </button>
        </artui-button>
      </div>
      <span class="drip band-drip" data-pigment="surface"/>
    </div>

    <div class="band" data-paint="1">
      <div class="inner narrow">
        <div v-if="isLoading" class="stack" aria-busy="true">
          <span class="visually-hidden" role="status">Loading post…</span>
          <div class="card post-skeleton">
            <span class="skeleton avatar"/>
            <span class="skeleton"/>
            <span class="skeleton"/>
            <span class="skeleton"/>
          </div>
        </div>

        <div v-else-if="error" class="card empty" role="alert">
          <span class="splatter" style="--splatter-size: 6rem"/>
          <h2>Post not found</h2>
          <p>The post you're looking for doesn't exist or has been removed.</p>
          <NuxtLink class="button" to="/">Go to Timeline</NuxtLink>
        </div>

        <PostDetail v-else-if="enrichedPost" :post="enrichedPost" />
      </div>
    </div>
  </div>
</template>
