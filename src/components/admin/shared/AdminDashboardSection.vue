<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string
    description?: string
    loading?: boolean
    highlighted?: boolean
    rounded?: 'lg' | 'xl'
  }>(),
  {
    title: '',
    description: '',
    loading: false,
    highlighted: false,
    rounded: 'xl',
  }
)
</script>

<template>
  <section
    v-loading="loading"
    class="border bg-surface p-5 shadow-zf-card transition-[border-color,box-shadow] duration-300 ease-in-out sm:p-6"
    :class="[
      rounded === 'xl' ? 'rounded-zf-xl' : 'rounded-zf-lg',
      highlighted ? 'border-zp' : 'border-zf-edge',
    ]"
  >
    <div
      v-if="title || description || $slots.title || $slots.action"
      class="mb-5 flex flex-wrap items-start justify-between gap-3"
    >
      <div class="min-w-0">
        <h2
          v-if="title || $slots.title"
          class="flex items-center gap-2 text-sm font-semibold text-primary"
        >
          <slot name="title">{{ title }}</slot>
        </h2>
        <p v-if="description || $slots.description" class="mt-0.5 text-xs text-secondary">
          <slot name="description">{{ description }}</slot>
        </p>
      </div>
      <div v-if="$slots.action" class="flex min-w-0 flex-wrap items-center gap-2">
        <slot name="action" />
      </div>
    </div>

    <slot />
  </section>
</template>
