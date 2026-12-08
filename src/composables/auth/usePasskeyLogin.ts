import type { Ref } from 'vue'
import {
  startPasskeyLoginReq,
  finishPasskeyLoginReq,
  getPasskeyLoginConfigReq,
  type PasskeyStartOptions,
} from '~/api/home/passkey'
import {
  getPasskey,
  convertAssertionResponse,
  getWebAuthnEnvironmentStatus,
} from '~/utils/webauthn'
import { getErrorMessage, getErrorPayload } from '~/utils/http-error'

const PASSKEY_AUTO_LOGIN_TIMEOUT = 10000

interface PasskeyLoginConfig {
  enable: boolean
  autoLogin: boolean
}

interface PasskeyLoginResult {
  token?: string
  admin?: boolean
  adminLoginRedirect?: string
}

interface PasskeyLoginErrorLike {
  name?: string
  message?: string
}

type OnLoginSuccess = (_result: {
  token?: string
  isAdmin?: boolean
  adminLoginRedirect?: string
}) => void

const getPasskeyApiErrorMessage = (error: unknown): string => getErrorPayload(error).msg || ''

const resolvePasskeyErrorMessage = (error: unknown): string =>
  getErrorMessage(error, 'Passkey 登录失败')

export default function usePasskeyLogin(
  loginEntry: Ref<string>,
  sessionExpireMinutes: Ref<number | null>,
  onLoginSuccess: OnLoginSuccess
) {
  const toast = useToast()
  const passkeyLoginConfig = ref<PasskeyLoginConfig>({ enable: false, autoLogin: false })
  const passkeyEnabled = ref(false)
  const passkeyEnvironment = ref(getWebAuthnEnvironmentStatus())
  const passkeyLoading = ref(false)
  const passkeyAutoLoginTrying = ref(false)

  let passkeyAutoLoginTried = false
  let passkeyAutoLoginAbortController: AbortController | null = null
  let passkeyAutoLoginCredentialPromise: Promise<PublicKeyCredential> | null = null

  const checkPasskeyAvailability = () => {
    passkeyEnabled.value = passkeyLoginConfig.value.enable
    passkeyEnvironment.value = getWebAuthnEnvironmentStatus()
  }

  const buildPasskeyRequestParams = () => {
    return { entry: unref(loginEntry) }
  }

  const loadPasskeyLoginConfig = () => {
    return getPasskeyLoginConfigReq({ entry: unref(loginEntry) })
      .then((res) => {
        const data = (res.data || {}) as Partial<PasskeyLoginConfig>
        passkeyLoginConfig.value = {
          enable: Boolean(data.enable),
          autoLogin: Boolean(data.autoLogin),
        }
        if (passkeyLoginConfig.value.enable) {
          checkPasskeyAvailability()
        } else {
          passkeyEnabled.value = false
        }
        if (passkeyLoginConfig.value.enable && passkeyLoginConfig.value.autoLogin) {
          void tryAutoPasskeyLogin()
        }
      })
      .catch(() => {
        passkeyLoginConfig.value = { enable: false, autoLogin: false }
        passkeyEnabled.value = false
      })
  }

  const finishPasskeyLoginFlow = async (challenge: string, credential: PublicKeyCredential) => {
    const loginData = {
      challenge,
      credentialJson: convertAssertionResponse(credential),
      sessionExpireMinutes: unref(sessionExpireMinutes),
    }

    const loginRes = await finishPasskeyLoginReq(unref(loginEntry), loginData)
    const payload = (loginRes.data || {}) as PasskeyLoginResult
    onLoginSuccess({
      token: payload.token,
      isAdmin: payload.admin,
      adminLoginRedirect: payload.adminLoginRedirect,
    })
  }

  const handlePasskeyLogin = async () => {
    if (passkeyLoading.value) {
      return
    }

    passkeyEnvironment.value = getWebAuthnEnvironmentStatus()
    if (!passkeyEnvironment.value.available) {
      toast.warning(passkeyEnvironment.value.message)
      return
    }

    passkeyLoading.value = true
    try {
      if (passkeyAutoLoginTrying.value) {
        console.info('[Passkey] 手动登录：检测到自动登录进行中，将中止后重新发起认证')
        const pending = passkeyAutoLoginCredentialPromise
        passkeyAutoLoginAbortController?.abort()
        passkeyAutoLoginTrying.value = false
        if (pending) {
          await pending.catch(() => {})
        }
      }

      const optionsRes = await startPasskeyLoginReq(buildPasskeyRequestParams())
      const options = optionsRes.data as PasskeyStartOptions

      const credential = await getPasskey(options)

      await finishPasskeyLoginFlow(options.challenge, credential)
    } catch (error) {
      const err = error as PasskeyLoginErrorLike
      const rawMessage = err.message || ''
      if (rawMessage.includes('already pending')) {
        console.info('[Passkey] 手动登录失败：浏览器存在未结束的凭证请求', error)
        toast.error('已有 Passkey 请求正在进行，请稍后重试')
        passkeyLoading.value = false
        return
      }
      if (err.name === 'AbortError' || rawMessage === '操作被取消或超时') {
        console.info('[Passkey] 手动登录：用户取消或已中止', error)
        passkeyLoading.value = false
        return
      }
      console.info('[Passkey] 手动登录失败：', error)
      toast.error(resolvePasskeyErrorMessage(error))
      passkeyLoading.value = false
    }
  }

  const tryAutoPasskeyLogin = async () => {
    if (
      passkeyAutoLoginTried ||
      !passkeyLoginConfig.value.enable ||
      !passkeyLoginConfig.value.autoLogin
    ) {
      return
    }
    passkeyAutoLoginTried = true

    passkeyEnvironment.value = getWebAuthnEnvironmentStatus()
    if (!passkeyEnvironment.value.available) {
      console.info(`[Passkey] 自动登录已跳过：${passkeyEnvironment.value.message}`)
      return
    }

    passkeyAutoLoginTrying.value = true
    console.info('[Passkey] 自动登录：准备启动认证')
    let autoLoginTimeout: ReturnType<typeof setTimeout> | null = null
    let credentialSelected = false
    try {
      passkeyAutoLoginAbortController?.abort()
      passkeyAutoLoginAbortController = new AbortController()
      autoLoginTimeout = setTimeout(() => {
        passkeyAutoLoginAbortController?.abort()
      }, PASSKEY_AUTO_LOGIN_TIMEOUT)

      console.info('[Passkey] 自动登录：请求认证选项')
      const optionsRes = await startPasskeyLoginReq(buildPasskeyRequestParams())
      const options = optionsRes.data as PasskeyStartOptions

      if (passkeyAutoLoginAbortController.signal.aborted) {
        console.info('[Passkey] 自动登录：已中止（在启动认证前）')
        return
      }
      console.info('[Passkey] 自动登录：已启动认证')

      passkeyAutoLoginCredentialPromise = getPasskey(
        options,
        passkeyAutoLoginAbortController.signal
      )
      const credential = await passkeyAutoLoginCredentialPromise
      credentialSelected = true

      await finishPasskeyLoginFlow(options.challenge, credential)
    } catch (error) {
      const err = error as PasskeyLoginErrorLike
      if (err.name === 'AbortError') {
        console.info('[Passkey] 自动登录：已中止')
        return
      }
      const apiMessage = credentialSelected ? getPasskeyApiErrorMessage(error) : ''
      if (apiMessage) {
        toast.error(apiMessage)
      }
      console.info('[Passkey] 自动登录未完成：', err.message || err.name || error)
    } finally {
      passkeyAutoLoginCredentialPromise = null
      passkeyAutoLoginAbortController = null
      if (autoLoginTimeout) {
        clearTimeout(autoLoginTimeout)
      }
      passkeyAutoLoginTrying.value = false
    }
  }

  const cancelAutoPasskeyLogin = () => {
    passkeyAutoLoginAbortController?.abort()
  }

  return {
    passkeyEnabled,
    passkeyEnvironment,
    passkeyLoading,
    passkeyAutoLoginTrying,
    loadPasskeyLoginConfig,
    handlePasskeyLogin,
    checkPasskeyAvailability,
    cancelAutoPasskeyLogin,
  }
}
