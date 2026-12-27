import { getErrorCode } from '~/utils/http-error'

export default function useSecondFactorCode() {
  const code = ref('')
  const codeError = ref('')
  // 身份校验可能先于验证方式查询返回，此时也要展示动态码输入框。
  const codeRequested = ref(false)
  const codeComplete = computed(() => /^\d{6}$/.test(code.value))

  watch(code, (value) => {
    if (value) codeError.value = ''
  })

  function resetCode() {
    codeRequested.value = false
    code.value = ''
    codeError.value = ''
  }

  function handleCodeError(error: unknown) {
    if (getErrorCode(error) !== '43010') return false
    codeRequested.value = true
    codeError.value = code.value ? '动态码有误，请重新输入。' : '请输入验证器中的 6 位动态码。'
    code.value = ''
    return true
  }

  return { code, codeError, codeComplete, codeRequested, resetCode, handleCodeError }
}
