import type { FormInstance, FormRules } from 'element-plus'
import type { Ref } from 'vue'
import { baseSsoConfig } from '~/composables/admin/sso/baseSsoConfig'
import type { SsoConfigDraft, SsoProtocolType } from '~/composables/admin/sso/types'
import { checkProviderDuplicateReq, getWellKnownEndpointReq } from '~/api/admin/admin-sso'
import { concatPath, stripTrailingSlash } from '~/utils'
import { buildOidcDiscoveryUrl, isValidOidcIssuerUrl } from '~/utils/oidc'
import { SSO_DEFAULT_ICON } from '../ssoMeta'

type BuiltinProvider = keyof typeof baseSsoConfig

export interface SsoCreateFormModel extends SsoConfigDraft {
  serviceAddress: string
}

interface DiscoveryResponse {
  data: {
    issuer: string
    authorizationEndpoint: string
    tokenEndpoint: string
    userInfoEndpoint?: string
    jwksUri: string
  }
}

interface DuplicateResponse {
  data: boolean
}

export const spacedName = (name: string) => (/^[\x20-\x7e]+$/.test(name) ? ` ${name} ` : name)

const createEmptyDraft = (): SsoCreateFormModel => ({
  id: null,
  provider: '',
  name: '',
  icon: '',
  clientId: '',
  clientSecret: '',
  weworkCorpId: '',
  weworkAgentId: '',
  weworkCorpSecret: '',
  authUrl: '',
  tokenUrl: '',
  userInfoUrl: '',
  scope: 'openid profile email',
  protocolType: 'OIDC',
  issuer: '',
  discoveryUrl: '',
  jwksUrl: '',
  subjectField: '',
  displayNameField: 'name',
  usernameField: 'preferred_username',
  emailField: 'email',
  defaultLoginPolicy: 'inherit',
  unboundPolicy: 'BIND_ONLY',
  identityConfigConfirmed: true,
  enabled: true,
  serviceAddress: '',
})

export const useSsoCreateForm = (serverAddress: Readonly<Ref<string>>) => {
  const toast = useToast()
  const formRef = ref<FormInstance>()
  const selectedProvider = ref<string | null>(null)
  const expandedSections = ref<string[]>([])
  const discovering = ref(false)
  const appliedServiceAddress = ref('')
  const discoveredIssuer = ref('')
  const discoveredUrl = ref('')
  const formData = reactive<SsoCreateFormModel>(createEmptyDraft())

  const isCustom = computed(() => selectedProvider.value === 'custom')
  const discoveryVerified = computed(
    () =>
      formData.protocolType === 'OIDC' &&
      !!discoveredIssuer.value &&
      discoveredIssuer.value === formData.issuer.trim() &&
      discoveredUrl.value === formData.discoveryUrl.trim()
  )
  const requiresServiceAddress = computed(() =>
    ['next_terminal', 'logto_cloud'].includes(selectedProvider.value || '')
  )
  const callbackUrl = computed(() =>
    concatPath(serverAddress.value, 'sso', formData.provider || 'provider', 'login/callback')
  )
  const templateName = computed(
    () => baseSsoConfig[selectedProvider.value as BuiltinProvider]?.name || ''
  )
  const dialogTitle = computed(() =>
    isCustom.value ? '新增自定义登录方式' : `新增${spacedName(templateName.value)}登录`
  )
  const serviceAddressLabel = computed(() =>
    selectedProvider.value === 'next_terminal' ? 'Next Terminal API 地址' : 'Logto 租户 Issuer'
  )
  const serviceAddressPlaceholder = computed(() =>
    selectedProvider.value === 'next_terminal'
      ? 'https://next-terminal.example.com/api'
      : 'https://your-tenant.logto.app/oidc'
  )

  const requiredRule = (message: string) => ({
    required: true,
    message,
    trigger: ['blur', 'change'],
  })
  const oidcIssuerRule = (message: string) => ({
    validator: (_rule: unknown, value: string, callback: (error?: Error) => void) => {
      if (!value || isValidOidcIssuerUrl(value)) {
        callback()
        return
      }
      callback(new Error(message))
    },
    trigger: ['blur', 'change'],
  })
  const rules = computed<FormRules<SsoCreateFormModel>>(() => ({
    name: [requiredRule('请填写显示名称')],
    provider: [
      requiredRule('请填写回调标识'),
      {
        pattern: /^[a-z0-9_-]+$/,
        message: '只能用小写字母、数字、下划线和连字符',
        trigger: ['blur', 'change'],
      },
    ],
    icon: [requiredRule('请填写登录图标')],
    clientId: formData.protocolType === 'WEWORK' ? [] : [requiredRule('请填写 Client ID')],
    clientSecret: formData.protocolType === 'WEWORK' ? [] : [requiredRule('请填写 Client Secret')],
    discoveryUrl: formData.protocolType === 'OIDC' ? [requiredRule('请填写 OIDC 发现地址')] : [],
    serviceAddress: requiresServiceAddress.value
      ? [requiredRule(`请填写${serviceAddressLabel.value}`)]
      : [],
    authUrl: ['WEWORK', 'DINGTALK'].includes(formData.protocolType)
      ? []
      : [requiredRule('请填写授权地址')],
    tokenUrl: ['WEWORK', 'DINGTALK'].includes(formData.protocolType)
      ? []
      : [requiredRule('请填写 Token 地址')],
    userInfoUrl: formData.protocolType === 'OAUTH2' ? [requiredRule('请填写用户信息地址')] : [],
    scope: ['WEWORK', 'DINGTALK'].includes(formData.protocolType)
      ? []
      : [requiredRule('请填写授权范围')],
    weworkCorpId: formData.protocolType === 'WEWORK' ? [requiredRule('请填写企业 ID')] : [],
    weworkAgentId: formData.protocolType === 'WEWORK' ? [requiredRule('请填写应用 AgentId')] : [],
    weworkCorpSecret: formData.protocolType === 'WEWORK' ? [requiredRule('请填写应用 Secret')] : [],
    issuer:
      formData.protocolType === 'OIDC'
        ? [
            requiredRule('请填写 Issuer 地址'),
            oidcIssuerRule('Issuer 必须使用 HTTPS，且不能包含查询参数或片段'),
          ]
        : [],
    jwksUrl: formData.protocolType === 'OIDC' ? [requiredRule('请填写 JWKS 地址')] : [],
    displayNameField: [requiredRule('请填写昵称字段')],
    usernameField: [requiredRule('请填写登录用户名字段')],
    emailField: [requiredRule('请填写邮箱字段')],
    subjectField:
      formData.protocolType === 'OAUTH2' ? [requiredRule('请填写账号唯一 ID 字段')] : [],
  }))

  const resetFormData = (next: SsoCreateFormModel) => {
    Object.assign(formData, createEmptyDraft(), next)
    expandedSections.value = []
    appliedServiceAddress.value = ''
    discoveredIssuer.value = ''
    discoveredUrl.value = ''
    nextTick(() => formRef.value?.clearValidate())
  }

  const selectTemplate = (provider: string) => {
    const template = baseSsoConfig[provider as BuiltinProvider]
    if (!template) return
    selectedProvider.value = provider
    resetFormData({
      ...createEmptyDraft(),
      ...(JSON.parse(JSON.stringify(template)) as Omit<SsoConfigDraft, 'id'>),
      id: null,
      serviceAddress: '',
    })
    if (['next_terminal', 'logto_cloud'].includes(provider)) {
      Object.assign(formData, {
        issuer: '',
        discoveryUrl: '',
        authUrl: '',
        tokenUrl: '',
        userInfoUrl: '',
        jwksUrl: '',
      })
    }
  }

  const selectCustom = () => {
    selectedProvider.value = 'custom'
    resetFormData(createEmptyDraft())
  }

  const resetDialog = () => {
    selectedProvider.value = null
    resetFormData(createEmptyDraft())
  }

  const normalizeBaseUrl = (value: string) => stripTrailingSlash(value.trim())

  const applyIssuerDiscoveryUrl = () => {
    formData.issuer = formData.issuer.trim()
    formData.discoveryUrl = buildOidcDiscoveryUrl(formData.issuer)
  }

  const applyKnownOidcEndpoints = () => {
    const address = normalizeBaseUrl(formData.serviceAddress)
    if (!address) return
    if (selectedProvider.value === 'next_terminal') {
      const issuer = `${address.replace(/\/api$/i, '')}/api`
      Object.assign(formData, {
        issuer,
        discoveryUrl: buildOidcDiscoveryUrl(issuer),
        authUrl: `${issuer}/oidc/server/authorize`,
        tokenUrl: `${issuer}/oidc/server/token`,
        userInfoUrl: `${issuer}/oidc/server/userinfo`,
        jwksUrl: `${issuer}/oidc/server/.well-known/jwks.json`,
      })
    } else if (selectedProvider.value === 'logto_cloud') {
      Object.assign(formData, {
        issuer: address,
        discoveryUrl: buildOidcDiscoveryUrl(address),
        authUrl: `${address}/auth`,
        tokenUrl: `${address}/token`,
        userInfoUrl: `${address}/me`,
        jwksUrl: `${address}/jwks`,
      })
    }
    appliedServiceAddress.value = address
  }

  const discoverOidc = async (showSuccess = true) => {
    const issuerValid = await formRef.value
      ?.validateField('issuer')
      .then(() => true)
      .catch(() => false)
    if (!issuerValid) return false

    if (!formData.discoveryUrl.trim()) applyIssuerDiscoveryUrl()

    const requestedIssuer = formData.issuer.trim()
    discovering.value = true
    try {
      const res = (await getWellKnownEndpointReq(formData.discoveryUrl.trim())) as DiscoveryResponse
      if (res.data.issuer !== requestedIssuer) {
        toast.error('发现文档中的 Issuer 与填写的不一致')
        return false
      }
      Object.assign(formData, {
        issuer: res.data.issuer,
        authUrl: res.data.authorizationEndpoint,
        tokenUrl: res.data.tokenEndpoint,
        userInfoUrl: res.data.userInfoEndpoint || '',
        jwksUrl: res.data.jwksUri,
        scope: formData.scope.includes('openid') ? formData.scope : 'openid profile email',
      })
      discoveredIssuer.value = res.data.issuer
      discoveredUrl.value = formData.discoveryUrl.trim()
      if (showSuccess) toast.success('已读取 OIDC 配置')
      return true
    } catch (_error) {
      toast.error('读取 OIDC 配置失败，请检查 Issuer 是否可以访问')
      return false
    } finally {
      discovering.value = false
    }
  }

  const handleProtocolChange = (protocol: string | number | boolean | undefined) => {
    const nextProtocol = protocol as SsoProtocolType
    if (formData.protocolType === nextProtocol) return
    formData.protocolType = nextProtocol
    if (nextProtocol === 'OAUTH2' && !expandedSections.value.includes('mapping')) {
      expandedSections.value.push('mapping')
    }
    if (nextProtocol === 'OIDC') {
      formData.scope = 'openid profile email'
      formData.subjectField = ''
      formData.usernameField = 'preferred_username'
    } else {
      formData.scope = ''
      formData.issuer = ''
      formData.discoveryUrl = ''
      formData.jwksUrl = ''
      formData.displayNameField = 'name'
      formData.usernameField = 'username'
      if (nextProtocol === 'WEWORK') {
        formData.usernameField = 'userid'
        formData.emailField = 'biz_mail'
      }
    }
    nextTick(() => formRef.value?.clearValidate())
  }

  const checkDuplicateProvider = async () => {
    const res = (await checkProviderDuplicateReq({
      id: null,
      provider: formData.provider,
    })) as DuplicateResponse
    if (res.data) {
      toast.error(
        isCustom.value ? '该回调标识已被其他登录方式使用' : `已经添加过 ${templateName.value}`
      )
      return false
    }
    return true
  }

  const submit = async (): Promise<SsoConfigDraft | undefined> => {
    if (!formData.icon.trim()) formData.icon = SSO_DEFAULT_ICON
    const coreFields = [
      'name',
      'provider',
      'icon',
      'clientId',
      'clientSecret',
      ...(requiresServiceAddress.value ? ['serviceAddress'] : []),
      ...(isCustom.value && formData.protocolType === 'OIDC' ? ['issuer'] : []),
      ...(isCustom.value && formData.protocolType === 'OAUTH2'
        ? ['authUrl', 'tokenUrl', 'userInfoUrl', 'subjectField', 'scope']
        : []),
    ]
    const coreValid = await formRef.value
      ?.validateField(coreFields)
      .then(() => true)
      .catch(() => false)
    if (!coreValid) return

    if (
      requiresServiceAddress.value &&
      appliedServiceAddress.value !== normalizeBaseUrl(formData.serviceAddress)
    ) {
      applyKnownOidcEndpoints()
    }
    if (
      isCustom.value &&
      formData.protocolType === 'OIDC' &&
      (discoveredIssuer.value !== formData.issuer.trim() ||
        discoveredUrl.value !== formData.discoveryUrl.trim())
    ) {
      const discovered = await discoverOidc(false)
      if (!discovered) return
    }

    const valid = await formRef.value?.validate().catch(() => false)
    if (!valid || !(await checkDuplicateProvider())) return

    const { serviceAddress: _serviceAddress, ...draft } = formData
    return { ...draft, id: null }
  }

  return {
    formRef,
    formData,
    selectedProvider,
    expandedSections,
    discovering,
    discoveryVerified,
    isCustom,
    requiresServiceAddress,
    callbackUrl,
    dialogTitle,
    serviceAddressLabel,
    serviceAddressPlaceholder,
    rules,
    selectTemplate,
    selectCustom,
    resetDialog,
    applyKnownOidcEndpoints,
    applyIssuerDiscoveryUrl,
    discoverOidc,
    handleProtocolChange,
    submit,
  }
}
