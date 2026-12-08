import { type Ref } from 'vue'
import { StorageSerializers, useStorage } from '@vueuse/core'

type JsonStore<T> = {
  ref: Ref<T | null>
  get: () => T
  set: (_val: T) => void
  remove: () => void
}

// 单例缓存，避免同一 key 重复注册 storage 监听器
const storeCache = new Map<string, JsonStore<unknown>>()

/** 默认值只用于读取回退，首次读取不会写入 localStorage。 */
export const getJsonStore = <T>(key: string, defaultValue: T): JsonStore<T> => {
  const cached = storeCache.get(key)
  if (cached) {
    return cached as JsonStore<T>
  }

  const refVal = useStorage<T | null>(key, null, undefined, {
    serializer: StorageSerializers.object,
    listenToStorageChanges: true,
    writeDefaults: false,
    deep: false,
  })

  const store: JsonStore<T> = {
    ref: refVal,
    get: () => refVal.value ?? defaultValue,
    set: (v: T) => {
      try {
        refVal.value = v
      } catch {
        // 忽略存储异常，避免影响上传流程
      }
    },
    remove: () => {
      try {
        refVal.value = null
      } catch {
        // 缓存清理失败不影响上传结果。
      }
    },
  }

  storeCache.set(key, store as JsonStore<unknown>)
  return store
}
