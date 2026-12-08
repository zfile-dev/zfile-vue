<template>
  <div
    class="zf-path-picker__list relative min-h-0 overflow-hidden"
    :class="mobile ? 'flex-1' : 'h-[min(52vh,22rem)]'"
    :aria-busy="loading || skeletonVisible"
  >
    <Transition
      :css="transitionEnabled"
      :name="
        skeletonVisible
          ? 'zf-path-skeleton'
          : direction === 'forward'
            ? 'zf-path-forward'
            : 'zf-path-back'
      "
    >
      <div
        v-if="skeletonVisible"
        key="loading"
        class="absolute inset-0 overflow-hidden py-1"
        role="status"
      >
        <div
          v-for="index in 6"
          :key="index"
          class="flex animate-pulse items-center gap-3 px-2 motion-reduce:animate-none"
          :class="mobile ? 'h-14' : 'h-11'"
        >
          <div class="flex-none rounded-zf-sm bg-border" :class="mobile ? 'h-7 w-7' : 'h-6 w-6'" />
          <div class="h-3.5 rounded-zf-sm bg-border" :style="{ width: widths[index - 1] }" />
        </div>
        <span class="sr-only">正在加载目录</span>
      </div>
      <div
        v-else-if="displayed"
        :key="displayed.path"
        class="absolute inset-0 overflow-y-auto py-1"
        role="region"
        :aria-label="listLabel"
      >
        <div v-if="displayed.errorMessage" class="zf-state h-full min-h-48 justify-center">
          <ZIllustration name="error" compact />
          <p class="zf-state__desc mt-4 text-regular">{{ displayed.errorMessage }}</p>
          <el-button class="mt-3" :disabled="loading || disabled" @click="emit('retry')"
            >重试</el-button
          >
        </div>
        <div v-else-if="displayed.rows.length" class="space-y-1">
          <button
            v-for="row in displayed.rows"
            :key="row.key"
            type="button"
            class="zf-menu-option group gap-3 py-0 font-medium"
            :class="[
              mobile ? 'h-14 px-3' : 'h-11',
              row.selected ? 'bg-zp/10 text-zp' : '',
              row.disabled ? 'cursor-not-allowed text-placeholder opacity-60' : '',
            ]"
            :disabled="disabled || loading || row.disabled"
            :aria-label="
              row.type === 'FOLDER'
                ? `进入文件夹 ${row.name}${row.badge ? `，${row.badge}` : ''}${row.passwordProtected ? '，需要密码' : ''}`
                : `选择文件 ${row.name}${row.hint ? `，${row.hint}` : ''}`
            "
            :aria-pressed="row.type === 'FILE' ? Boolean(row.selected) : undefined"
            :data-file-type="row.type"
            :data-file-name="row.name"
            :data-path="row.path"
            @click="emit('row-click', row.key)"
          >
            <i-custom-file-type-folder
              v-if="row.type === 'FOLDER'"
              class="flex-none"
              :class="mobile ? 'h-8 w-8' : 'h-6 w-6'"
            />
            <i-heroicons-document v-else class="h-6 w-6 flex-none text-secondary" />
            <span class="min-w-0 flex-1 truncate" :title="row.name">{{ row.name }}</span>
            <ZStatusBadge
              v-if="row.badge"
              size="sm"
              :type="row.badgeType || 'primary'"
              class="flex-none"
            >
              {{ row.badge }}
            </ZStatusBadge>
            <span v-if="row.hint" class="flex-none text-xs font-normal">{{ row.hint }}</span>
            <i-heroicons-lock-closed
              v-if="row.type === 'FOLDER' && row.passwordProtected"
              class="h-4 w-4 flex-none text-warning"
              aria-hidden="true"
              title="此文件夹需要密码"
            />
            <i-lucide-chevron-right
              v-if="row.type === 'FOLDER'"
              class="h-4 w-4 flex-none text-placeholder transition-colors group-hover:text-zp"
            />
            <i-lucide-check v-else-if="row.selected" class="h-4 w-4 flex-none text-zp" />
          </button>
        </div>
        <div v-else class="zf-state h-full min-h-48 justify-center">
          <ZIllustration name="subfolder" />
          <p class="zf-state__title mt-2">{{ emptyTitle }}</p>
          <p class="zf-state__desc">{{ emptyDescription }}</p>
          <el-button
            v-if="canCreateFolder"
            size="large"
            class="zf-state__btn mt-3"
            :disabled="disabled || loading"
            @click="emit('create-folder')"
          >
            <i-lucide-folder-plus class="mr-1.5 h-4 w-4" />
            <span>新建文件夹</span>
          </el-button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import ZIllustration from '~/components/ZIllustration.vue'
import ZStatusBadge from '~/components/ZStatusBadge.vue'
import type { PathPickerDirection, PathPickerRow } from './types'

interface DisplayedPath {
  path: string
  rows: PathPickerRow[]
  errorMessage: string
}

const props = withDefaults(
  defineProps<{
    rows: PathPickerRow[]
    currentPath: string
    direction: PathPickerDirection
    loading: boolean
    visible: boolean
    disabled?: boolean
    canCreateFolder?: boolean
    mobile?: boolean
    listLabel?: string
    emptyTitle?: string
    emptyDescription?: string
    errorMessage?: string
  }>(),
  {
    disabled: false,
    canCreateFolder: false,
    mobile: false,
    listLabel: '文件夹列表',
    emptyTitle: '没有子文件夹',
    emptyDescription: '可以选择当前目录',
    errorMessage: '',
  }
)

const emit = defineEmits<{
  'row-click': [key: string]
  'create-folder': []
  retry: []
}>()

const widths = ['42%', '56%', '35%', '62%', '48%', '52%']
const snapshot = (): DisplayedPath => ({
  path: props.currentPath,
  rows: props.rows.map((row) => ({ ...row })),
  errorMessage: props.errorMessage,
})
const displayed = shallowRef<DisplayedPath | null>(props.loading ? null : snapshot())
const skeletonVisible = ref(false)
const transitionEnabled = ref(false)
let skeletonTimer: ReturnType<typeof setTimeout> | undefined

const clearSkeletonTimer = () => {
  if (skeletonTimer === undefined) return
  clearTimeout(skeletonTimer)
  skeletonTimer = undefined
}

const scheduleSkeleton = () => {
  clearSkeletonTimer()
  if (!props.visible || skeletonVisible.value) return
  transitionEnabled.value = false
  skeletonTimer = setTimeout(() => {
    skeletonTimer = undefined
    if (!props.visible || !props.loading) return
    transitionEnabled.value = true
    skeletonVisible.value = true
  }, 120)
}

watch(
  () => props.loading,
  (loading) => {
    if (loading) {
      scheduleSkeleton()
      return
    }
    clearSkeletonTimer()
    displayed.value = snapshot()
    skeletonVisible.value = false
  },
  { immediate: true }
)

watch(
  () => [props.rows, props.currentPath, props.errorMessage],
  () => {
    if (props.loading || !props.visible) return
    if (!skeletonVisible.value && displayed.value?.path !== props.currentPath) {
      transitionEnabled.value = false
    }
    displayed.value = snapshot()
  }
)

watch(
  () => props.visible,
  (visible, wasVisible) => {
    if (!visible) {
      clearSkeletonTimer()
      return
    }
    if (wasVisible) return
    displayed.value = props.loading ? null : snapshot()
    skeletonVisible.value = false
    transitionEnabled.value = false
    if (props.loading) scheduleSkeleton()
  },
  { immediate: true }
)

onBeforeUnmount(clearSkeletonTimer)
</script>

<style scoped>
.zf-path-skeleton-enter-active,
.zf-path-skeleton-leave-active {
  transition: opacity 180ms cubic-bezier(0.23, 1, 0.32, 1);
}

.zf-path-skeleton-enter-from,
.zf-path-skeleton-leave-to {
  opacity: 0;
}

.zf-path-forward-enter-active,
.zf-path-forward-leave-active,
.zf-path-back-enter-active,
.zf-path-back-leave-active {
  transition:
    transform 180ms cubic-bezier(0.77, 0, 0.175, 1),
    opacity 180ms cubic-bezier(0.23, 1, 0.32, 1);
}

.zf-path-forward-enter-from,
.zf-path-back-leave-to {
  transform: translateX(12px);
  opacity: 0;
}

.zf-path-forward-leave-to,
.zf-path-back-enter-from {
  transform: translateX(-12px);
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .zf-path-forward-enter-active,
  .zf-path-forward-leave-active,
  .zf-path-back-enter-active,
  .zf-path-back-leave-active {
    transition: opacity 180ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  .zf-path-forward-enter-from,
  .zf-path-forward-leave-to,
  .zf-path-back-enter-from,
  .zf-path-back-leave-to {
    transform: none;
  }
}
</style>
