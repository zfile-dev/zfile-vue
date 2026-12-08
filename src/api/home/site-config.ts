import axios from '~/http/request'
import type useStorageConfigStore from '~/stores/storage-config'
import { demoScope } from '~/utils/demo-site'

const reported = shallowRef<{ baseUrl: string; enabled: boolean }>()
export const demoSite = computed(() =>
  reported.value?.baseUrl === demoScope() ? reported.value.enabled : undefined
)
let pending: { baseUrl: string; request: Promise<boolean> } | undefined

type GlobalSiteConfig = ReturnType<typeof useStorageConfigStore>['globalConfig'] & {
  installed?: boolean
  guest?: boolean
  customVideoSuffix?: string
  customImageSuffix?: string
  customAudioSuffix?: string
  customTextSuffix?: string
  customOfficeSuffix?: string
  customKkFileViewSuffix?: string
  kkFileViewOpenMode?: string
  showDocument?: boolean
}

export const loadGlobalSiteConfigReq = (
  showDefaultMsg = true
): Promise<ApiResponse<GlobalSiteConfig>> => {
  const baseUrl = demoScope()
  return axios<GlobalSiteConfig>({
    url: '/api/site/config/global',
    method: 'get',
    config: {
      showDefaultMsg,
    },
  }).then((response) => {
    if (baseUrl === demoScope())
      reported.value = { baseUrl, enabled: response.data.demoSite === true }
    return response
  })
}

export function resolveDemoMode(): Promise<boolean> {
  if (demoSite.value !== undefined) return Promise.resolve(demoSite.value)
  const baseUrl = demoScope()
  if (pending?.baseUrl === baseUrl) return pending.request
  const request = loadGlobalSiteConfigReq(false)
    .then((response) => response.data.demoSite === true)
    .finally(() => {
      if (pending?.request === request) pending = undefined
    })
  pending = { baseUrl, request }
  return request
}
