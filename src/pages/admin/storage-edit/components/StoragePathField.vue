<template>
  <div class="storage-path-field">
    <el-input v-model="fieldValue" :placeholder="placeholder">
      <template v-if="showBrowse" #append>
        <el-button :icon="FolderOpenIcon" @click="openPicker">浏览</el-button>
      </template>
    </el-input>

    <StorageEditPathPickerDialog
      v-if="showBrowse"
      v-model="pickerVisible"
      :title="`选择${fieldName || '路径'}`"
      :storage-item="storageItem"
      :init-path="fieldValue || '/'"
      @confirm="onConfirm"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import FolderOpenIcon from '~icons/heroicons/folder-open'
import StorageEditPathPickerDialog from './StorageEditPathPickerDialog.vue'
import { isConnectionProbeUnsupported } from '../composables/useStorageTestConnection'
import type { StorageItem } from '../types'

const props = withDefaults(
  defineProps<{
    fieldKey: string
    fieldName?: string
    placeholder?: string
  }>(),
  {
    fieldName: '',
    placeholder: '请输入或点击「浏览」选择路径',
  }
)

const storageItem = defineModel<StorageItem>('storageItem', { required: true })

const fieldValue = computed<string>({
  get: () => {
    const param = storageItem.value.storageSourceAllParam as Record<string, any> | undefined
    return param?.[props.fieldKey] ?? ''
  },
  set: (value: string) => {
    const param = (storageItem.value.storageSourceAllParam || {}) as Record<string, any>
    param[props.fieldKey] = value
    storageItem.value.storageSourceAllParam = param as any
  },
})

const showBrowse = computed(
  () => !!storageItem.value.type && !isConnectionProbeUnsupported(storageItem.value.type)
)

const pickerVisible = ref(false)

const openPicker = () => {
  pickerVisible.value = true
}

const onConfirm = (value: string) => {
  fieldValue.value = value
}
</script>

<style scoped>
.storage-path-field {
  width: 100%;
}
</style>
