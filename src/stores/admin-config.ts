import { defineStore } from 'pinia'
import { shallowRef, toRaw } from 'vue'

export const useAdminConfigStore = defineStore('adminConfig', () => {
  const configs = shallowRef<Record<string, Record<string, unknown>>>({})

  const updateConfig = (key: string, data: Record<string, unknown>) => {
    configs.value = { ...configs.value, [key]: structuredClone(toRaw(data)) }
  }

  return { configs, updateConfig }
})
