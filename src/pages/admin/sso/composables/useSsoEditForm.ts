import type { FormInstance, FormItemProp, FormRules } from 'element-plus'
import type { Ref } from 'vue'
import type { SsoConfigItem } from '~/composables/admin/sso/types'
import { checkProviderDuplicateReq, getWellKnownEndpointReq } from '~/api/admin/admin-sso'
import { buildOidcDiscoveryUrl, isValidOidcIssuerUrl } from '~/utils/oidc'

type Validator = (_rule: unknown, value: string, callback: (error?: Error) => void) => void

const ADVANCED_FIELDS = [
  'name',
  'icon',
  'provider',
  'scope',
  'discoveryUrl',
  'authUrl',
  'tokenUrl',
  'userInfoUrl',
  'jwksUrl',
]
const CUSTOM_OAUTH2_INLINE = ['authUrl', 'tokenUrl', 'userInfoUrl', 'scope']

export const useSsoEditForm = (draft: Ref<SsoConfigItem>, isCustom: Ref<boolean>) => {
  const toast = useToast()
  const formRef = ref<FormInstance>()
  const discovering = ref(false)
  const advancedOpen = ref<string[]>([])
  const lastIssuer = ref('')
  const lastDiscoveryUrl = ref('')

  const protocol = computed(() => draft.value.protocolType)

  const required = (message: string) => ({
    required: true,
    message,
    trigger: ['blur', 'change'],
  })
  const when = (condition: boolean, message: string) => (condition ? [required(message)] : [])

  const providerValidator: Validator = (_rule, value, callback) => {
    const providerValue = String(value || '')
    if (!/^[a-z0-9_-]+$/.test(providerValue)) {
      callback(new Error('只允许使用小写字母、数字、下划线和短横线'))
      return
    }
    checkProviderDuplicateReq({ id: draft.value.id, provider: providerValue })
      .then((res) => callback(res.data ? new Error('该回调标识已被其他登录方式使用') : undefined))
      .catch(() => callback())
  }

  const issuerValidator: Validator = (_rule, value, callback) => {
    if (value && !isValidOidcIssuerUrl(value)) {
      callback(new Error('Issuer 必须使用 HTTPS，且不能包含查询参数或片段'))
      return
    }
    callback()
  }

  const scopeValidator: Validator = (_rule, value, callback) => {
    if (
      protocol.value === 'OIDC' &&
      !String(value || '')
        .split(/\s+/)
        .includes('openid')
    ) {
      callback(new Error('OIDC 的 Scope 必须包含 openid'))
      return
    }
    callback()
  }

  const rules = computed<FormRules>(() => {
    const isWework = protocol.value === 'WEWORK'
    const isOidc = protocol.value === 'OIDC'
    const isOauth2 = protocol.value === 'OAUTH2'
    return {
      name: [required('请填写显示名称')],
      icon: [required('请填写登录图标')],
      provider: [required('请填写回调标识'), { validator: providerValidator, trigger: 'blur' }],
      clientId: when(!isWework, '请填写 Client ID'),
      clientSecret: when(!isWework, '请填写 Client Secret'),
      weworkCorpId: when(isWework, '请填写企业 ID'),
      weworkAgentId: when(isWework, '请填写应用 AgentId'),
      authUrl: when(!isWework, '请填写授权地址'),
      tokenUrl: when(!isWework, '请填写 Token 地址'),
      userInfoUrl: when(isOauth2, '请填写用户信息地址'),
      scope: isWework
        ? []
        : [required('请填写授权范围'), { validator: scopeValidator, trigger: 'blur' }],
      issuer: isOidc
        ? [required('请填写 Issuer 地址'), { validator: issuerValidator, trigger: 'blur' }]
        : [],
      jwksUrl: when(isOidc, '请填写 JWKS 地址'),
      subjectField: when(isOauth2, '请填写账号唯一 ID 字段'),
      displayNameField: [required('请填写昵称字段')],
      usernameField: [required('请填写登录用户名字段')],
      emailField: [required('请填写邮箱字段')],
    }
  })

  const resetTracking = () => {
    lastIssuer.value = draft.value.issuer.trim()
    lastDiscoveryUrl.value = draft.value.discoveryUrl.trim()
    advancedOpen.value = []
  }

  const clearEndpoints = () => {
    draft.value.authUrl = ''
    draft.value.tokenUrl = ''
    draft.value.userInfoUrl = ''
    draft.value.jwksUrl = ''
  }

  const handleIssuerChange = (value: string) => {
    const issuer = value.trim()
    draft.value.issuer = issuer
    if (issuer === lastIssuer.value) return
    draft.value.discoveryUrl = issuer ? buildOidcDiscoveryUrl(issuer) : ''
    lastDiscoveryUrl.value = draft.value.discoveryUrl
    lastIssuer.value = issuer
    clearEndpoints()
  }

  const handleDiscoveryUrlChange = (value: string) => {
    const discoveryUrl = value.trim()
    draft.value.discoveryUrl = discoveryUrl
    if (discoveryUrl === lastDiscoveryUrl.value) return
    lastDiscoveryUrl.value = discoveryUrl
    clearEndpoints()
  }

  const discover = async (silent = false) => {
    const issuerValid = await formRef.value
      ?.validateField('issuer')
      .then(() => true)
      .catch(() => false)
    if (!issuerValid) return false
    const item = draft.value
    const issuer = item.issuer.trim()
    if (!item.discoveryUrl.trim()) item.discoveryUrl = buildOidcDiscoveryUrl(issuer)
    discovering.value = true
    try {
      const res = await getWellKnownEndpointReq(item.discoveryUrl.trim())
      if (res.data.issuer !== issuer) {
        toast.error('发现文档中的 Issuer 与填写的不一致')
        return false
      }
      item.issuer = res.data.issuer
      item.authUrl = res.data.authorizationEndpoint
      item.tokenUrl = res.data.tokenEndpoint
      item.userInfoUrl = res.data.userInfoEndpoint || ''
      item.jwksUrl = res.data.jwksUri
      if (!item.scope.split(/\s+/).includes('openid')) item.scope = 'openid profile email'
      lastIssuer.value = item.issuer
      lastDiscoveryUrl.value = item.discoveryUrl.trim()
      if (!silent) toast.success('已读取 OIDC 配置')
      return true
    } catch (_error) {
      toast.error('读取 OIDC 配置失败，请检查 Issuer 是否可以访问')
      return false
    } finally {
      discovering.value = false
    }
  }

  const validate = async () => {
    const item = draft.value
    const needsDiscovery =
      item.protocolType === 'OIDC' &&
      !!item.issuer.trim() &&
      (!item.authUrl.trim() || !item.tokenUrl.trim() || !item.jwksUrl.trim())
    if (needsDiscovery && !(await discover(true))) return false

    let invalidFields: FormItemProp[] = []
    const valid = await formRef.value
      ?.validate((_valid, fields) => {
        invalidFields = Object.keys(fields || {})
      })
      .catch(() => false)
    if (valid) return true
    const inline = isCustom.value && protocol.value === 'OAUTH2' ? CUSTOM_OAUTH2_INLINE : []
    const advanced = ADVANCED_FIELDS.filter((field) => !inline.includes(field))
    if (invalidFields.some((field) => advanced.includes(String(field)))) {
      advancedOpen.value = ['advanced']
      await nextTick()
      formRef.value?.scrollToField(invalidFields[0])
    }
    return false
  }

  return {
    formRef,
    rules,
    discovering,
    advancedOpen,
    resetTracking,
    handleIssuerChange,
    handleDiscoveryUrlChange,
    discover,
    validate,
  }
}
