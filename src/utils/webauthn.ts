import { arrayBufferToBase64Url, base64UrlToArrayBuffer } from '~/utils/base64'

export type WebAuthnEnvironmentIssue =
  | 'unsupported-protocol'
  | 'insecure-context'
  | 'ip-address'
  | 'unsupported-browser'
  | 'invalid-rp-id'
  | 'rp-id-ip-address'
  | 'rp-id-mismatch'

export interface WebAuthnEnvironmentStatus {
  available: boolean
  issue?: WebAuthnEnvironmentIssue
  message: string
}

interface BackendCredentialDescriptor {
  id: string
  type?: PublicKeyCredentialType
  transports?: AuthenticatorTransport[] | string
}

interface BackendRegistrationOptions {
  challenge: string
  rpId: string
  rpName: string
  userId: string
  userName: string
  userDisplayName: string
  pubKeyCredParams?: Array<{
    type?: PublicKeyCredentialType
    alg?: number
  }>
  excludeCredentials?: BackendCredentialDescriptor[]
  timeout?: number
  attestation?: AttestationConveyancePreference
  authenticatorSelection?: {
    residentKey?: ResidentKeyRequirement
    userVerification?: UserVerificationRequirement
  }
}

interface BackendAssertionOptions {
  challenge: string
  rpId?: string
  timeout?: number
  userVerification?: UserVerificationRequirement
  allowCredentials?: BackendCredentialDescriptor[]
}

interface SerializedRegistrationCredential {
  id: string
  rawId: string
  type: string
  response: {
    clientDataJSON: string
    attestationObject: string
    transports?: AuthenticatorTransport[]
  }
  clientExtensionResults?: AuthenticationExtensionsClientOutputs
}

interface SerializedAssertionCredential {
  id: string
  rawId: string
  type: string
  response: {
    clientDataJSON: string
    authenticatorData: string
    signature: string
    userHandle: string | null
  }
  clientExtensionResults?: AuthenticationExtensionsClientOutputs
}

const toDomErrorName = (error: unknown): string => {
  return typeof error === 'object' && error && 'name' in error
    ? String((error as { name?: unknown }).name || '')
    : ''
}

const ensurePublicKeyCredential = (credential: Credential | null): PublicKeyCredential => {
  if (!credential || !(credential instanceof PublicKeyCredential)) {
    throw new Error('未获取到有效的 Passkey 凭证')
  }
  return credential
}

const normalizeAuthenticatorTransports = (
  transports: BackendCredentialDescriptor['transports']
): AuthenticatorTransport[] => {
  const items = Array.isArray(transports) ? transports : transports?.split(',') || []
  return items.map((item) => item.trim()).filter(Boolean) as AuthenticatorTransport[]
}

export const isWebAuthnSupported = (): boolean => {
  return Boolean(
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    typeof window.PublicKeyCredential === 'function' &&
    navigator.credentials &&
    typeof navigator.credentials.create === 'function' &&
    typeof navigator.credentials.get === 'function'
  )
}

const normalizeHostname = (hostname: string): string => {
  return hostname
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.$/, '')
}

const isIpAddress = (hostname: string): boolean => {
  const normalized = normalizeHostname(hostname)
  const ipv4Parts = normalized.split('.')
  if (
    ipv4Parts.length === 4 &&
    ipv4Parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)
  ) {
    return true
  }
  return normalized.includes(':') && /^[0-9a-f:.]+$/i.test(normalized)
}

const unavailableEnvironment = (
  issue: WebAuthnEnvironmentIssue,
  message: string
): WebAuthnEnvironmentStatus => {
  return { available: false, issue, message }
}

export const getWebAuthnEnvironmentStatus = (rpId?: string): WebAuthnEnvironmentStatus => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return unavailableEnvironment('unsupported-browser', '当前运行环境无法使用 Passkey')
  }

  const { protocol, hostname, host } = window.location
  const normalizedHostname = normalizeHostname(hostname)

  if (protocol !== 'https:' && protocol !== 'http:') {
    return unavailableEnvironment(
      'unsupported-protocol',
      `Passkey 仅支持 HTTPS；本地开发可使用 http://localhost。当前访问协议为 ${protocol}`
    )
  }

  if (protocol === 'http:' && normalizedHostname !== 'localhost') {
    return unavailableEnvironment(
      'insecure-context',
      `当前通过 HTTP 访问 ${host}，无法使用 Passkey。请改用 HTTPS。`
    )
  }

  if (!window.isSecureContext) {
    return unavailableEnvironment(
      'insecure-context',
      '当前页面不是浏览器认可的安全上下文，无法使用 Passkey。请使用证书有效的 HTTPS；本地开发可使用 http://localhost。'
    )
  }

  if (isIpAddress(normalizedHostname)) {
    return unavailableEnvironment(
      'ip-address',
      `当前通过 IP 地址 ${hostname} 访问，无法使用 Passkey。请改用域名访问；本机开发请使用 localhost。`
    )
  }

  if (!isWebAuthnSupported()) {
    return unavailableEnvironment(
      'unsupported-browser',
      '当前浏览器未提供 Passkey 所需的 WebAuthn API，请升级浏览器或改用其他现代浏览器。'
    )
  }

  if (rpId) {
    const normalizedRpId = normalizeHostname(rpId)
    if (isIpAddress(normalizedRpId)) {
      return unavailableEnvironment(
        'rp-id-ip-address',
        `服务端返回的 Passkey RP ID「${rpId}」是 IP 地址。请在后台「基础设置」中将「站点域名」配置为实际访问地址。`
      )
    }
    if (!normalizedRpId || /[\s/:]/.test(normalizedRpId)) {
      return unavailableEnvironment(
        'invalid-rp-id',
        `服务端返回的 Passkey RP ID「${rpId}」格式不正确。RP ID 必须是不带协议、路径和端口的域名。`
      )
    }
    const matched =
      normalizedHostname === normalizedRpId || normalizedHostname.endsWith(`.${normalizedRpId}`)
    if (!matched) {
      return unavailableEnvironment(
        'rp-id-mismatch',
        `Passkey 域名不匹配：当前访问域名为 ${hostname}，服务端 RP ID 为 ${rpId}。请使用正确域名访问，或在后台「基础设置」中修改「站点域名」。`
      )
    }
  }

  return { available: true, message: '' }
}

export const validateWebAuthnEnvironment = (rpId?: string): void => {
  const environment = getWebAuthnEnvironmentStatus(rpId)
  if (!environment.available) {
    throw new Error(environment.message)
  }
}

export const convertRegistrationOptions = (
  options: BackendRegistrationOptions
): PublicKeyCredentialCreationOptions => {
  const pubKeyCredParams: PublicKeyCredentialParameters[] = (options.pubKeyCredParams || [])
    .map((param) => ({
      type: param.type || 'public-key',
      alg: Number(param.alg),
    }))
    .filter((param) => Number.isFinite(param.alg))

  const excludeCredentials: PublicKeyCredentialDescriptor[] = (
    options.excludeCredentials || []
  ).map((cred) => {
    const descriptor: PublicKeyCredentialDescriptor = {
      id: base64UrlToArrayBuffer(cred.id),
      type: cred.type || 'public-key',
    }
    const transports = normalizeAuthenticatorTransports(cred.transports)
    if (transports.length > 0) {
      descriptor.transports = transports
    }
    return descriptor
  })

  const result: PublicKeyCredentialCreationOptions = {
    challenge: base64UrlToArrayBuffer(options.challenge),
    rp: {
      id: options.rpId,
      name: options.rpName,
    },
    user: {
      id: base64UrlToArrayBuffer(options.userId),
      name: options.userName,
      displayName: options.userDisplayName,
    },
    pubKeyCredParams,
    timeout: options.timeout,
    excludeCredentials,
    attestation: options.attestation || 'none',
  }

  if (options.authenticatorSelection) {
    const authenticatorSelection: AuthenticatorSelectionCriteria = {}
    if (options.authenticatorSelection.residentKey) {
      authenticatorSelection.residentKey = options.authenticatorSelection.residentKey
    }
    if (options.authenticatorSelection.userVerification) {
      authenticatorSelection.userVerification = options.authenticatorSelection.userVerification
    }
    result.authenticatorSelection = authenticatorSelection
  }

  return result
}

export const convertAssertionOptions = (
  options: BackendAssertionOptions
): PublicKeyCredentialRequestOptions => {
  const allowCredentials: PublicKeyCredentialDescriptor[] = (options.allowCredentials || []).map(
    (cred) => {
      const descriptor: PublicKeyCredentialDescriptor = {
        id: base64UrlToArrayBuffer(cred.id),
        type: cred.type || 'public-key',
      }
      const transports = normalizeAuthenticatorTransports(cred.transports)
      if (transports.length > 0) {
        descriptor.transports = transports
      }
      return descriptor
    }
  )

  const result: PublicKeyCredentialRequestOptions = {
    challenge: base64UrlToArrayBuffer(options.challenge),
    rpId: options.rpId,
    timeout: options.timeout,
    userVerification: options.userVerification || 'preferred',
  }

  // allowCredentials 为空时使用可发现凭据，由浏览器展示当前 RP 下可用的账号。
  if (allowCredentials.length > 0) {
    result.allowCredentials = allowCredentials
  }

  return result
}

export const convertRegistrationResponse = (credential: PublicKeyCredential): string => {
  const response = credential.response
  if (!(response instanceof AuthenticatorAttestationResponse)) {
    throw new Error('无效的注册响应类型')
  }

  const result: SerializedRegistrationCredential = {
    id: credential.id,
    rawId: arrayBufferToBase64Url(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: arrayBufferToBase64Url(response.clientDataJSON),
      attestationObject: arrayBufferToBase64Url(response.attestationObject),
    },
  }

  if (typeof response.getTransports === 'function') {
    result.response.transports = response.getTransports() as AuthenticatorTransport[]
  }

  if (typeof credential.getClientExtensionResults === 'function') {
    result.clientExtensionResults = credential.getClientExtensionResults()
  }

  return JSON.stringify(result)
}

export const convertAssertionResponse = (credential: PublicKeyCredential): string => {
  const response = credential.response
  if (!(response instanceof AuthenticatorAssertionResponse)) {
    throw new Error('无效的认证响应类型')
  }

  const result: SerializedAssertionCredential = {
    id: credential.id,
    rawId: arrayBufferToBase64Url(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: arrayBufferToBase64Url(response.clientDataJSON),
      authenticatorData: arrayBufferToBase64Url(response.authenticatorData),
      signature: arrayBufferToBase64Url(response.signature),
      userHandle: response.userHandle ? arrayBufferToBase64Url(response.userHandle) : null,
    },
  }

  if (typeof credential.getClientExtensionResults === 'function') {
    result.clientExtensionResults = credential.getClientExtensionResults()
  }

  return JSON.stringify(result)
}

export const createPasskey = async (
  options: BackendRegistrationOptions
): Promise<PublicKeyCredential> => {
  validateWebAuthnEnvironment(options.rpId)

  const publicKeyOptions = convertRegistrationOptions(options)

  try {
    const credential = await navigator.credentials.create({
      publicKey: publicKeyOptions,
    })
    return ensurePublicKeyCredential(credential)
  } catch (error) {
    const errorName = toDomErrorName(error)
    if (errorName === 'NotAllowedError') {
      throw new Error('操作被取消或超时')
    } else if (errorName === 'InvalidStateError') {
      throw new Error('此设备已绑定过 Passkey')
    } else if (errorName === 'NotSupportedError') {
      throw new Error('设备不支持此操作')
    } else if (errorName === 'SecurityError') {
      throw new Error(
        'Passkey 安全校验失败。请确认当前页面使用 HTTPS、RP ID 与访问域名匹配，并且未通过 IP 地址访问。'
      )
    }
    throw error
  }
}

export const getPasskey = async (
  options: BackendAssertionOptions,
  signal?: AbortSignal
): Promise<PublicKeyCredential> => {
  validateWebAuthnEnvironment(options.rpId)

  const publicKeyOptions = convertAssertionOptions(options)

  try {
    const credential = await navigator.credentials.get({
      publicKey: publicKeyOptions,
      signal,
    })
    return ensurePublicKeyCredential(credential)
  } catch (error) {
    const errorName = toDomErrorName(error)
    if (errorName === 'NotAllowedError') {
      throw new Error('操作被取消或超时')
    } else if (errorName === 'SecurityError') {
      throw new Error(
        'Passkey 安全校验失败。请确认当前页面使用 HTTPS、RP ID 与访问域名匹配，并且未通过 IP 地址访问。'
      )
    }
    throw error
  }
}

export const getDefaultDeviceName = (): string => {
  const ua = navigator.userAgent

  if (/iPhone/i.test(ua)) {
    return 'iPhone'
  } else if (/iPad/i.test(ua)) {
    return 'iPad'
  } else if (/Macintosh/i.test(ua)) {
    return 'Mac'
  } else if (/Android/i.test(ua)) {
    if (/Mobile/i.test(ua)) {
      return 'Android 手机'
    }
    return 'Android 平板'
  } else if (/Windows/i.test(ua)) {
    return 'Windows 设备'
  } else if (/Linux/i.test(ua)) {
    return 'Linux 设备'
  }

  return '未知设备'
}
