<template>
  <ZDialog
    v-if="!isMobile"
    :model-value="modelValue"
    :title="title"
    :before-close="guardDialogClose"
    :close-on-click-modal="true"
    :width="width"
    size="sm"
    append-to-body
    dialog-class="zf-dialog-max-h-80"
    @update:model-value="emit('update:modelValue', $event)"
    @close="emit('close', $event)"
    @closed="emit('closed')"
  >
    <template #header>
      <div class="flex min-w-0 flex-col gap-0.5">
        <span class="text-lg font-semibold leading-6 text-primary">{{ title }}</span>
        <span v-if="context" class="truncate text-xs font-normal text-secondary">{{
          context
        }}</span>
      </div>
    </template>

    <slot name="intro" />

    <div class="flex min-w-0 items-center gap-1 border-b border-border-light pb-3">
      <button
        type="button"
        class="zf-icon-btn zf-icon-btn--md"
        :disabled="currentPath === '/' || confirmLoading"
        aria-label="返回上一级"
        @click="goUp"
      >
        <i-lucide-chevron-left class="h-4 w-4" />
      </button>
      <div class="min-w-0 flex-1">
        <Breadcrumb :items="breadcrumbs" size="sm" @breadcrumb-click="goTo($event.href)" />
      </div>
      <button
        v-if="canCreateFolder"
        type="button"
        class="zf-icon-btn zf-icon-btn--md text-zp hover:bg-zp/10 hover:text-zp"
        :disabled="listLoading || confirmLoading || Boolean(errorMessage)"
        aria-label="新建文件夹"
        title="新建文件夹"
        @click="emit('create-folder')"
      >
        <i-lucide-folder-plus class="h-4 w-4" />
      </button>
    </div>

    <slot name="details" />
    <PathPickerList
      :rows="rows"
      :current-path="currentPath"
      :direction="direction"
      :loading="listLoading"
      :visible="modelValue"
      :disabled="confirmLoading"
      :can-create-folder="canCreateFolder && !errorMessage"
      :empty-title="emptyTitle"
      :empty-description="emptyDescription"
      :error-message="errorMessage"
      :list-label="listLabel"
      @row-click="emit('row-click', $event)"
      @create-folder="emit('create-folder')"
      @retry="emit('retry')"
    />

    <template #footer>
      <div class="flex w-full min-w-0 items-center justify-between gap-3">
        <div class="min-w-0 truncate text-left text-xs text-secondary">
          <slot name="summary">当前：{{ formatPathForDisplay(currentPath) }}</slot>
        </div>
        <div class="flex flex-none items-center gap-2">
          <el-button :disabled="confirmLoading" @click="cancel">
            <i-heroicons-x-mark class="mr-1 h-4 w-4" />
            取消
          </el-button>
          <el-button
            type="primary"
            :data-testid="confirmTestId"
            :loading="confirmLoading"
            :disabled="listLoading || confirmDisabled || Boolean(errorMessage)"
            @click="emit('confirm')"
          >
            <i-heroicons-arrow-right class="mr-1 h-4 w-4" />
            {{ confirmText }}
          </el-button>
        </div>
      </div>
    </template>
  </ZDialog>

  <ZDrawer
    v-else
    :model-value="modelValue"
    :title="title"
    :before-close="guardDrawerClose"
    :close-on-click-modal="true"
    variant="sheet"
    layout="flush"
    size="min(85dvh, 40rem)"
    :show-header="false"
    append-to-body
    class="zf-path-picker__drawer"
    @update:model-value="onDrawerUpdate"
    @closed="emit('closed')"
  >
    <div class="flex h-full flex-col overflow-hidden">
      <div class="flex flex-none items-center gap-2 px-3 pb-2 pt-3">
        <button
          type="button"
          class="zf-icon-btn zf-icon-btn--lg"
          :disabled="currentPath === '/' || confirmLoading"
          aria-label="返回上一级"
          @click="goUp"
        >
          <i-lucide-chevron-left class="h-5 w-5" />
        </button>
        <div class="min-w-0 flex-1">
          <p class="truncate text-xs text-placeholder">{{ title }}</p>
          <p class="truncate text-base font-semibold text-primary">{{ currentName }}</p>
          <p class="truncate text-xs text-secondary" :title="formatPathForDisplay(currentPath)">
            {{ parentLabel }}
          </p>
        </div>
        <button
          type="button"
          class="zf-icon-btn zf-icon-btn--lg"
          :disabled="confirmLoading"
          aria-label="关闭"
          @click="close"
        >
          <i-heroicons-x-mark class="h-5 w-5" />
        </button>
      </div>

      <div v-if="context" class="truncate px-4 pb-2 text-xs text-secondary" :title="context">
        {{ context }}
      </div>
      <div class="px-4"><slot name="intro" /></div>
      <div class="px-4"><slot name="details" /></div>

      <PathPickerList
        mobile
        :rows="rows"
        :current-path="currentPath"
        :direction="direction"
        :loading="listLoading"
        :visible="modelValue"
        :disabled="confirmLoading"
        :can-create-folder="canCreateFolder && !errorMessage"
        :empty-title="emptyTitle"
        :empty-description="emptyDescription"
        :error-message="errorMessage"
        :list-label="listLabel"
        @row-click="emit('row-click', $event)"
        @create-folder="emit('create-folder')"
        @retry="emit('retry')"
      />

      <div class="pb-safe-3 flex-none border-t border-border-light px-4 pt-3">
        <div class="mb-3 min-w-0 truncate text-xs text-secondary">
          <slot name="summary">当前：{{ formatPathForDisplay(currentPath) }}</slot>
        </div>
        <div class="flex items-center gap-3">
          <el-button
            v-if="canCreateFolder"
            class="h-11 flex-none rounded-zf-md px-4"
            :disabled="listLoading || confirmLoading || Boolean(errorMessage)"
            @click="emit('create-folder')"
          >
            <i-lucide-folder-plus class="mr-1.5 h-4 w-4" aria-hidden="true" />
            新建文件夹
          </el-button>
          <el-button
            type="primary"
            class="!ml-0 h-11 min-w-0 flex-1 rounded-zf-md"
            :data-testid="confirmTestId"
            :loading="confirmLoading"
            :disabled="listLoading || confirmDisabled || Boolean(errorMessage)"
            @click="emit('confirm')"
          >
            {{ confirmText }}
          </el-button>
        </div>
      </div>
    </div>
  </ZDrawer>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { registerDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import ZDrawer from '~/components/common/dialog/ZDrawer.vue'
import { concatPath, formatPathForDisplay, getPathBaseName } from '~/utils'
import { isMobile } from '~/utils/models/window'
import type { DialogCloseType } from '~/components/common/dialog/types'
import PathPickerList from './PathPickerList.vue'
import type { PathPickerDirection, PathPickerRow } from './types'

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    title: string
    currentPath: string
    physicalPath?: boolean
    rows: PathPickerRow[]
    listLoading: boolean
    confirmText: string
    direction?: PathPickerDirection
    confirmLoading?: boolean
    confirmDisabled?: boolean
    canCreateFolder?: boolean
    context?: string
    errorMessage?: string
    emptyTitle?: string
    emptyDescription?: string
    listLabel?: string
    width?: string
    confirmTestId?: string
  }>(),
  {
    direction: 'forward',
    physicalPath: false,
    confirmLoading: false,
    confirmDisabled: false,
    canCreateFolder: false,
    context: '',
    errorMessage: '',
    emptyTitle: '没有子文件夹',
    emptyDescription: '可以直接选择当前目录',
    listLabel: '文件夹列表',
    width: undefined,
    confirmTestId: 'path-picker-confirm',
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  close: [type: DialogCloseType]
  closed: []
  'row-click': [key: string]
  'path-click': [path: string]
  'create-folder': []
  confirm: []
  retry: []
}>()

const segments = computed(() => props.currentPath.split('/').filter(Boolean))
const isDrivePath = computed(() => props.physicalPath && /^[a-zA-Z]:\//.test(props.currentPath))
const segmentPath = (count: number) => {
  const path = segments.value.slice(0, count).join('/')
  return isDrivePath.value ? (count === 1 ? `${path}/` : path) : concatPath('/', path)
}
const breadcrumbs = computed(() => [
  { name: '根目录', href: '/', disable: props.currentPath === '/' },
  ...segments.value.map((segment, index) => ({
    name: segment,
    href: segmentPath(index + 1),
    disable: index === segments.value.length - 1,
  })),
])
const currentName = computed(() => getPathBaseName(props.currentPath))
const parentLabel = computed(() =>
  segments.value.length > 1 ? segments.value.slice(0, -1).join(' / ') : '根目录'
)

const goTo = (path: string) => {
  if (!props.confirmLoading && path !== props.currentPath) emit('path-click', path)
}

const goUp = () => {
  if (props.currentPath === '/' || props.confirmLoading) return
  const parent = segments.value.slice(0, -1)
  emit('path-click', parent.length ? segmentPath(parent.length) : '/')
}

const guardDialogClose = (done: () => void) => {
  if (!props.confirmLoading) done()
}

const guardDrawerClose = (done: (_cancel?: boolean) => void) => {
  if (!props.confirmLoading) done()
}

const cancel = () => {
  if (props.confirmLoading) return
  emit('close', 'cancel')
  emit('update:modelValue', false)
}

const close = () => {
  if (props.confirmLoading) return
  emit('close', 'close')
  emit('update:modelValue', false)
}

const onDrawerUpdate = (visible: boolean) => {
  if (!visible) close()
  else emit('update:modelValue', true)
}

const pathHistory = ref<string[]>([])
const pathBackEntries: (() => void)[] = []
const goBackInHistory = () => {
  const previous = pathHistory.value.at(-1)
  if (previous !== undefined) goTo(previous)
}

watch(
  () => props.currentPath,
  (path, oldPath) => {
    if (!props.modelValue || !isMobile.value || oldPath === undefined || path === oldPath) return
    if (pathHistory.value.at(-1) === path) pathHistory.value = pathHistory.value.slice(0, -1)
    else pathHistory.value = [...pathHistory.value, oldPath]
  }
)
watch(
  () => props.modelValue && isMobile.value,
  (active) => {
    if (!active) pathHistory.value = []
  }
)
watch(
  () => (props.modelValue && isMobile.value ? pathHistory.value.length : 0),
  (depth) => {
    while (pathBackEntries.length > depth) pathBackEntries.pop()!()
    while (pathBackEntries.length < depth)
      pathBackEntries.push(registerDialogBackClose(goBackInHistory))
  },
  { flush: 'sync' }
)
onBeforeUnmount(() => {
  while (pathBackEntries.length) pathBackEntries.pop()!()
})
</script>
