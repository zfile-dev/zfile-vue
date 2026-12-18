import { expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, ref } from 'vue'
import useSettingsTurnstile from '~/composables/admin/useSettingsTurnstile'

vi.mock('~/composables/useDarks', () => ({ default: () => ({ isDark: ref(false) }) }))

it.each(['login_config', 'registration_config'])(
  '%s 解释组件报错，重置或验证成功后移除旧错误',
  async (action) => {
    vi.useFakeTimers()
    const render = vi.fn(() => 'widget')
    vi.stubGlobal('turnstile', { render, reset: vi.fn(), remove: vi.fn() })
    let state
    const wrapper = mount({
      setup() {
        state = useSettingsTurnstile(action, () => ({
          enabled: true,
          configured: true,
          site: 'test-site',
        }))
        return () => h('div', { ref: state.turnstileContainerRef })
      },
    })
    try {
      await vi.advanceTimersByTimeAsync(300)
      const options = render.mock.calls[0][1]
      options['error-callback']('110200')
      expect(state.turnstileError.value).toContain('当前域名未获授权')
      options.callback('proof')
      expect(state.turnstileError.value).toBe('')
      expect(state.verificationToken.value).toBe('proof')
      options['error-callback']('110110')
      expect(state.turnstileError.value).toContain('Site Key')
      expect(state.verificationToken.value).toBe('')
      await state.resetTurnstile()
      expect(state.turnstileError.value).toBe('')
      options['error-callback']('600010')
      expect(state.turnstileError.value).toBe('验证失败 (600010)')
    } finally {
      wrapper.unmount()
      vi.useRealTimers()
    }
  }
)
