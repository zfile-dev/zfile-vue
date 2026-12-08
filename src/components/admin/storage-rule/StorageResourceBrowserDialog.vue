<template>
  <ResponsivePathPicker
    v-model="visibleProxy"
    :title="title"
    :current-path="currentPath"
    :rows="rows"
    :direction="direction"
    :list-loading="listLoading"
    :confirm-disabled="loadFailed || (fileOnly && !selectedItem)"
    :error-message="errorMessage"
    :confirm-text="confirmText"
    :empty-title="emptyTitle"
    :empty-description="emptyDescription"
    list-label="存储源资源列表"
    confirm-test-id="storage-resource-picker-confirm"
    @row-click="onClickItem"
    @path-click="onChangePath"
    @confirm="handleConfirm"
    @retry="refreshResourceList()"
  >
    <template #intro>
      <div
        v-if="rootPathEditable"
        class="mb-3 rounded-zf-md border border-border-light bg-zf-tile p-3"
      >
        <label class="mb-1.5 block text-xs font-medium text-secondary">模拟用户根路径</label>
        <el-input
          v-model="rootPathInput"
          placeholder="例如：/users/alice"
          @keyup.enter="applyRootPath"
        >
          <template #append>
            <el-button :icon="ArrowPathIcon" aria-label="应用用户根路径" @click="applyRootPath">
              应用
            </el-button>
          </template>
        </el-input>
        <p class="mt-1.5 text-xs text-placeholder">
          浏览真实目录时会叠加此路径；选择结果同时保留用户可见和存储源内路径。
        </p>
      </div>
    </template>

    <template #details>
      <div class="my-2 flex flex-wrap gap-2 text-xs">
        <span class="min-w-0 break-all rounded-zf-sm bg-zf-tile px-2 py-1 text-secondary">
          可见路径：{{ formatPathForDisplay(currentPath) }}
        </span>
        <span
          v-if="currentResult.storagePath !== currentResult.visiblePath"
          class="min-w-0 break-all rounded-zf-sm bg-zf-tile px-2 py-1 text-secondary"
        >
          存储源内：{{
            listLoading
              ? '正在读取'
              : loadFailed
                ? '读取失败'
                : formatPathForDisplay(currentResult.storagePath)
          }}
        </span>
      </div>
      <p
        v-if="!listLoading && currentResult.truncated"
        class="mb-2 flex items-center justify-center gap-1.5 text-xs leading-5 text-secondary"
      >
        <i-heroicons-exclamation-triangle
          class="h-3.5 w-3.5 shrink-0 text-warning"
          aria-hidden="true"
        />
        当前目录超过 500 项，仅展示前 500 项
      </p>
    </template>

    <template #summary>
      {{ selectionSummary }}
    </template>
  </ResponsivePathPicker>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { formatPathForDisplay, getParentPath } from '~/utils'
import { getErrorCode, getErrorMessage } from '~/utils/http-error'
import ResponsivePathPicker from '~/components/common/path-picker/ResponsivePathPicker.vue'
import type { PathPickerDirection, PathPickerRow } from '~/components/common/path-picker/types'
import { normalizeFolderPath } from '~/composables/admin/storage/storage-rule-match-mode'
import ArrowPathIcon from '~icons/heroicons/arrow-path'

export type StorageResourceType = 'FILE' | 'FOLDER'
export type StorageResourceSelectionMode = 'FOLDER_ONLY' | 'FILE_OR_FOLDER' | 'FILE_ONLY'

export interface StorageResourceItem {
  name: string
  type: StorageResourceType
  visibleFullPath: string
  storageFullPath: string
}

export interface StorageResourceBrowseResult {
  visiblePath: string
  storagePath: string
  truncated: boolean
  items: StorageResourceItem[]
}

export interface StorageResourceSelection {
  type: StorageResourceType
  visibleFullPath: string
  storageFullPath: string
}

interface LoadResourceOptions {
  fallbackToParent?: boolean
}

const emptyResult = (): StorageResourceBrowseResult => ({
  visiblePath: '/',
  storagePath: '/',
  truncated: false,
  items: [],
})

const toast = useToast()

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    loadResources: (_path: string, _rootPath: string) => Promise<StorageResourceBrowseResult>
    title?: string
    initPath?: string
    rootPath?: string
    rootPathEditable?: boolean
    selectionMode?: StorageResourceSelectionMode
    fileSelectable?: (_name: string) => boolean
    unselectableFileHint?: string
  }>(),
  {
    title: '选择资源',
    initPath: '/',
    rootPath: '/',
    rootPathEditable: false,
    selectionMode: 'FOLDER_ONLY',
    fileSelectable: undefined,
    unselectableFileHint: '不可选',
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'update:rootPath': [value: string]
  confirm: [selection: StorageResourceSelection]
}>()

const visibleProxy = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
})

const currentPath = ref('/')
const rootPathInput = ref('/')
const currentResult = ref<StorageResourceBrowseResult>(emptyResult())
const selectedItem = ref<StorageResourceItem>()
const listLoading = ref(false)
const loadFailed = ref(false)
const errorMessage = ref('')
const direction = ref<PathPickerDirection>('forward')
let requestSeq = 0

const isUnselectableFile = (item: StorageResourceItem) =>
  item.type === 'FILE' && !!props.fileSelectable && !props.fileSelectable(item.name)

const rows = computed<PathPickerRow[]>(() =>
  currentResult.value.items.map((item) => {
    const unselectable = isUnselectableFile(item)
    return {
      key: `${item.type}:${item.storageFullPath}`,
      name: item.name,
      type: item.type,
      selected: item.type === 'FILE' && isSelected(item),
      path: item.visibleFullPath,
      disabled: unselectable,
      hint: unselectable ? props.unselectableFileHint : undefined,
    }
  })
)

const currentDirectorySelection = computed<StorageResourceSelection>(() => ({
  type: 'FOLDER',
  visibleFullPath: currentResult.value.visiblePath,
  storageFullPath: currentResult.value.storagePath,
}))

const fileOnly = computed(() => props.selectionMode === 'FILE_ONLY')

const selectionSummary = computed(() => {
  if (selectedItem.value) {
    return `已选择文件：${selectedItem.value.name}`
  }
  if (fileOnly.value) {
    return '请选择一个文件'
  }
  return `当前目录：${formatPathForDisplay(currentPath.value)}`
})

const confirmText = computed(() =>
  selectedItem.value || fileOnly.value ? '选择此文件' : '选择当前目录'
)
const emptyTitle = computed(() =>
  props.selectionMode === 'FOLDER_ONLY' ? '没有子文件夹' : '当前目录为空'
)
const emptyDescription = computed(() =>
  fileOnly.value ? '返回上级目录继续浏览' : '可直接选择当前目录，或返回上级目录继续浏览'
)

const isMissingPathError = (error: unknown) => {
  const code = getErrorCode(error)
  return code === '41004' || code === '41026'
}

const refreshResourceList = async (options: LoadResourceOptions = {}) => {
  const currentSeq = ++requestSeq
  const requestedPath = currentPath.value
  let browsePath = requestedPath
  let fallbackApplied = false
  listLoading.value = true
  loadFailed.value = false
  errorMessage.value = ''
  selectedItem.value = undefined

  try {
    while (true) {
      try {
        const result = await props.loadResources(browsePath, rootPathInput.value)
        if (currentSeq !== requestSeq) return
        currentResult.value = result
        currentPath.value = result.visiblePath
        if (fallbackApplied) direction.value = 'back'

        if (fallbackApplied) {
          const matchingFile = result.items.find(
            (item) =>
              item.type === 'FILE' &&
              item.visibleFullPath === requestedPath &&
              !isUnselectableFile(item)
          )
          if (props.selectionMode !== 'FOLDER_ONLY' && matchingFile) {
            selectedItem.value = matchingFile
          } else {
            toast.warning(
              `原目标无法作为目录浏览，已定位到 ${formatPathForDisplay(result.visiblePath)}`
            )
          }
        }
        return
      } catch (error: unknown) {
        if (options.fallbackToParent && browsePath !== '/' && isMissingPathError(error)) {
          browsePath = getParentPath(browsePath)
          fallbackApplied = true
          continue
        }

        if (currentSeq !== requestSeq) return
        errorMessage.value = getErrorMessage(error, '加载目录失败，请检查存储源是否可用')
        toast.error(errorMessage.value)
        loadFailed.value = true
        currentResult.value = {
          visiblePath: currentPath.value,
          storagePath: currentResult.value.storagePath,
          truncated: false,
          items: [],
        }
        return
      }
    }
  } finally {
    if (currentSeq === requestSeq) {
      listLoading.value = false
    }
  }
}

const onClickItem = (key: string) => {
  const item = currentResult.value.items.find(
    (candidate) => `${candidate.type}:${candidate.storageFullPath}` === key
  )
  if (!item || listLoading.value || loadFailed.value || isUnselectableFile(item)) return
  if (item.type === 'FOLDER') {
    direction.value = 'forward'
    currentPath.value = item.visibleFullPath
    void refreshResourceList()
    return
  }
  if (props.selectionMode !== 'FOLDER_ONLY') {
    selectedItem.value = item
  }
}

const isSelected = (item: StorageResourceItem) =>
  selectedItem.value?.storageFullPath === item.storageFullPath

const onChangePath = (path: string) => {
  if (path === currentPath.value) return
  direction.value = 'back'
  currentPath.value = path
  void refreshResourceList()
}

const applyRootPath = () => {
  rootPathInput.value = normalizeFolderPath(rootPathInput.value)
  emit('update:rootPath', rootPathInput.value)
  currentPath.value = '/'
  direction.value = 'back'
  void refreshResourceList({ fallbackToParent: true })
}

const handleConfirm = () => {
  if (listLoading.value || loadFailed.value || (fileOnly.value && !selectedItem.value)) return
  emit('confirm', selectedItem.value || currentDirectorySelection.value)
  visibleProxy.value = false
}

watch(
  () => props.modelValue,
  (visible) => {
    if (!visible) {
      requestSeq++
      return
    }
    currentPath.value = normalizeFolderPath(props.initPath)
    rootPathInput.value = normalizeFolderPath(props.rootPath)
    currentResult.value = emptyResult()
    selectedItem.value = undefined
    loadFailed.value = false
    errorMessage.value = ''
    direction.value = 'forward'
    void refreshResourceList({ fallbackToParent: true })
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  requestSeq++
})
</script>
