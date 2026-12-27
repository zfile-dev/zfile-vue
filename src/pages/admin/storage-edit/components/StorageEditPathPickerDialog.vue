<template>
  <StorageFolderBrowserDialog
    v-model="visibleProxy"
    :title="title"
    :init-path="initPath"
    :physical-path="storageItem.type === 'local'"
    :load-folders="loadFolders"
    @confirm="(value) => emit('confirm', value)"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import StorageFolderBrowserDialog from '~/components/admin/storage/StorageFolderBrowserDialog.vue'
import type { StorageFolderItem } from '~/components/admin/storage/StorageFolderBrowserDialog.vue'
import { browseStoragePathByIdReq, browseStoragePathReq } from '~/api/admin/admin-storage'
import type { StorageItem } from '../types'

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    title?: string
    storageItem: StorageItem
    initPath?: string
  }>(),
  {
    title: '选择路径',
    initPath: '/',
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirm: [value: string]
}>()

const visibleProxy = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
})

const loadFolders = async (path: string): Promise<StorageFolderItem[]> => {
  const body = {
    type: props.storageItem.type,
    storageSourceAllParam: props.storageItem.storageSourceAllParam || {},
    path,
  }
  const res =
    props.storageItem.id && !props.storageItem.reauthorized
      ? await browseStoragePathByIdReq(props.storageItem.id, body)
      : await browseStoragePathReq(body)
  return res.data.map((item) => ({
    name: item.name,
    path: item.path,
    fullPath: item.fullPath,
  }))
}
</script>
