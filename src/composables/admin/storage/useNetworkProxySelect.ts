import { loadProxyListReq, checkProxyReq } from '~/api/admin/admin-proxy'
import type { NetworkProxyItem, ProxyCheckResult } from '~/types/admin/network-proxy'

type ProxyHealthState = 'idle' | 'checking' | 'ok' | 'fail'

export function useNetworkProxySelect() {
  const proxyOptions = ref<NetworkProxyItem[]>([])
  const proxyLoading = ref(false)
  const proxyHealthStates = reactive<Record<number, ProxyHealthState>>({})
  const proxyCheckResults = reactive<Record<number, ProxyCheckResult>>({})

  const loadProxyOptions = async () => {
    proxyLoading.value = true
    try {
      const res = await loadProxyListReq()
      proxyOptions.value = res?.data || []
    } catch {
      proxyOptions.value = []
    } finally {
      proxyLoading.value = false
    }
  }

  const checkProxyOption = async (proxyId: number) => {
    if (proxyHealthStates[proxyId] === 'checking') {
      return
    }
    proxyHealthStates[proxyId] = 'checking'
    try {
      const res = await checkProxyReq({ proxyId })
      const result = res?.data as ProxyCheckResult | undefined
      if (result) {
        proxyCheckResults[proxyId] = result
        proxyHealthStates[proxyId] = result.success ? 'ok' : 'fail'
      } else {
        proxyHealthStates[proxyId] = 'fail'
      }
    } catch {
      proxyHealthStates[proxyId] = 'fail'
    }
  }

  const onProxySelectVisibleChange = async (visible: boolean) => {
    if (!visible) {
      return
    }
    if (proxyOptions.value.length === 0) {
      await loadProxyOptions()
    }
    proxyOptions.value.forEach((option) => {
      void checkProxyOption(option.id)
    })
  }

  const proxyHealthBadgeType = (proxyId: number) => {
    switch (proxyHealthStates[proxyId]) {
      case 'ok':
        return 'success'
      case 'fail':
        return 'danger'
      case 'checking':
        return 'primary'
      default:
        return 'neutral'
    }
  }

  const proxyHealthLabel = (proxyId: number) => {
    switch (proxyHealthStates[proxyId]) {
      case 'ok':
        return `${proxyCheckResults[proxyId]?.costMs ?? 0}ms`
      case 'fail':
        return '不通'
      case 'checking':
        return '检测中'
      default:
        return ''
    }
  }

  return {
    proxyOptions,
    proxyLoading,
    proxyHealthStates,
    proxyCheckResults,
    loadProxyOptions,
    checkProxyOption,
    onProxySelectVisibleChange,
    proxyHealthBadgeType,
    proxyHealthLabel,
  }
}
