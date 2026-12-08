import { ref, computed, onMounted } from 'vue'
import type { StorageSourceAdminItem } from '~/types/admin/storage'
import { loadStorageListReq } from '~/api/admin/admin-storage'

interface UseStorageListOptions {
  immediate?: boolean
}

export default function useStorageList(options: UseStorageListOptions = {}) {
  const { immediate = true } = options

  const storageList = ref<StorageSourceAdminItem[]>([])
  const storageTypeByKey = computed(
    () => new Map(storageList.value.map((item) => [item.key, item.type.key]))
  )
  const inactiveStorageKeys = computed(
    () => new Set(storageList.value.filter((item) => item.enable === false).map((item) => item.key))
  )
  const loading = ref(false)

  const loadStorageList = () => {
    loading.value = true
    return loadStorageListReq({})
      .then((response) => {
        storageList.value = response.data
        return response.data
      })
      .finally(() => {
        loading.value = false
      })
  }

  if (immediate) {
    onMounted(() => {
      loadStorageList()
    })
  }

  return {
    storageList,
    storageTypeByKey,
    inactiveStorageKeys,
    loading,
    loadStorageList,
  }
}
