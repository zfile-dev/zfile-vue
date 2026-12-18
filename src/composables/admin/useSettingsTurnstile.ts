import { computed, onBeforeUnmount, ref, watch } from 'vue'
import useTurnstile from '~/composables/auth/useTurnstile'
import { turnstileErrors } from './settingValidation'

const invalidSiteKey = 'Site Key 无效，请核对 Cloudflare 中的 Site Key'
const widgetErrors = {
  '110100': invalidSiteKey,
  '110110': invalidSiteKey,
  '400020': invalidSiteKey,
  '400021': 'Site Key 与验证脚本的区域不匹配，请检查 Turnstile 区域设置',
  '400070': 'Site Key 已停用，请在 Cloudflare 中启用或更换',
  '110200': '当前域名未获授权，请在 Cloudflare Turnstile 中添加当前域名',
  '110600': '验证超时，请检查设备时间后重试',
  '110620': '验证超时，请重新验证',
  '200100': '请检查设备时间并清除浏览器缓存后重试',
  '200500': '验证组件加载失败，请检查浏览器能否访问 challenges.cloudflare.com',
}

interface TurnstileSettings {
  enabled: boolean
  site: string
  configured?: boolean
  secret?: string
  clear?: boolean
  savedEnabled?: boolean
  savedSite?: string
}

export default function useSettingsTurnstile(
  action: 'login_config' | 'registration_config',
  read: () => TurnstileSettings
) {
  const turnstileContainerRef = ref<HTMLElement>()
  const widget = useTurnstile(turnstileContainerRef, action, widgetErrors)
  const input = computed(read)
  const isTurnstileVerificationRequired = computed(() => {
    const fields = input.value
    return (
      fields.enabled &&
      !Object.keys(turnstileErrors(fields)).length &&
      (!fields.savedEnabled || fields.site !== fields.savedSite || !!fields.secret?.trim())
    )
  })
  const verificationToken = computed(() =>
    isTurnstileVerificationRequired.value ? widget.turnstileToken.value : undefined
  )
  const errors = computed(() =>
    turnstileErrors({
      ...input.value,
      verify: isTurnstileVerificationRequired.value,
      token: verificationToken.value,
    })
  )
  watch(
    [isTurnstileVerificationRequired, () => input.value.site, () => input.value.secret],
    ([required, site]) => {
      widget.turnstileToken.value = ''
      if (required) widget.scheduleTurnstileRender(site)
      else widget.cleanup()
    },
    { immediate: true, flush: 'post' }
  )
  onBeforeUnmount(widget.cleanup)
  return {
    turnstileContainerRef,
    isTurnstileVerificationRequired,
    verificationToken,
    errors,
    turnstileLoading: widget.turnstileLoading,
    turnstileError: widget.turnstileError,
    resetTurnstile: widget.resetTurnstile,
    retryTurnstile: widget.retryTurnstile,
  }
}
