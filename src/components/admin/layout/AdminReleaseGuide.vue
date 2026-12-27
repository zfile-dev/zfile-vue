<template>
  <div class="space-y-5">
    <section v-for="release in releases" :key="release.version">
      <h3 v-if="releases.length > 1" class="mb-1 text-base font-semibold text-primary">
        ZFile {{ release.version }} 新特性
      </h3>
      <ul class="divide-y divide-border-light">
        <li
          v-for="feature in release.features"
          :key="feature.title"
          class="flex items-start gap-3 py-4 first:pt-1 last:pb-1 sm:items-center sm:gap-4"
        >
          <div class="zf-guide-art" aria-hidden="true">
            <div v-if="feature.illustration === 'mount'" class="flex flex-col gap-1 text-zp">
              <i-heroicons-folder-solid class="size-6 text-warning" />
              <div class="ml-3 flex items-center gap-1">
                <span
                  class="mb-2 h-4 w-3 rounded-bl-zf-sm border-b-2 border-l-2 border-border-dark"
                /><i-heroicons-folder-solid class="size-6" />
              </div>
            </div>
            <div
              v-else-if="feature.illustration === 'preview'"
              class="w-14 overflow-hidden rounded-zf-sm border border-border bg-surface"
            >
              <div class="flex gap-1 border-b border-border-light p-1">
                <span v-for="n in 3" :key="n" class="size-1 rounded-full bg-zp/50" />
              </div>
              <i-heroicons-photo class="mx-auto my-1 size-6 text-zp" />
            </div>
            <div v-else-if="feature.illustration === 'icons'" class="grid grid-cols-2 gap-1.5">
              <i-heroicons-document-text-solid class="size-5 text-zp" />
              <i-heroicons-photo-solid class="size-5 text-success" />
              <i-heroicons-musical-note-solid class="size-5 text-warning" />
              <i-heroicons-film-solid class="size-5 text-danger" />
            </div>
            <div v-else class="flex items-center text-zp">
              <i-heroicons-server-stack class="size-6" />
              <span class="mx-1 w-3 border-t-2 border-dotted border-border-dark" />
              <i-heroicons-sparkles-solid class="size-6" />
            </div>
          </div>
          <div class="min-w-0 flex-1 sm:flex sm:items-center sm:gap-4">
            <div class="flex-1">
              <h4 class="text-sm font-semibold text-primary">{{ feature.title }}</h4>
              <p class="mt-1 text-sm leading-6 text-regular">{{ feature.description }}</p>
            </div>
            <el-button type="primary" link class="mt-2 sm:mt-0" @click="emit('navigate', feature)">
              {{ feature.action }}
              <i-heroicons-arrow-right class="ml-1 size-4" aria-hidden="true" />
            </el-button>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { ReleaseFeature, ReleaseGuide } from '~/types/admin/release-guide'

defineProps<{ releases: ReleaseGuide[] }>()
const emit = defineEmits<{ navigate: [feature: ReleaseFeature] }>()
</script>

<style scoped>
.zf-guide-art {
  @apply flex h-16 w-20 shrink-0 items-center justify-center rounded-zf-md bg-zf-tile sm:h-20 sm:w-24;
}
</style>
