<template>
  <FileBatchFooter
    v-if="showFooter"
    :total="total"
    :loaded="fileDataStore.loadFileSize"
    :batch-size="storageConfigStore.globalConfig.loadMoreSize"
    :auto-load-more="storageConfigStore.globalConfig.autoLoadMore && !loading"
    :viewport="viewport"
    @load="fileDataStore.updateLoadFileSize(fileDataStore.loadFileSize + $event)"
  />
</template>

<script setup lang="ts">
import FileBatchFooter from '~/components/file/FileBatchFooter.vue'
import useFileLoading from '~/composables/file/useFileLoading'
import useFileDataStore from '~/stores/file-data'
import useStorageConfigStore from '~/stores/storage-config'

defineProps<{ viewport?: HTMLElement | null }>()
const { loading } = useFileLoading()
const fileDataStore = useFileDataStore()
const storageConfigStore = useStorageConfigStore()

const total = computed(() => {
  const files = fileDataStore.fileListSource
  return files[0]?.type === 'BACK' ? files.length - 1 : files.length
})
const showFooter = computed(
  () =>
    total.value > 0 &&
    fileDataStore.loadFileSize >= 0 &&
    (fileDataStore.loadFileSize < total.value || fileDataStore.hasLoadedMore)
)
</script>
