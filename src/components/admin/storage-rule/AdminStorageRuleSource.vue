<script setup lang="ts">
import { loadStorageItemReq } from '~/api/admin/admin-storage'
import AdminSettingSkeleton from '~/components/admin/shared/AdminSettingSkeleton.vue'
import ZEmptyState from '~/components/ZEmptyState.vue'
import type { StorageSourceDetail } from '~/types/admin/storage'

const props = defineProps<{ storageId: string }>()
const storageItem = shallowRef<StorageSourceDetail>()
const loading = ref(true)

async function loadStorage() {
  loading.value = true
  try {
    const response = await loadStorageItemReq(props.storageId)
    storageItem.value = response.data
  } catch (error) {
    console.error('[StorageRule] 加载存储源信息失败', error)
  } finally {
    loading.value = false
  }
}

onMounted(loadStorage)
</script>

<template>
  <AdminSettingSkeleton v-if="loading" />
  <slot v-else-if="storageItem?.enable" :storage-item="storageItem" />
  <ZEmptyState
    v-else-if="storageItem"
    illustration="storage"
    :label="`「${storageItem.name}」已停用`"
    description="启用此存储源后即可管理规则。"
  >
    <el-button @click="$router.push('/admin/storage-list')">管理存储源</el-button>
  </ZEmptyState>
  <ZEmptyState v-else illustration="storage" label="存储源信息加载失败">
    <el-button @click="loadStorage">重新加载</el-button>
  </ZEmptyState>
</template>
