import { inject, reactive, type InjectionKey } from 'vue'

export interface ServiceProbeResult {
  success: boolean
  reachable?: boolean
  message: string
  suggestion?: string | null
  version?: string | null
  costMs?: number
}

export type ProbeService = 'onlyoffice' | 'kkfileview'

interface ProbeEntry {
  key: string
  testing: boolean
  result: ServiceProbeResult | null
}

const BROWSER_PROBE_TIMEOUT = 5000

export const createServiceProbe = () => {
  const entries = reactive<Record<ProbeService, ProbeEntry>>({
    onlyoffice: { key: '', testing: false, result: null },
    kkfileview: { key: '', testing: false, result: null },
  })

  const run = async (
    service: ProbeService,
    key: string,
    runner: () => Promise<ServiceProbeResult>
  ) => {
    const entry = entries[service]
    entry.key = key
    entry.testing = true
    entry.result = null
    const result = await runner().catch(
      (e: any): ServiceProbeResult => ({ success: false, message: e?.message || '检测请求失败' })
    )
    if (entry.key !== key) return
    entry.result = result
    entry.testing = false
  }

  const ensure = (
    service: ProbeService,
    key: string,
    runner: () => Promise<ServiceProbeResult>
  ) => {
    if (entries[service].key === key) return
    run(service, key, runner)
  }

  const resultOf = (service: ProbeService, key: string) =>
    entries[service].key === key ? entries[service].result : null

  const testingOf = (service: ProbeService, key: string) =>
    entries[service].key === key && entries[service].testing

  return { run, ensure, resultOf, testingOf }
}

export type ServiceProbe = ReturnType<typeof createServiceProbe>

export const SERVICE_PROBE: InjectionKey<ServiceProbe> = Symbol('view-setting-service-probe')

export const useServiceProbe = () => inject(SERVICE_PROBE) ?? createServiceProbe()

export const probeFromBrowser = async (url: string): Promise<ServiceProbeResult> => {
  const blocked = window.location.protocol === 'https:' && /^http:\/\//i.test(url)
  if (blocked) {
    return { success: false, message: '站点使用 HTTPS，浏览器拦截了 HTTP 服务地址' }
  }
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), BROWSER_PROBE_TIMEOUT)
  const start = performance.now()
  try {
    await fetch(url, { mode: 'no-cors', cache: 'no-store', signal: controller.signal })
    return {
      success: true,
      message: '浏览器可以访问',
      costMs: Math.round(performance.now() - start),
    }
  } catch {
    return {
      success: false,
      message: controller.signal.aborted
        ? `浏览器访问超时（${BROWSER_PROBE_TIMEOUT / 1000} 秒）`
        : '浏览器无法访问该地址',
    }
  } finally {
    window.clearTimeout(timer)
  }
}
