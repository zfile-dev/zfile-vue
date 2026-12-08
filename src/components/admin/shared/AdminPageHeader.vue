<template>
  <header class="zf-admin-page-header" :class="{ 'zf-admin-page-header--surface': surface }">
    <div class="flex min-w-0 items-center gap-3">
      <router-link
        v-if="backTo"
        :to="backTo"
        class="zf-admin-page-header__back"
        :aria-label="backLabel"
      >
        <ArrowLeftIcon class="h-5 w-5" aria-hidden="true" />
      </router-link>

      <h1 class="zf-admin-page-header__title">
        <slot name="title">{{ title }}</slot>
        <slot name="badge">
          <ProBadge v-if="pro" :tier="proTier" />
        </slot>
      </h1>
    </div>

    <div v-if="$slots.action" class="zf-admin-page-header__action">
      <slot name="action" />
    </div>
  </header>
</template>

<script setup lang="ts">
import ProBadge from './ProBadge.vue'
import ArrowLeftIcon from '~icons/heroicons/arrow-left'

withDefaults(
  defineProps<{
    title?: string
    backTo?: string
    backLabel?: string
    pro?: boolean
    proTier?: 'pro' | 'max'
    surface?: boolean
  }>(),
  {
    title: '',
    backTo: '',
    backLabel: '返回上一页',
    pro: false,
    proTier: 'pro',
    surface: false,
  }
)
</script>

<style scoped>
.zf-admin-page-header {
  @apply flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between;
}

.zf-admin-page-header--surface {
  @apply rounded-zf-lg border border-border-light bg-surface p-5 sm:p-6;
}

.zf-admin-page-header__back {
  @apply flex h-9 w-9 shrink-0 items-center justify-center rounded-zf-md border border-border-light bg-zf-tile text-regular transition-colors hover:bg-zf-hover hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

.zf-admin-page-header__title {
  @apply flex min-w-0 flex-wrap items-center gap-2 text-xl font-semibold tracking-tight text-primary sm:text-2xl;
}

.zf-admin-page-header__action {
  @apply flex min-w-0 max-w-full flex-wrap items-center gap-2;
}
</style>
