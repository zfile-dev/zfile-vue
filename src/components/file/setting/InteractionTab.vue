<template>
  <div class="zf-file-preference__panel">
    <section class="zf-file-preference__section">
      <h2 class="zf-file-preference__heading">操作习惯</h2>
      <fieldset
        v-for="field in interactionFields"
        :key="field.key"
        class="zf-file-preference__field"
      >
        <legend class="zf-file-preference__legend">
          <span class="flex items-center gap-2">
            <component :is="field.icon" class="h-4 w-4 text-secondary" aria-hidden="true" />{{
              field.label
            }}
          </span>
          <span class="shrink-0 text-xs text-secondary">系统：{{ field.defaultLabel }}</span>
        </legend>
        <div
          class="zf-file-preference__choices"
          :class="{ 'zf-file-preference__choices--menu': field.key === 'actionMode' }"
        >
          <label
            v-for="option in field.options"
            :key="String(option.value)"
            class="min-w-0 cursor-pointer"
          >
            <input
              type="radio"
              :name="`${id}-${field.key}`"
              :value="option.value"
              :checked="(interactionOverride[field.key] ?? null) === option.value"
              class="peer sr-only"
              :data-testid="`preference-${field.key}-${option.value === null ? 'system' : option.value}`"
              @change="onOverrideChange(field.key, option.value)"
            />
            <span class="zf-file-preference__choice">{{ option.label }}</span>
          </label>
        </div>
      </fieldset>
      <div v-if="interactionEffective.actionMode === 'both'" class="zf-file-preference__row mt-2">
        <div class="zf-file-preference__info">
          <span class="zf-file-preference__label">菜单打开时隐藏操作条</span>
        </div>
        <el-switch
          v-model="hideToolbarWhenContextMenuOpen"
          aria-label="菜单打开时隐藏操作条"
          data-testid="preference-hide-toolbar"
        />
      </div>
    </section>
    <section class="zf-file-preference__section">
      <h2 class="zf-file-preference__heading">图片预览</h2>
      <fieldset class="zf-file-preference__field">
        <legend class="zf-file-preference__legend">
          <span class="flex items-center gap-2"
            ><i-heroicons-photo
              class="h-4 w-4 text-secondary"
              aria-hidden="true"
            />图片双击预览范围</span
          >
        </legend>
        <div class="zf-file-preference__choices">
          <label
            v-for="option in imageModeOptions"
            :key="option.value"
            class="min-w-0 cursor-pointer"
          >
            <input
              v-model="zfileSettingCache.imagePreview.mode"
              type="radio"
              :name="`${id}-image-mode`"
              :value="option.value"
              class="peer sr-only"
              :data-testid="`preference-image-mode-${option.value}`"
            />
            <span class="zf-file-preference__choice">{{ option.label }}</span>
          </label>
        </div>
      </fieldset>
      <fieldset class="zf-file-preference__field">
        <legend class="zf-file-preference__legend">
          <span class="flex items-center gap-2"
            ><Squares2x2Icon
              class="h-4 w-4 text-secondary"
              aria-hidden="true"
            />预览底部图片列表</span
          >
        </legend>
        <div class="zf-file-preference__choices">
          <label
            v-for="option in thumbnailOptions"
            :key="option.value"
            class="min-w-0 cursor-pointer"
          >
            <input
              v-model="zfileSettingCache.imagePreview.thumbnailDefault"
              type="radio"
              :name="`${id}-thumbnail-default`"
              :value="option.value"
              class="peer sr-only"
              :data-testid="`preference-preview-list-${option.value}`"
            />
            <span class="zf-file-preference__choice">{{ option.label }}</span>
          </label>
        </div>
        <p
          v-if="zfileSettingCache.imagePreview.thumbnailDefault === 'remember'"
          class="mt-2 text-xs text-secondary"
        >
          上次状态：{{ zfileSettingCache.imagePreview.thumbnailLastState ? '展开' : '收起' }}
        </p>
      </fieldset>
    </section>
    <section class="zf-file-preference__section">
      <h2 class="zf-file-preference__heading">播放</h2>
      <div class="zf-file-preference__row">
        <i-heroicons-musical-note class="h-5 w-5 shrink-0 text-secondary" aria-hidden="true" />
        <div class="zf-file-preference__info">
          <span class="zf-file-preference__label">解析音频元信息</span>
          <span class="zf-file-preference__description">自动读取标题、艺术家和封面</span>
        </div>
        <el-switch
          v-model="zfileSettingCache.audio.parseMetadata"
          aria-label="解析音频元信息"
          data-testid="preference-audio-metadata"
        />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, useId, type Component } from 'vue'
import { isMobile, touchNavigation } from '~/utils/models/window'
import useSetting from '~/composables/header/useSetting'
import useFileInteractionConfig from '~/composables/file/useFileInteractionConfig'
import EyeIcon from '~icons/heroicons/eye'
import DocumentTextIcon from '~icons/heroicons/document-text'
import FolderOpenIcon from '~icons/heroicons/folder-open'
import CursorArrowRaysIcon from '~icons/heroicons/cursor-arrow-rays'
import Squares2x2Icon from '~icons/heroicons/squares-2x2'

type InteractionKey = 'previewMode' | 'fileClickMode' | 'folderClickMode' | 'actionMode'
interface InteractionField {
  key: InteractionKey
  label: string
  icon: Component
  defaultLabel: string
  options: { value: string | null; label: string }[]
}
const id = useId()
const { zfileSettingCache } = useSetting()
const {
  system: interactionSystem,
  override: interactionOverride,
  effective: interactionEffective,
  hideToolbarWhenContextMenuOpen,
  setOverride: setInteractionOverride,
  clearOverride: clearInteractionOverride,
} = useFileInteractionConfig()
const contextMenuLabel = computed(() =>
  isMobile.value || touchNavigation.value ? '操作菜单' : '右键菜单'
)
const formatFileClickMode = (mode: string | null) => (mode === 'click' ? '单击' : '双击')
const formatActionMode = (mode: string | null) => {
  if (mode === 'toolbar') return '悬浮操作条'
  if (mode === 'both') return '全部启用'
  return contextMenuLabel.value
}
const interactionFields = computed<InteractionField[]>(() => [
  {
    key: 'fileClickMode',
    label: '文件打开方式',
    icon: DocumentTextIcon,
    defaultLabel: formatFileClickMode(interactionSystem.value.fileClickMode),
    options: [
      { value: null, label: '跟随系统' },
      { value: 'click', label: '单击打开' },
      { value: 'dbclick', label: '双击打开' },
    ],
  },
  {
    key: 'folderClickMode',
    label: '文件夹进入方式',
    icon: FolderOpenIcon,
    defaultLabel: formatFileClickMode(interactionSystem.value.folderClickMode),
    options: [
      { value: null, label: '跟随系统' },
      { value: 'click', label: '单击进入' },
      { value: 'dbclick', label: '双击进入' },
    ],
  },
  {
    key: 'previewMode',
    label: '文件预览方式',
    icon: EyeIcon,
    defaultLabel: interactionSystem.value.previewMode === 'page' ? '独立页面' : '弹窗',
    options: [
      { value: null, label: '跟随系统' },
      { value: 'dialog', label: '弹窗' },
      { value: 'page', label: '独立页面' },
    ],
  },
  {
    key: 'actionMode',
    label: '操作菜单',
    icon: CursorArrowRaysIcon,
    defaultLabel: formatActionMode(interactionSystem.value.actionMode),
    options: [
      { value: null, label: '跟随系统' },
      { value: 'context', label: contextMenuLabel.value },
      { value: 'toolbar', label: '悬浮操作条' },
      { value: 'both', label: '全部启用' },
    ],
  },
])
const imageModeOptions = [
  { value: 'full', label: '当前目录全部图片' },
  { value: 'only', label: '仅当前图片' },
]
const thumbnailOptions = [
  { value: 'expand', label: '默认展开' },
  { value: 'collapse', label: '默认收起' },
  { value: 'remember', label: '记住上次' },
]
const onOverrideChange = (key: InteractionKey, value: string | null) => {
  if (value === null) clearInteractionOverride(key)
  else setInteractionOverride(key, value)
}
</script>

<style lang="scss" scoped>
@use './setting-shared.scss' as *;

.zf-file-preference {
  &__field {
    @apply m-0 min-w-0 border-0 p-0;
  }
  &__field + &__field {
    @apply mt-6;
  }
  &__legend {
    @apply mb-3 flex w-full items-center justify-between gap-3 p-0 text-sm text-regular;
  }
  &__choices {
    @apply flex gap-1 rounded-zf-md bg-page p-1;
    > label {
      @apply flex-1;
    }
  }
  &__choice {
    @apply flex min-h-10 items-center justify-center rounded-zf-sm px-1 py-2 text-center text-xs text-secondary transition-colors duration-150;
    .peer:checked + & {
      @apply bg-surface font-medium text-zp shadow-sm;
    }
    .peer:focus-visible + & {
      @apply outline outline-2 outline-offset-2 outline-zp;
    }
  }
  &__choices--menu {
    @apply grid grid-cols-2 gap-2 bg-transparent p-0;
    .zf-file-preference__choice {
      @apply border border-border bg-surface;
    }
    .peer:checked + .zf-file-preference__choice {
      @apply border-zp bg-zp/5 text-zp shadow-none;
    }
  }
}
@media (prefers-reduced-motion: reduce) {
  .zf-file-preference__choice {
    transition: none;
    transform: none;
  }
}
</style>
