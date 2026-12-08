<template>
  <div v-if="isShow" class="my-2 text-center">
    <el-tooltip placement="top">
      <template #content>
        <span
          >共 {{ allSize }} 个文件，已加载 {{ fileDataStore.loadFileSize }} 个，点击再加载
          {{ storageConfigStore.globalConfig.loadMoreSize }} 个</span
        >
      </template>
      <el-button type="primary" @click="loadMoreSize">加载更多</el-button>
    </el-tooltip>
  </div>
</template>

<script setup lang="ts">
import useFileDataStore from '~/stores/file-data'
import useStorageConfigStore from '~/stores/storage-config'

const fileDataStore = useFileDataStore()
const storageConfigStore = useStorageConfigStore()

const allSize = computed(() => {
  return fileDataStore.fileListSource[0]?.type === 'BACK'
    ? fileDataStore.fileListSource.length - 1
    : fileDataStore.fileListSource.length
})

const isShow = computed(() => {
  return allSize.value !== 0 && fileDataStore.loadFileSize < allSize.value
})

const loadMoreSize = () => {
  fileDataStore.updateLoadFileSize(
    fileDataStore.loadFileSize + storageConfigStore.globalConfig.loadMoreSize
  )
}
</script>
