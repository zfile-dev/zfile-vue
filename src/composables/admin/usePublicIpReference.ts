import { computed, onMounted, onScopeDispose, ref } from 'vue'

const publicIpServices = [
  { version: 'IPv4', url: 'https://api-ipv4.ip.sb/ip' },
  { version: 'IPv6', url: 'https://api-ipv6.ip.sb/ip' },
] as const

const publicIpTimeoutMs = 5000

export default function usePublicIpReference() {
  const addresses = ref<Partial<Record<'IPv4' | 'IPv6', string>>>({})
  const publicIpLoading = ref(false)
  const publicIpReferences = computed(() =>
    publicIpServices.flatMap(({ version }) => {
      const ip = addresses.value[version]
      return ip ? [{ version, ip }] : []
    })
  )
  let cancelLookup: (() => void) | undefined

  const refreshPublicIps = async () => {
    cancelLookup?.()
    addresses.value = {}
    publicIpLoading.value = true
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), publicIpTimeoutMs)
    const cancel = () => {
      controller.abort()
      clearTimeout(timeout)
    }
    cancelLookup = cancel

    try {
      // 公网探测仅作参考，IPv6 不可用或服务失败时不影响站点诊断。
      await Promise.allSettled(
        publicIpServices.map(async (service) => {
          const response = await fetch(service.url, {
            signal: controller.signal,
            cache: 'no-store',
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
          })
          if (!response.ok) throw new Error(`公网 IP 服务返回 HTTP ${response.status}`)
          const ip = (await response.text()).trim()
          if (service.version === 'IPv4') {
            const parts = ip.split('.')
            if (
              parts.length !== 4 ||
              parts.some((part) => !/^\d{1,3}$/.test(part) || Number(part) > 255)
            ) {
              throw new Error('公网 IP 服务未返回有效 IPv4 地址')
            }
          } else {
            if (!ip.includes(':') || !/^[0-9a-f:.]+$/i.test(ip)) {
              throw new Error('公网 IP 服务未返回有效 IPv6 地址')
            }
            new URL(`http://[${ip}]/`)
          }
          if (!controller.signal.aborted) addresses.value[service.version] = ip
        })
      )
    } finally {
      clearTimeout(timeout)
      if (cancelLookup === cancel) publicIpLoading.value = false
    }
  }

  onMounted(refreshPublicIps)
  onScopeDispose(() => cancelLookup?.())

  return { publicIpReferences, publicIpLoading, refreshPublicIps }
}
