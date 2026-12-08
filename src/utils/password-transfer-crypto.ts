import axios from '~/http/request'
import type { RequestOptions } from '~/http/request'
import { getErrorCode, getErrorMessage } from '~/utils/http-error'
import { arrayBufferToBase64, base64ToArrayBuffer } from '~/utils/base64'

interface LoginPasswordPublicKeyResult {
  algorithm: string
  publicKey: string
  encryptPrefix: string
  keyId: string
}

type PasswordPayload = Record<string, unknown>

const PASSWORD_DECRYPT_FAILED_CODE = '42007'
const toast = useToast()

let publicKeyPromise: Promise<LoginPasswordPublicKeyResult> | null = null
let cryptoKeyPromise: Promise<CryptoKey> | null = null

export const encryptLoginPasswordPayload = async <T>(data: T, fields: string[]): Promise<T> => {
  if (!data || typeof data !== 'object') {
    return data
  }

  const payload = { ...(data as PasswordPayload) }
  await Promise.all(
    fields.map(async (field) => {
      const value = getFieldValue(payload, field)
      if (typeof value !== 'string' || value.length === 0) {
        return
      }
      setFieldValue(payload, field, await encryptLoginPasswordValue(value))
    })
  )
  return payload as T
}

export const requestWithEncryptedPasswords = async (options: RequestOptions, fields: string[]) => {
  const encryptedData = await encryptLoginPasswordPayload(options.data, fields)
  const encrypted = hasEncryptedField(encryptedData, fields)

  return axios({
    ...options,
    data: encryptedData,
    config: encrypted
      ? {
          ...options.config,
          showDefaultMsg: false,
        }
      : options.config,
  }).catch((error) => {
    if (encrypted && getErrorCode(error) === PASSWORD_DECRYPT_FAILED_CODE) {
      publicKeyPromise = null
      cryptoKeyPromise = null
      return axios(options)
    }

    if (encrypted && options.config?.showDefaultMsg !== false) {
      showDefaultError(error)
    }
    return Promise.reject(error)
  })
}

const encryptLoginPasswordValue = async (value: string): Promise<string> => {
  try {
    if (!window.crypto?.subtle) {
      return value
    }
    const keyConfig = await getLoginPasswordPublicKey()
    if (value.startsWith(keyConfig.encryptPrefix)) {
      return value
    }

    const cryptoKey = await getCryptoKey(keyConfig)
    const encrypted = await window.crypto.subtle.encrypt(
      { name: 'RSA-OAEP' },
      cryptoKey,
      new TextEncoder().encode(value)
    )
    return keyConfig.encryptPrefix + arrayBufferToBase64(encrypted)
  } catch {
    return value
  }
}

const hasEncryptedField = (data: unknown, fields: string[]): boolean => {
  if (!data || typeof data !== 'object') {
    return false
  }
  const payload = data as PasswordPayload
  return fields.some((field) => {
    const value = getFieldValue(payload, field)
    return typeof value === 'string' && value.startsWith('ZFILE_RSA_PASSWORD_V1:')
  })
}

const getFieldValue = (payload: PasswordPayload, field: string): unknown => {
  return field.split('.').reduce<unknown>((current, key) => {
    if (!current || typeof current !== 'object') {
      return undefined
    }
    return (current as PasswordPayload)[key]
  }, payload)
}

const setFieldValue = (payload: PasswordPayload, field: string, value: unknown) => {
  const keys = field.split('.')
  let current = payload
  keys.forEach((key, index) => {
    if (index === keys.length - 1) {
      current[key] = value
      return
    }
    const child = current[key]
    const childCopy = child && typeof child === 'object' ? { ...(child as PasswordPayload) } : {}
    current[key] = childCopy
    current = childCopy
  })
}

const showDefaultError = (error: unknown) => {
  toast.error(getErrorMessage(error, '请求失败，请联系管理员'), {
    grouping: true,
  })
}

const getLoginPasswordPublicKey = async (): Promise<LoginPasswordPublicKeyResult> => {
  if (!publicKeyPromise) {
    publicKeyPromise = axios({
      url: '/user/login/password-public-key',
      method: 'get',
      config: {
        responseIntercept: true,
      },
    }).then((res) => res.data as LoginPasswordPublicKeyResult)
  }
  return publicKeyPromise
}

const getCryptoKey = (keyConfig: LoginPasswordPublicKeyResult): Promise<CryptoKey> => {
  if (!cryptoKeyPromise) {
    cryptoKeyPromise = window.crypto.subtle.importKey(
      'spki',
      base64ToArrayBuffer(keyConfig.publicKey),
      {
        name: 'RSA-OAEP',
        hash: 'SHA-256',
      },
      false,
      ['encrypt']
    )
  }
  return cryptoKeyPromise
}
