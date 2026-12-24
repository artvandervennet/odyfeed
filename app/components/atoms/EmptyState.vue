<script setup lang="ts">
interface Props {
  icon?: string
  title: string
  description?: string
  actionLabel?: string
  actionTo?: string
  actionIcon?: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
  action: []
}>()
</script>

<template>
  <!-- Gesso's .empty: a splatter, one plain sentence, one way forward -->
  <div class="card empty">
    <span class="splatter" style="--splatter-size: 6rem"/>

    <h2>{{ title }}</h2>

    <p v-if="description">{{ description }}</p>

    <template v-if="actionLabel">
      <NuxtLink v-if="actionTo" class="button" :to="actionTo">{{ actionLabel }}</NuxtLink>
      <artui-button v-else>
        <button type="button" @click="emit('action')">{{ actionLabel }}</button>
      </artui-button>
    </template>
  </div>
</template>
