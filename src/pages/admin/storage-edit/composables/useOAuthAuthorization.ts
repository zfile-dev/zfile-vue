import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useDebounceFn } from '@vueuse/core'
import { createOAuthAuthorizationReq, exchangeOAuthTokenReq } from '~/api/tools/tools-oauth'
import type {
  OAuthApplication,
  OAuthAuthorization,
  OAuthCredentialResult,
} from '~/types/admin/storage-oauth'
import { getErrorMessage } from '~/utils/http-error'
import { copyToClipboard } from '~/utils'
import {
  checkOAuthResult,
  parseOAuthTokens,
  validateOAuthTokens,
} from '../components/oauth-authorization'

export function useOAuthAuthorization(
  props: OAuthApplication & { visible: boolean; currentProxyId?: number },
  complete: (result: OAuthCredentialResult) => void
) {
  const mode = ref<string | number>('url')
  const session = ref<OAuthAuthorization>()
  const started = ref(false)
  const preparing = ref(false)
  const exchanging = ref(false)
  const callback = ref('')
  const proxyId = ref<number>()
  const accessToken = ref('')
  const refreshToken = ref('')
  const expiresAt = ref<number | null>(null)
  const bulkText = ref('')
  const bulkOpen = ref(false)
  const error = ref('')
  const authorizationError = ref('')
  const copyHint = ref('')
  const attempted = ref('')
  const isBaidu = computed(() => props.type === 'baidu-netdisk')
  const parsed = computed(() => checkOAuthResult(callback.value, isBaidu.value, session.value))
  const valid = computed(
    () =>
      !!parsed.value.value && !parsed.value.error && parsed.value.checks.every((check) => check.ok)
  )
  let generation = 0
  let disposed = false

  async function prepare() {
    if (disposed) return
    const current = ++generation
    preparing.value = true
    session.value = undefined
    authorizationError.value = ''
    try {
      const response = await createOAuthAuthorizationReq({
        type: props.type,
        clientId: props.clientId,
        clientSecret: props.clientSecret,
        redirectUri: isBaidu.value ? '' : props.redirectUri,
      })
      if (current === generation && props.visible) session.value = response.data
    } catch (cause) {
      if (current === generation)
        authorizationError.value = getErrorMessage(
          cause,
          '无法生成授权链接，请检查应用配置后重试。'
        )
    } finally {
      if (current === generation) preparing.value = false
    }
  }

  async function exchange() {
    if (
      disposed ||
      !props.visible ||
      mode.value !== 'url' ||
      !valid.value ||
      exchanging.value ||
      !session.value ||
      attempted.value === parsed.value.value
    )
      return
    const current = generation
    attempted.value = parsed.value.value
    exchanging.value = true
    error.value = ''
    const selectedProxyId = proxyId.value
    try {
      const response = await exchangeOAuthTokenReq({
        type: props.type,
        callbackUrl: parsed.value.value,
        state: session.value.state,
        proxyId: selectedProxyId,
      })
      if (current !== generation || !props.visible) return
      const tokenError = validateOAuthTokens(response.data.accessToken, response.data.refreshToken)
      if (tokenError) throw new Error(tokenError)
      complete({ ...response.data, method: 'exchange', proxyId: selectedProxyId })
    } catch (cause) {
      if (current === generation) error.value = getErrorMessage(cause, '换取令牌失败，请重新授权。')
    } finally {
      if (current === generation) exchanging.value = false
    }
  }

  const submitLater = useDebounceFn(exchange, 450)
  watch(callback, () => {
    error.value = ''
    if (!exchanging.value) submitLater()
  })

  watch(session, (value) => {
    if (value && callback.value) submitLater()
  })
  watch(
    [accessToken, refreshToken],
    () => {
      expiresAt.value = null
    },
    { flush: 'sync' }
  )

  function openAuthorization() {
    if (!session.value || exchanging.value) return
    window.open(session.value.authorizationUrl, '_blank', 'noopener,noreferrer')
    started.value = true
  }

  async function restart() {
    copyHint.value = ''
    callback.value = ''
    attempted.value = ''
    error.value = ''
    started.value = false
    await prepare()
  }

  async function copyAuthorization() {
    if (session.value && (await copyToClipboard(session.value.authorizationUrl, false)))
      copyHint.value = '授权链接已复制'
  }

  async function paste() {
    try {
      callback.value = await navigator.clipboard.readText()
      await exchange()
    } catch {
      error.value = '无法读取剪贴板，请在输入框中按 Ctrl+V / ⌘V 粘贴。'
    }
  }

  function parseBulk() {
    try {
      const tokens = parseOAuthTokens(bulkText.value)
      accessToken.value = tokens.accessToken
      refreshToken.value = tokens.refreshToken
      expiresAt.value = tokens.expiresIn ?? null
      bulkOpen.value = false
      bulkText.value = ''
      error.value = ''
    } catch (cause) {
      error.value =
        cause instanceof SyntaxError
          ? '授权结果格式不正确，请粘贴完整 JSON，或分别填写两个令牌。'
          : getErrorMessage(cause, '授权结果格式不正确。')
    }
  }

  function importTokens() {
    error.value = validateOAuthTokens(accessToken.value, refreshToken.value)
    if (!error.value && !isBaidu.value)
      complete({
        accessToken: accessToken.value.trim(),
        refreshToken: refreshToken.value.trim(),
        expiresIn: expiresAt.value,
        method: 'import',
      })
  }

  watch(
    () => props.visible,
    (visible) => {
      generation++
      mode.value = 'url'
      callback.value = ''
      accessToken.value = ''
      refreshToken.value = ''
      bulkText.value = ''
      bulkOpen.value = false
      expiresAt.value = null
      started.value = false
      attempted.value = ''
      error.value = ''
      copyHint.value = ''
      session.value = undefined
      exchanging.value = false
      preparing.value = false
      if (visible) {
        proxyId.value = props.currentProxyId
        prepare()
      }
    },
    { immediate: true }
  )
  watch(mode, (value) => {
    error.value = ''
    if (value === 'url' && callback.value) submitLater()
  })
  onBeforeUnmount(() => {
    disposed = true
    generation++
  })

  return {
    mode,
    session,
    started,
    preparing,
    exchanging,
    callback,
    proxyId,
    accessToken,
    refreshToken,
    bulkText,
    bulkOpen,
    error,
    authorizationError,
    copyHint,
    attempted,
    isBaidu,
    parsed,
    valid,
    prepare,
    exchange,
    openAuthorization,
    restart,
    copyAuthorization,
    paste,
    parseBulk,
    importTokens,
  }
}
