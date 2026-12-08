<template>
  <div
    class="zf-state"
    :class="noAvailableStorage || !compact ? 'zf-state--page' : 'zf-state--compact'"
    role="status"
    aria-live="polite"
  >
    <div class="zf-state__panel">
      <div class="zf-state__body" :class="{ 'zf-state__drop': dropzone }">
        <ZIllustration v-if="illustration" :name="illustration" :compact="compact" />
        <h3 class="zf-state__title" :class="{ 'mt-2': illustration }">{{ title }}</h3>
        <p v-if="dropzone" class="zf-state__desc">
          <span class="hidden sm:inline"
            >把{{ dropNoun }}拖到这里，或按<kbd class="zf-state__kbd">{{ pasteShortcut }}</kbd
            >粘贴上传</span
          >
          <span class="sm:hidden">点击上传{{ dropNoun }}，或新建文件夹</span>
        </p>
        <p v-else-if="description" class="zf-state__desc">{{ description }}</p>

        <ol v-if="steps.length" class="zf-state__steps">
          <li v-for="(step, index) in steps" :key="step.title" class="zf-state__step">
            <span class="zf-state__step-index">{{ index + 1 }}</span>
            <span class="zf-state__step-title">{{ step.title }}</span>
            <span class="zf-state__step-hint">{{ step.hint }}</span>
          </li>
        </ol>

        <div v-if="chips.length" class="zf-state__chips">
          <button
            v-for="chip in chips"
            :key="chip.key"
            type="button"
            class="zf-state__chip"
            @click="$emit('chip', chip.key)"
          >
            {{ chip.label }}
          </button>
        </div>

        <div v-if="ctaRoute" class="zf-state__actions">
          <router-link
            :to="ctaRoute"
            class="zf-state__btn zf-state__btn--primary no-underline"
            data-file-empty-cta
          >
            <component :is="actionIcons[ctaIcon]" v-if="ctaIcon" class="h-4 w-4" />
            <span>{{ ctaLabel }}</span>
          </router-link>
        </div>

        <div v-else-if="hasDropActions || actions.length" class="zf-state__actions">
          <el-button
            v-if="canUpload"
            size="large"
            type="primary"
            class="zf-state__btn zf-state__btn--primary"
            @click="$emit('upload')"
          >
            <i-heroicons-arrow-up-tray class="mr-1.5 h-4 w-4" />
            <span>{{ uploadLabel }}</span>
          </el-button>
          <el-button
            v-if="canNewFolder"
            size="large"
            class="zf-state__btn"
            :type="!canUpload ? 'primary' : undefined"
            :class="{ 'zf-state__btn--primary': !canUpload }"
            @click="$emit('newFolder')"
          >
            <i-heroicons-folder-plus class="mr-1.5 h-4 w-4" />
            <span>新建文件夹</span>
          </el-button>
          <el-button v-if="canNewFile" size="large" class="zf-state__btn" @click="$emit('newFile')">
            <i-heroicons-document-plus class="mr-1.5 h-4 w-4" />
            <span>新建文件</span>
          </el-button>
          <el-button
            v-for="action in actions"
            :key="action.key"
            size="large"
            :type="action.primary ? 'primary' : undefined"
            :text="action.ghost && !action.primary"
            class="zf-state__btn"
            :class="{
              'zf-state__btn--primary': action.primary,
              'zf-state__btn--ghost': action.ghost,
            }"
            @click="$emit('action', action.key)"
          >
            <component :is="actionIcons[action.icon]" v-if="action.icon" class="mr-1.5 h-4 w-4" />
            <span>{{ action.label }}</span>
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ZIllustrationName } from '~/types/illustration'
import ZIllustration from '~/components/ZIllustration.vue'
import ArrowRightEndOnRectangleIcon from '~icons/heroicons/arrow-right-end-on-rectangle'
import ArrowUturnLeftIcon from '~icons/heroicons/arrow-uturn-left'
import DocumentDuplicateIcon from '~icons/heroicons/document-duplicate'
import FolderOpenIcon from '~icons/heroicons/folder-open'
import PlusIcon from '~icons/heroicons/plus'
import XMarkIcon from '~icons/heroicons/x-mark'

export type FileEmptyActionIcon = 'back' | 'files' | 'folder' | 'login' | 'plus' | 'close'

export interface FileEmptyAction {
  key: string
  label: string
  icon?: FileEmptyActionIcon
  primary?: boolean
  ghost?: boolean
}

export interface FileEmptyStep {
  title: string
  hint: string
}

export interface FileEmptyChip {
  key: string
  label: string
}

const props = withDefaults(
  defineProps<{
    title: string
    description?: string
    illustration?: ZIllustrationName
    noAvailableStorage?: boolean
    compact?: boolean
    ctaLabel?: string
    ctaRoute?: string
    ctaIcon?: FileEmptyActionIcon
    canUpload?: boolean
    canNewFolder?: boolean
    canNewFile?: boolean
    uploadLabel?: string
    dropNoun?: string
    actions?: FileEmptyAction[]
    chips?: FileEmptyChip[]
    steps?: FileEmptyStep[]
  }>(),
  {
    description: '',
    illustration: undefined,
    noAvailableStorage: false,
    compact: false,
    ctaLabel: '',
    ctaRoute: '',
    ctaIcon: undefined,
    canUpload: false,
    canNewFolder: false,
    canNewFile: false,
    uploadLabel: '上传文件',
    dropNoun: '文件',
    actions: () => [],
    chips: () => [],
    steps: () => [],
  }
)

defineEmits<{
  upload: []
  newFolder: []
  newFile: []
  action: [key: string]
  chip: [key: string]
}>()

const actionIcons = {
  back: ArrowUturnLeftIcon,
  files: DocumentDuplicateIcon,
  folder: FolderOpenIcon,
  login: ArrowRightEndOnRectangleIcon,
  plus: PlusIcon,
  close: XMarkIcon,
}

const pasteShortcut =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ V' : 'Ctrl V'

const hasDropActions = computed(() => props.canUpload || props.canNewFolder || props.canNewFile)
const dropzone = computed(() => !props.ctaRoute && hasDropActions.value)
</script>
