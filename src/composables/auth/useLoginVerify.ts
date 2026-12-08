import { loginVerifyImgReq, loginVerifyModeReq } from '~/api/home/user'
import type { Ref } from 'vue'
import type { FormRules } from 'element-plus'

interface RememberedSnapshot {
  remember?: boolean
  username?: string
  password?: string
}

interface LoginVerifyImageData {
  uuid?: string
  imgBase64?: string
  [key: string]: unknown
}

interface LoginVerifyState {
  requireImageCaptcha: boolean
  requireTwoFactor: boolean
  requireTurnstile: boolean
  turnstileSiteKey: string
  ipLocked: boolean
  retryAfterSeconds: number
}

interface LoginVerifyModeResponse {
  data: string | Partial<LoginVerifyState> | null
}

interface LoginVerifyImageResponse {
  data: LoginVerifyImageData
}

const defaultVerifyState = (): LoginVerifyState => ({
  requireImageCaptcha: false,
  requireTwoFactor: false,
  requireTurnstile: false,
  turnstileSiteKey: '',
  ipLocked: false,
  retryAfterSeconds: 0,
})

const normalizeVerifyState = (data: string | Partial<LoginVerifyState> | null | undefined) => {
  if (typeof data === 'string') {
    return {
      requireImageCaptcha: data === 'image',
      requireTwoFactor: data === '2fa',
      requireTurnstile: false,
      turnstileSiteKey: '',
      ipLocked: false,
      retryAfterSeconds: 0,
    }
  }

  if (!data || typeof data !== 'object') {
    return defaultVerifyState()
  }

  return {
    requireImageCaptcha: data.requireImageCaptcha === true,
    requireTwoFactor: data.requireTwoFactor === true,
    requireTurnstile: data.requireTurnstile === true,
    turnstileSiteKey: typeof data.turnstileSiteKey === 'string' ? data.turnstileSiteKey : '',
    ipLocked: data.ipLocked === true,
    retryAfterSeconds:
      typeof data.retryAfterSeconds === 'number' && data.retryAfterSeconds > 0
        ? Math.floor(data.retryAfterSeconds)
        : 0,
  }
}

export default function useLoginVerify(
  username: Ref<string>,
  rememberedSnapshot?: RememberedSnapshot,
  focusVerifyInput?: () => void,
  onVerifyModeChange?: () => void
) {
  const verifyState = ref<LoginVerifyState>(defaultVerifyState())
  const loginVerifyCodeImgData = ref<LoginVerifyImageData>({})
  const loginRetryAfterSeconds = ref(0)

  let hasAutoFocusedVerifyCode = false
  let retryTimer: ReturnType<typeof setInterval> | null = null

  const requireImageCaptcha = computed(() => verifyState.value.requireImageCaptcha)
  const requireTwoFactor = computed(() => verifyState.value.requireTwoFactor)
  const requireTurnstile = computed(() => verifyState.value.requireTurnstile)
  const turnstileSiteKey = computed(() => verifyState.value.turnstileSiteKey)
  const isLoginLocked = computed(() => verifyState.value.ipLocked)

  const clearRetryTimer = () => {
    if (!retryTimer) {
      return
    }
    clearInterval(retryTimer)
    retryTimer = null
  }

  const setLoginRetryAfterSeconds = (seconds: number) => {
    clearRetryTimer()
    loginRetryAfterSeconds.value = Math.max(0, Math.floor(seconds || 0))
    verifyState.value.ipLocked = loginRetryAfterSeconds.value > 0

    if (loginRetryAfterSeconds.value <= 0) {
      return
    }

    retryTimer = setInterval(() => {
      if (loginRetryAfterSeconds.value <= 1) {
        clearRetryTimer()
        loginRetryAfterSeconds.value = 0
        verifyState.value.ipLocked = false
        return
      }
      loginRetryAfterSeconds.value -= 1
    }, 1000)
  }

  const tryAutoFocusVerifyCode = (currentUsername: string, currentPassword: string) => {
    if (hasAutoFocusedVerifyCode) return
    if (!rememberedSnapshot?.remember) return
    if (
      !rememberedSnapshot.username ||
      !rememberedSnapshot.password ||
      currentUsername !== rememberedSnapshot.username ||
      currentPassword !== rememberedSnapshot.password
    ) {
      return
    }
    if (!requireImageCaptcha.value && !requireTwoFactor.value) {
      return
    }
    nextTick(() => {
      focusVerifyInput?.()
    })
    hasAutoFocusedVerifyCode = true
  }

  let latestModeRequest = 0
  const loadLoginVerifyMode = (currentUsername: string, currentPassword: string) => {
    const requestId = ++latestModeRequest
    return loginVerifyModeReq(unref(username)).then((res: LoginVerifyModeResponse) => {
      if (requestId !== latestModeRequest) return verifyState.value
      const oldRequireImageCaptcha = requireImageCaptcha.value
      verifyState.value = normalizeVerifyState(res.data)

      if (verifyState.value.retryAfterSeconds > 0) {
        setLoginRetryAfterSeconds(verifyState.value.retryAfterSeconds)
      } else if (!verifyState.value.ipLocked) {
        setLoginRetryAfterSeconds(0)
      }

      if (!oldRequireImageCaptcha && requireImageCaptcha.value) {
        loadLoginVerifyCodeImgData()
      }
      if (!requireImageCaptcha.value) {
        loginVerifyCodeImgData.value = {}
      }

      tryAutoFocusVerifyCode(currentUsername, currentPassword)
      onVerifyModeChange?.()
      return verifyState.value
    })
  }

  const loadLoginVerifyCodeImgData = () => {
    return loginVerifyImgReq().then((res: LoginVerifyImageResponse) => {
      loginVerifyCodeImgData.value = res.data
      return res.data
    })
  }

  const loginRetryAfterText = computed(() => {
    const seconds = loginRetryAfterSeconds.value
    if (seconds <= 0) return '稍后'
    if (seconds < 60) return `${seconds} 秒`
    const minutes = Math.floor(seconds / 60)
    const remainSeconds = seconds % 60
    return remainSeconds > 0 ? `${minutes} 分 ${remainSeconds} 秒` : `${minutes} 分钟`
  })

  const verifyFieldRules: FormRules = {
    twoFactorCode: [
      {
        validator: (_rule, value, callback) => {
          requireTwoFactor.value && !value ? callback(new Error('请输入双因素动态码')) : callback()
        },
      },
    ],
    captchaCode: [
      {
        validator: (_rule, value, callback) => {
          requireImageCaptcha.value && !value ? callback(new Error('请输入图形验证码')) : callback()
        },
      },
    ],
    turnstileToken: [
      {
        validator: (_rule, value, callback) => {
          requireTurnstile.value && !value ? callback(new Error('请完成人机验证')) : callback()
        },
      },
    ],
  }

  const cleanup = () => {
    clearRetryTimer()
  }

  return {
    verifyState,
    requireImageCaptcha,
    requireTwoFactor,
    requireTurnstile,
    turnstileSiteKey,
    isLoginLocked,
    loginRetryAfterSeconds,
    loginRetryAfterText,
    setLoginRetryAfterSeconds,
    verifyFieldRules,
    loginVerifyCodeImgData,
    loadLoginVerifyMode,
    loadLoginVerifyCodeImgData,
    cleanup,
  }
}
