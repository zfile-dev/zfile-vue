import type { SsoProtocolType, SsoUnboundPolicy } from '~/composables/admin/sso/types'

export const supportsDirectorySync = (protocol: SsoProtocolType) =>
  protocol === 'DINGTALK' || protocol === 'WEWORK'

export const SSO_TEMPLATE_ORDER = [
  'github',
  'gitee',
  'gitlab',
  'dingtalk',
  'wework',
  'logto_cloud',
  'next_terminal',
] as const

export type SsoProviderGuide = {
  whereLinkLabel?: string
  where: string
  callbackLabel: string
  link?: { label: string; url: string }
  manage?: { label: string; url: string }
  hideLinkIcon?: boolean
  secretTip?: string
}

export const DINGTALK_CALLBACK_GUIDE = {
  hideLinkIcon: true,
  link: { label: '钉钉开放平台', url: 'https://open-dev.dingtalk.com/' },
  where: '应用开发 → 企业内部应用(钉钉应用) → 选择你的应用 → 安全设置',
  callbackLabel: '重定向URL',
} as const

export const SSO_PROVIDER_GUIDE: Record<string, SsoProviderGuide> = {
  github: {
    where: 'GitHub › Settings › Developer settings › OAuth Apps › New OAuth App',
    callbackLabel: 'Authorization callback URL',
    link: { label: '新建 OAuth App', url: 'https://github.com/settings/applications/new' },
    manage: { label: '打开 GitHub OAuth Apps', url: 'https://github.com/settings/developers' },
    secretTip: '创建后在应用页点「Generate a new client secret」生成，只显示一次，请立即复制。',
  },
  gitee: {
    where: 'Gitee › 设置 › 第三方应用 › 创建应用',
    callbackLabel: '应用回调地址',
    link: { label: '创建第三方应用', url: 'https://gitee.com/oauth/applications/new' },
    manage: { label: '打开 Gitee 第三方应用', url: 'https://gitee.com/oauth/applications' },
  },
  gitlab: {
    where: 'GitLab › User Settings › Applications',
    callbackLabel: 'Redirect URI',
    link: { label: '打开 Applications', url: 'https://gitlab.com/-/user_settings/applications' },
    manage: {
      label: '打开 GitLab Applications',
      url: 'https://gitlab.com/-/user_settings/applications',
    },
    secretTip: '保存应用后页面会显示 Secret，离开后不能再查看，请先复制。',
  },
  dingtalk: DINGTALK_CALLBACK_GUIDE,
  wework: {
    hideLinkIcon: true,
    whereLinkLabel: '企业微信管理后台',
    where: '应用管理 › 自建应用 › 网页授权及 JS-SDK',
    callbackLabel: '可信域名',
    link: {
      label: '打开企业微信管理后台',
      url: 'https://work.weixin.qq.com/wework_admin/frame#apps',
    },
    manage: {
      label: '打开企业微信应用管理',
      url: 'https://work.weixin.qq.com/wework_admin/frame#apps',
    },
  },
  logto_cloud: {
    where: 'Logto Console › Applications › 新建 Traditional web 应用',
    callbackLabel: 'Redirect URIs',
    link: { label: '打开 Logto Console', url: 'https://cloud.logto.io' },
    manage: { label: '打开 Logto Console', url: 'https://cloud.logto.io' },
  },
  next_terminal: {
    where: 'Next Terminal › 系统设置 › 单点登录 › 新建客户端',
    callbackLabel: '回调地址',
  },
}

export const DINGTALK_PERSONAL_PERMISSIONS = {
  read: 'Contact.User.Read',
  mobile: 'Contact.User.mobile',
} as const

export const SSO_PROTOCOL_LABEL: Record<SsoProtocolType, string> = {
  OIDC: 'OpenID Connect',
  OAUTH2: 'OAuth2',
  WEWORK: '企业微信',
  DINGTALK: '钉钉',
}

export type SsoChoiceOption<T extends string> = {
  value: T
  label: string
  description: string
  recommended?: boolean
}

export const SSO_PROTOCOL_OPTIONS: SsoChoiceOption<'OIDC' | 'OAUTH2'>[] = [
  {
    value: 'OIDC',
    label: 'OpenID Connect',
    description: '只填 Issuer，端点自动读取。Keycloak、Authentik、Casdoor 等都支持。',
    recommended: true,
  },
  {
    value: 'OAUTH2',
    label: 'OAuth2',
    description: '手动填写授权、Token、用户信息地址，用于不支持 OIDC 的服务。',
  },
]

export const SSO_POLICY_OPTIONS: SsoChoiceOption<SsoUnboundPolicy>[] = [
  {
    value: 'BIND_ONLY',
    label: '绑定已有账号',
    description: '首次使用时，用户需先登录已有的 ZFile 账号完成绑定。',
    recommended: true,
  },
  {
    value: 'JIT_CREATE',
    label: '自动创建新账号',
    description: '推荐用于可信的企业身份服务。',
  },
  {
    value: 'REJECT',
    label: '拒绝登录',
    description: '',
  },
]

export const SSO_POLICY_LABEL = Object.fromEntries(
  SSO_POLICY_OPTIONS.map((option) => [option.value, option.label])
) as Record<SsoUnboundPolicy, string>

export type SsoMappingKey = 'subjectField' | 'displayNameField' | 'usernameField' | 'emailField'

export type SsoMappingField = {
  key: SsoMappingKey
  label: string
}

const MAPPING_FIELDS: SsoMappingField[] = [
  { key: 'subjectField', label: '账号唯一 ID' },
  { key: 'displayNameField', label: '昵称' },
  { key: 'usernameField', label: '登录用户名' },
  { key: 'emailField', label: '邮箱' },
]

export const ssoMappingFields = (protocol: SsoProtocolType) =>
  MAPPING_FIELDS.filter((field) => field.key !== 'subjectField' || protocol === 'OAUTH2')

export const SSO_FIXED_SUBJECT: Partial<Record<SsoProtocolType, { path: string; tip: string }>> = {
  OIDC: { path: 'sub', tip: 'OIDC 固定使用标准字段 sub' },
  DINGTALK: {
    path: 'unionId',
    tip: `钉钉使用 unionId 识别账号，需开通 ${DINGTALK_PERSONAL_PERMISSIONS.read}。`,
  },
  WEWORK: { path: 'userid', tip: '企业微信固定使用成员 UserID' },
}

export const SSO_DEFAULT_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="#64748b"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z"/></svg>'

export const isBuiltinSsoProvider = (provider: string) =>
  (SSO_TEMPLATE_ORDER as readonly string[]).includes(provider)

export const ssoCallbackPath = (provider: string) => `/sso/${provider}/login/callback`

export const ssoTrustedDomain = (serverAddress: string) => {
  try {
    return new URL(serverAddress).host
  } catch (_error) {
    return serverAddress.replace(/^https?:\/\//, '').replace(/\/.*$/, '')
  }
}
