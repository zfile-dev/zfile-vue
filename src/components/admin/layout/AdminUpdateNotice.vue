<template>
  <Teleport to="body">
    <Transition name="admin-update-notice">
      <div
        v-if="visible && info"
        class="fixed right-4 top-4 z-40 w-[calc(100vw_-_2rem)] max-w-sm rounded-zf-lg border border-border bg-surface p-4 shadow-xl sm:right-6 sm:top-6"
        role="status"
        aria-live="polite"
      >
        <button
          type="button"
          class="zf-icon-btn zf-icon-btn--sm absolute right-3 top-3 text-placeholder"
          aria-label="关闭更新提醒"
          @click="emit('close')"
        >
          <i-heroicons-x-mark class="h-5 w-5" aria-hidden="true" />
        </button>

        <div class="flex gap-3 pr-7">
          <div class="zf-icon-tile zf-icon-tile--base zf-icon-tile--primary">
            <i-heroicons-arrow-up-circle-solid class="h-6 w-6" />
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-semibold text-primary">发现新版本</span>
              <el-tag type="danger" effect="dark" size="small" round>
                {{ info.latestVersion }}
              </el-tag>
            </div>
            <p class="mt-1 line-clamp-2 text-sm leading-5 text-secondary">
              {{ info.summary || '新版本已经发布，点击查看详细更新内容。' }}
            </p>
            <div v-if="proItemCount" class="mt-2 flex items-center gap-1.5 text-xs text-secondary">
              <i-heroicons-lock-closed-solid class="h-3.5 w-3.5 text-placeholder" />
              包含 {{ proItemCount }} 项 Pro 更新
            </div>
          </div>
        </div>

        <div class="mt-4 flex items-center justify-end gap-2">
          <el-button size="small" @click="emit('dismiss')">不再提醒</el-button>
          <el-button size="small" type="primary" @click="emit('view')">查看更新</el-button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import type { UpdateCheckResult } from '~/api/admin/admin-update'

const props = defineProps<{
  visible: boolean
  info: UpdateCheckResult | null
}>()

const emit = defineEmits<{
  (_e: 'view'): void
  (_e: 'dismiss'): void
  (_e: 'close'): void
}>()

const { isProEdition } = useEdition()
const proItemCount = computed(() => {
  if (!isProEdition) return 0
  return (props.info?.sections || []).reduce((total, section) => {
    return total + (section.proItems?.length || 0)
  }, 0)
})
</script>

<style scoped>
.admin-update-notice-enter-active,
.admin-update-notice-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.admin-update-notice-enter-from,
.admin-update-notice-leave-to {
  opacity: 0;
  transform: translateY(-0.75rem);
}
</style>
