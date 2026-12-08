<script setup lang="ts">
import { computed } from 'vue'
import useEdition from '~/composables/useEdition'

const props = withDefaults(
  defineProps<{
    locked?: boolean
    variant?: 'default' | 'compact-split'
    tier?: 'pro' | 'max'
  }>(),
  { locked: false, variant: 'default', tier: 'pro' }
)
const license = useEdition()
const proAuthorized = computed(
  () =>
    !props.locked &&
    (props.tier === 'max' ? license.maxAuthorized.value : license.proAuthorized.value)
)
const badgeLabel = computed(() => (props.tier === 'max' ? 'Max' : 'Pro'))
const lockedTitle = computed(() =>
  props.tier === 'max' ? 'Max 版功能，升级或激活 Max 版后可用' : 'Pro 版功能，激活后可用'
)
</script>

<template>
  <span
    v-if="proAuthorized"
    class="pro-badge ml-1 inline-flex items-center justify-center self-center rounded-zf-sm bg-gradient-to-r from-zf-pro-from to-zf-pro-to px-1.5 py-0.5 align-middle text-3xs font-bold uppercase leading-none tracking-wider text-zf-pro-ink shadow-sm dark:shadow-none dark:ring-1 dark:ring-inset dark:ring-zf-pro-ring"
  >
    {{ badgeLabel }}
  </span>

  <span
    v-else
    class="pro-badge-locked relative ml-1 inline-flex cursor-help items-center justify-center self-center overflow-hidden rounded-zf-sm align-middle text-3xs font-bold uppercase leading-none text-zf-pro-locked ring-1 ring-inset ring-zf-pro-locked-ring"
    :class="
      variant === 'compact-split' ? 'h-3.5 tracking-normal' : 'gap-0.5 px-1.5 py-0.5 tracking-wider'
    "
    :data-pro-badge-variant="variant"
    :title="lockedTitle"
  >
    <span
      v-if="variant === 'compact-split'"
      class="relative z-10 inline-flex h-full w-3 shrink-0 items-center justify-center"
      data-pro-badge-lock
    >
      <span class="pointer-events-none absolute inset-0 bg-current opacity-10"></span>
      <span
        class="pointer-events-none absolute inset-y-0 right-0 w-px bg-current opacity-20"
      ></span>
      <i-heroicons-lock-closed-solid class="relative h-2 w-2 shrink-0" />
    </span>
    <i-heroicons-lock-closed-solid v-else class="relative z-10 h-2.5 w-2.5 shrink-0" />
    <span
      class="relative z-10"
      :class="{ 'px-0.5': variant === 'compact-split' }"
      data-pro-badge-label
      >{{ badgeLabel }}</span
    >
  </span>
</template>
