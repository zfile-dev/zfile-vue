<template>
  <section class="sso-form-step">
    <h4 class="sso-form-step__title">
      <span v-if="index" class="sso-form-step__index">{{ index }}</span>
      <span class="min-w-0">{{ title }}</span>
      <span
        v-if="$slots.aside"
        class="ml-auto flex shrink-0 items-center gap-3 text-xs font-normal"
      >
        <slot name="aside" />
      </span>
    </h4>
    <p v-if="description || $slots.description" class="sso-form-step__desc">
      <slot name="description">{{ description }}</slot>
    </p>
    <div class="sso-form-step__body">
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    index?: number
    description?: string
  }>(),
  { index: undefined, description: '' }
)
</script>

<style scoped>
.sso-form-step__title {
  @apply flex min-w-0 items-center gap-2.5 text-base font-semibold leading-6 text-primary;
}

.sso-form-step__index {
  @apply flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zp/10 text-xs font-semibold text-zp;
}

.sso-form-step__desc {
  @apply mt-1.5 text-sm leading-6 text-secondary;
}

.sso-form-step__body {
  @apply mt-3.5;
}
</style>
