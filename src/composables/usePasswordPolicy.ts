import { computed } from 'vue'
import useStorageConfigStore from '~/stores/storage-config'

export default function usePasswordPolicy() {
  const storageConfigStore = useStorageConfigStore()
  const minStrength = computed(() => storageConfigStore.globalConfig?.passwordMinStrength ?? 0)
  const minLength = computed(() => storageConfigStore.globalConfig?.passwordMinLength ?? 8)
  return { minStrength, minLength }
}
