<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{
  error: NuxtError
}>()

const errorMessage = computed(() => {
  if (props.error.statusMessage) return props.error.statusMessage
  if (props.error.message) return props.error.message
  return 'An unexpected error occurred'
})

const errorCode = computed(() => props.error.statusCode || 500)

const handleError = function () {
  clearError({ redirect: '/' })
}
</script>

<template>
  <NuxtLayout>
    <div class="band error-page" data-paint="deep">
      <div class="inner">
        <span class="splatter" style="--splatter-size: 9rem"/>
        <h1>{{ errorCode }}</h1>
        <p class="lead">{{ errorMessage }}</p>
        <artui-button>
          <button data-size="l" type="button" @click="handleError">Go Home</button>
        </artui-button>
      </div>
    </div>
  </NuxtLayout>
</template>
