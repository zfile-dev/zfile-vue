<template>
  <section class="space-y-3" data-admin-search-section>
    <header class="flex items-center gap-3 px-1">
      <span
        class="zf-hue-tile flex size-8 items-center justify-center rounded-zf-md"
        :class="ADMIN_HUE_CLASS[hue]"
      >
        <component :is="icon" class="size-4" aria-hidden="true" />
      </span>
      <h2 class="flex items-center gap-2 text-base font-semibold text-primary">
        {{ title }}
        <span
          v-if="changedCount"
          class="rounded-full bg-zp/10 px-2 text-xs font-medium leading-5 text-zp"
        >
          {{ changedCount }} 项已修改
        </span>
      </h2>
    </header>
    <AdminRadioCardGroup
      v-model="model"
      :options="options"
      :label="label"
      :test-id-prefix="testIdPrefix"
      class="gap-1.5 sm:gap-3"
      :class="options.length === 2 ? 'grid-cols-2' : 'grid-cols-3'"
      card-class="justify-center gap-1 rounded-zf-lg px-2 py-2.5 sm:py-3 sm:pl-14 sm:pr-3"
    >
      <template #title="{ option, selected }">
        <span class="flex min-w-0 flex-col items-start gap-1.5">
          <span
            class="zf-icon-tile zf-icon-tile--sm shadow-none sm:absolute sm:left-3 sm:top-1/2 sm:-translate-y-1/2"
            :class="{ 'zf-icon-tile--primary': selected }"
          >
            <component :is="option.icon" class="h-4 w-4" aria-hidden="true" />
          </span>
          <span
            class="text-xs font-semibold leading-5 sm:text-sm"
            :class="selected ? 'text-zp' : 'text-primary'"
            :data-admin-search-field="option.title"
            >{{ option.title }}</span
          >
        </span>
      </template>
      <template #indicator><span hidden /></template>
    </AdminRadioCardGroup>

    <div class="overflow-hidden rounded-zf-xl border border-zf-edge bg-surface shadow-zf-frame">
      <figure
        class="zf-admin-scene-preview zf-hue--blue space-y-3 bg-surface px-3 pb-4 pt-3 sm:px-5 sm:pb-5"
      >
        <figcaption class="relative flex flex-wrap items-center justify-between gap-2">
          <span class="flex items-center gap-1.5 text-xs font-medium text-secondary">
            <i-heroicons-eye class="h-4 w-4" aria-hidden="true" />{{ previewTitle }}
          </span>
          <slot name="preview-action" />
        </figcaption>
        <slot name="preview" />
      </figure>
      <div
        v-if="$slots.default"
        class="divide-y divide-border-light border-t border-zf-edge bg-surface"
      >
        <slot />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts" generic="T extends string">
import type { Component } from 'vue'
import { ADMIN_HUE_CLASS } from '~/constant/admin-hue'
import type { AdminHue } from '~/types/admin/hue'
import AdminRadioCardGroup from '~/components/admin/shared/AdminRadioCardGroup.vue'

const model = defineModel<T>({ required: true })
defineProps<{
  title: string
  icon: Component
  hue: AdminHue
  changedCount: number
  options: readonly { value: T; title: string; description: string; icon: Component }[]
  label: string
  testIdPrefix: string
  previewTitle: string
}>()
</script>

<style scoped>
.zf-admin-scene-preview {
  container: scene-preview / inline-size;
}
</style>
