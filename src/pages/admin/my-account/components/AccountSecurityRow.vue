<template>
  <div
    class="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-3 py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto]"
    :class="{ 'max-sm:grid-cols-[auto_minmax(0,1fr)_auto]': compact }"
    :data-admin-search-field="title"
  >
    <div class="flex h-6 w-6 items-center justify-center text-secondary" aria-hidden="true">
      <slot name="icon" />
    </div>
    <div class="min-w-0">
      <div class="flex flex-wrap items-center gap-2">
        <h3 class="min-w-0 break-words text-sm font-semibold text-primary">{{ title }}</h3>
        <ZStatusBadge
          v-if="status || configure || loading || error"
          dot
          :type="active && !loading && !error ? 'success' : 'neutral'"
        >
          {{ configure ? '站点未启用' : loading ? '加载中' : error ? '加载失败' : status }}
        </ZStatusBadge>
      </div>
      <p
        v-if="description && !error && !loading"
        class="mt-1 break-words text-[13px] leading-5 text-secondary"
      >
        {{ description }}
      </p>
    </div>
    <div
      v-if="configure || $slots.default"
      class="zf-btn-row flex flex-wrap items-center gap-3 sm:col-start-3 sm:justify-end"
      :class="compact ? 'col-start-3' : 'col-start-2'"
    >
      <router-link
        v-if="configure"
        :to="configure"
        class="inline-flex items-center gap-1 text-sm text-zp hover:underline"
        :aria-label="'去配置' + title"
      >
        去配置<i-heroicons-chevron-right class="h-4 w-4" aria-hidden="true" />
      </router-link>
      <slot v-else />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  status?: string
  active?: boolean
  description?: string
  configure?: string
  loading?: boolean
  error?: boolean
  compact?: boolean
}>()
</script>
