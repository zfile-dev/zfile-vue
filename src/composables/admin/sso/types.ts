export type SsoProtocolType = 'OIDC' | 'OAUTH2' | 'WEWORK' | 'DINGTALK'

export type SsoUnboundPolicy = 'BIND_ONLY' | 'JIT_CREATE' | 'REJECT'

export interface SsoConfigItem {
  id: number | string | null
  provider: string
  name: string
  icon: string
  clientId: string
  clientSecret: string
  weworkCorpId: string
  weworkAgentId: string
  weworkCorpSecret: string
  authUrl: string
  tokenUrl: string
  userInfoUrl: string
  scope: string
  protocolType: SsoProtocolType
  issuer: string
  discoveryUrl: string
  jwksUrl: string
  subjectField: string
  displayNameField: string
  usernameField: string
  emailField: string
  defaultLoginPolicy?: string
  unboundPolicy: SsoUnboundPolicy
  identityConfigConfirmed: boolean
  enabled: boolean
  orderNum?: number
  bindingField?: string
}

export type SsoConfigDraft = Omit<SsoConfigItem, 'id' | 'protocolType'> & {
  id: null
  protocolType: SsoProtocolType
}
