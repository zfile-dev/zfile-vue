<template>
  <div class="flex h-full flex-col">
    <AdminSettingLayout>
      <AdminPageHeader title="分享管理" />

      <AdminShareTable ref="shareTableRef" :storage-list="storageOptions" />
    </AdminSettingLayout>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AdminShareTable from './components/AdminShareTable.vue'
import { loadStorageListReq } from '~/api/admin/admin-storage'
import type { StorageSourceAdminItem } from '~/types/admin/storage'

const shareTableRef = ref<{ openShareExpireConfig: () => void } | null>(null)

const storageList = ref<StorageSourceAdminItem[]>([])
const storageOptions = computed(() => storageList.value || [])
const fetchStorageList = () => {
  loadStorageListReq().then((response) => {
    storageList.value = Array.isArray(response?.data) ? response.data : []
  })
}

const route = useRoute()

onMounted(() => {
  fetchStorageList()
  if (route.query.dialog === 'expire-config') {
    shareTableRef.value?.openShareExpireConfig()
  }
})
</script>

<route lang="yaml">
meta:
  layout: admin
  name: 分享管理
</route>
