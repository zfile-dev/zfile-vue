import { listReq, deleteReq, saveOrUpdateReq, updateOrderReq } from '~/api/admin/admin-sso'
import type { SsoConfigDraft, SsoConfigItem } from './types'

export type { SsoConfigDraft, SsoConfigItem } from './types'

const normalizeItem = (item: SsoConfigItem): SsoConfigItem => ({
  ...item,
  clientId: item.clientId || '',
  clientSecret: item.clientSecret || '',
  authUrl: item.authUrl || '',
  tokenUrl: item.tokenUrl || '',
  userInfoUrl: item.userInfoUrl || '',
  scope: item.scope || '',
  issuer: item.issuer || '',
  discoveryUrl: item.discoveryUrl || '',
  jwksUrl: item.jwksUrl || '',
  subjectField: item.subjectField || '',
  displayNameField: item.displayNameField || '',
  usernameField: item.usernameField || '',
  emailField: item.emailField || '',
  avatarField: item.avatarField || '',
  weworkCorpId: item.weworkCorpId || '',
  weworkAgentId: item.weworkAgentId || '',
  weworkCorpSecret: item.weworkCorpSecret || '',
})

export default function useSsoConfig() {
  const ssoConfigList = ref<SsoConfigItem[]>([])
  const loaded = ref(false)

  const loadList = async () => {
    try {
      const res = await listReq()
      ssoConfigList.value = res.data.map(normalizeItem)
    } finally {
      loaded.value = true
    }
  }

  onMounted(loadList)

  const saveItem = async (item: SsoConfigItem) => {
    await saveOrUpdateReq({ ...item, identityConfigConfirmed: true })
    await loadList()
  }

  const setEnabled = async (item: SsoConfigItem, enabled: boolean) => {
    await saveOrUpdateReq({ ...item, enabled })
    item.enabled = enabled
  }

  const createSsoConfig = async (draft: SsoConfigDraft) => {
    const res = await saveOrUpdateReq({ ...draft, id: null, identityConfigConfirmed: true })
    await loadList()
    return res.data.id
  }

  const updateOrder = async (orderedItems: SsoConfigItem[]) => {
    const ids = orderedItems.map((item) => Number(item.id))
    if (ids.some((id) => !Number.isInteger(id) || id <= 0)) {
      throw new Error('SSO 配置 ID 无效')
    }
    await updateOrderReq(ids)
    ssoConfigList.value = orderedItems.map((item, index) => ({ ...item, orderNum: index }))
  }

  const removeSsoConfig = async (id: number | string) => {
    await deleteReq(id)
    await loadList()
  }

  return {
    ssoConfigList,
    loaded,
    loadList,
    saveItem,
    setEnabled,
    createSsoConfig,
    updateOrder,
    removeSsoConfig,
  }
}
