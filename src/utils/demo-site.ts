import useGlobalConfigStore from '~/stores/global-config'

export const demoScope = () => useGlobalConfigStore().zfileConfig.baseUrl || location.origin

export const demoKey = (key: string) => `zfile-demo:${encodeURIComponent(demoScope())}:${key}`

export function readDemoValue<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(demoKey(key))
  return raw == null ? fallback : JSON.parse(raw)
}

export function writeDemoValue<T>(key: string, value: T) {
  localStorage.setItem(demoKey(key), JSON.stringify(value))
}
