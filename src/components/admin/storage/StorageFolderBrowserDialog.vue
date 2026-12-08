<template>
  <ResponsivePathPicker
    v-model="visibleProxy"
    :title="title"
    :current-path="currentPath"
    :physical-path="physicalPath"
    :rows="rows"
    :direction="direction"
    :list-loading="listLoading"
    :error-message="errorMessage"
    confirm-text="选择当前目录"
    @row-click="onEnterFolder"
    @path-click="onChangePath"
    @confirm="handleConfirm"
    @retry="refreshFolderList()"
  />
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import ResponsivePathPicker from '~/components/common/path-picker/ResponsivePathPicker.vue'
import type { PathPickerDirection, PathPickerRow } from '~/components/common/path-picker/types'
import { getErrorMessage } from '~/utils/http-error'

export interface StorageFolderItem {
  name: string
  path: string
  fullPath: string
}

export interface StorageFolderBadge {
  text: string
  type?: PathPickerRow['badgeType']
}

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    loadFolders: (_path: string) => Promise<StorageFolderItem[]>
    getRowBadge?: (_path: string) => StorageFolderBadge | null | undefined
    title?: string
    initPath?: string
    physicalPath?: boolean
  }>(),
  {
    getRowBadge: undefined,
    title: '选择文件夹',
    initPath: '/',
    physicalPath: false,
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirm: [value: string]
}>()

const toast = useToast()
const visibleProxy = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
})
const currentPath = ref('/')
const folderList = ref<StorageFolderItem[]>([])
const listLoading = ref(false)
const errorMessage = ref('')
const direction = ref<PathPickerDirection>('forward')
const rows = computed<PathPickerRow[]>(() =>
  folderList.value.map((item) => {
    const badge = props.getRowBadge?.(item.fullPath)
    return {
      key: item.fullPath,
      name: item.name,
      type: 'FOLDER',
      badge: badge?.text,
      badgeType: badge?.type,
    }
  })
)

let requestSeq = 0

const refreshFolderList = async () => {
  const seq = ++requestSeq
  const path = currentPath.value
  listLoading.value = true
  errorMessage.value = ''
  try {
    const folders = await props.loadFolders(path)
    if (seq !== requestSeq || !props.modelValue) return
    folderList.value = folders
  } catch (error) {
    if (seq !== requestSeq || !props.modelValue) return
    folderList.value = []
    errorMessage.value = getErrorMessage(error, '加载目录失败，请检查存储源是否可用')
    toast.error(errorMessage.value)
  } finally {
    if (seq === requestSeq) listLoading.value = false
  }
}

const onEnterFolder = (path: string) => {
  if (path === currentPath.value) return
  direction.value = 'forward'
  currentPath.value = path
  void refreshFolderList()
}

const onChangePath = (path: string) => {
  if (path === currentPath.value) return
  direction.value = 'back'
  currentPath.value = path
  void refreshFolderList()
}

const handleConfirm = () => {
  if (listLoading.value || errorMessage.value) return
  emit('confirm', currentPath.value)
  visibleProxy.value = false
}

watch(
  () => props.modelValue,
  (visible) => {
    if (!visible) {
      requestSeq++
      return
    }
    const isDrivePath = props.physicalPath && /^[a-zA-Z]:[\\/]/.test(props.initPath)
    currentPath.value = isDrivePath
      ? props.initPath.replace(/\\/g, '/')
      : props.initPath.startsWith('/')
        ? props.initPath
        : '/'
    direction.value = 'forward'
    folderList.value = []
    void refreshFolderList()
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  requestSeq++
})
</script>
