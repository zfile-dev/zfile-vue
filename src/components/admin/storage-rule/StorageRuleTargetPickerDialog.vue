<template>
  <StorageResourceBrowserDialog
    v-model="visibleProxy"
    v-model:root-path="rootPathProxy"
    :title="title"
    :init-path="initPath"
    :root-path-editable="rootPathEditable"
    :selection-mode="selectionMode"
    :load-resources="loadResources"
    :file-selectable="fileSelectable"
    :unselectable-file-hint="unselectableFileHint"
    @confirm="handleConfirm"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { browseStorageContentReq } from '~/api/admin/admin-storage'
import StorageResourceBrowserDialog from '~/components/admin/storage-rule/StorageResourceBrowserDialog.vue'
import type {
  StorageResourceBrowseResult,
  StorageResourceSelection,
  StorageResourceSelectionMode,
} from '~/components/admin/storage-rule/StorageResourceBrowserDialog.vue'

type PathCoordinate = 'VISIBLE' | 'STORAGE'

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    storageId: string | number
    title?: string
    initPath?: string
    rootPath?: string
    rootPathEditable?: boolean
    selectionMode?: StorageResourceSelectionMode
    pathCoordinate?: PathCoordinate
    fileSelectable?: (_name: string) => boolean
    unselectableFileHint?: string
  }>(),
  {
    title: '选择规则目标',
    initPath: '/',
    rootPath: '/',
    rootPathEditable: false,
    selectionMode: 'FOLDER_ONLY',
    pathCoordinate: 'VISIBLE',
    fileSelectable: undefined,
    unselectableFileHint: undefined,
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'update:rootPath': [value: string]
  confirm: [value: string, selection: StorageResourceSelection]
}>()

const visibleProxy = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
})

const rootPathProxy = computed({
  get: () => props.rootPath,
  set: (value: string) => emit('update:rootPath', value),
})

const loadResources = async (
  path: string,
  rootPath: string
): Promise<StorageResourceBrowseResult> => {
  const res: any = await browseStorageContentReq(props.storageId, {
    path,
    rootPath: props.rootPathEditable ? rootPath : '/',
    includeFiles: props.selectionMode !== 'FOLDER_ONLY',
  })
  const data = res?.data || {}
  return {
    visiblePath: data.visiblePath || '/',
    storagePath: data.storagePath || '/',
    truncated: Boolean(data.truncated),
    items: Array.isArray(data.items) ? data.items : [],
  }
}

const handleConfirm = (selection: StorageResourceSelection) => {
  emit(
    'confirm',
    props.pathCoordinate === 'STORAGE' ? selection.storageFullPath : selection.visibleFullPath,
    selection
  )
}
</script>
