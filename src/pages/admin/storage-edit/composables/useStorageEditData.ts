import { onMounted, ref, watch } from 'vue'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { loadStorageItemReq, loadSupportStorageReq } from '~/api/admin/admin-storage'
import { GALLERY_MODES, normalizeGalleryPolicy } from '~/utils/gallery-mode'
import type { StorageItem, SupportStorageType } from '../types'

const createDefaultStorageItem = (): StorageItem => ({
  orderNum: null,
  name: '',
  mountPath: '',
  type: '',
  remark: '',
  alias: '',
  galleryMode: GALLERY_MODES.OFF,
  galleryAutoRatio: 70,
  galleryAutoMinImageCount: 3,
  enable: true,
  searchEnable: false,
  searchMode: 'SEARCH_ALL',
  storageSourceAllParam: {
    endPoint: '',
    pathStyle: '',
    isPrivate: false,
    accessKey: null,
    secretKey: null,
    bucketName: null,
    host: null,
    port: null,
    filePath: null,
    accessToken: null,
    refreshToken: null,
    secretId: null,
    username: null,
    password: null,
    privateKey: null,
    passphrase: null,
    basePath: '',
    domain: '',
    listId: '',
    redirectUri: '',
    siteId: '',
    proxyDomain: '',
    clientId: '',
    clientSecret: '',
    region: '',
    autoConfigCors: false,
    driveId: '',
  },
})

export const useStorageEditData = (route: RouteLocationNormalizedLoaded) => {
  const storageItem = ref<StorageItem>(createDefaultStorageItem())
  const supportStorageType = ref<SupportStorageType[]>([])
  const isEditMode = ref(false)
  const loading = ref(false)
  const initialized = ref(false)
  const currentEditStorageKey = ref<string | null>(null)

  onMounted(() => {
    loadSupportStorageReq().then((response: any) => {
      supportStorageType.value = response.data
    })
  })

  watch(
    () => route.params.storageId,
    async (storageId, _previousId, onCleanup) => {
      let cancelled = false
      onCleanup(() => {
        cancelled = true
      })
      initialized.value = false
      storageItem.value = createDefaultStorageItem()
      currentEditStorageKey.value = null
      isEditMode.value = !!storageId
      loading.value = !!storageId
      if (!storageId) {
        initialized.value = true
        return
      }
      try {
        const res: any = await loadStorageItemReq(String(storageId))
        if (cancelled) return
        const galleryPolicy = normalizeGalleryPolicy(res.data)
        storageItem.value = {
          ...res.data,
          mountPath: res.data.mountPath ?? '',
          ...galleryPolicy,
          type: res.data.type.key,
        }
        currentEditStorageKey.value = storageItem.value.key ?? null
        initialized.value = true
      } finally {
        if (!cancelled) loading.value = false
      }
    },
    { immediate: true }
  )

  return {
    storageItem,
    supportStorageType,
    loading,
    initialized,
    isEditMode,
    currentEditStorageKey,
  }
}
