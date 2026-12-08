import { pinia } from '~/modules/pinia'
import { useAdminConfigStore } from '~/stores/admin-config'
import useStorageConfigStore from '~/stores/storage-config'
import { loadGlobalSiteConfigReq } from '~/api/home/home'
import { useToast } from '~/composables/useToast'
import useGlobalConfigStore from '~/stores/global-config'
import { getToken } from '~/utils/auth'

export class ConfigRefreshError extends Error {
  constructor(cause: unknown) {
    super('配置已保存，但重新加载失败，请刷新页面', { cause })
  }
}

const inFlightReads = new Map<string, Promise<{ data: any }>>()

const readScope = (key: string) =>
  JSON.stringify([key, useGlobalConfigStore(pinia).zfileConfig.baseUrl, getToken()])

export const readAdminConfig = <T extends { data: any }>(
  key: string,
  request: () => Promise<T>
): Promise<T> => {
  const scope = readScope(key)
  const inFlight = inFlightReads.get(scope)
  if (inFlight) return inFlight as Promise<T>

  const pending = request()
    .then((response) => {
      if (scope === readScope(key)) {
        useAdminConfigStore(pinia).updateConfig(key, response.data)
      }
      return response
    })
    .finally(() => {
      inFlightReads.delete(scope)
    })
  inFlightReads.set(scope, pending)
  return pending
}

export const saveAdminConfig = async <T>(
  request: Promise<T>,
  reloads: Array<() => Promise<unknown>>
): Promise<T> => {
  const response = await request
  await Promise.allSettled(inFlightReads.values())
  const results = await Promise.allSettled([
    ...reloads.map((reload) => reload()),
    loadGlobalSiteConfigReq().then((result) => {
      useStorageConfigStore(pinia).updateGlobalConfig(result.data)
    }),
  ])
  const failures = results.filter((result) => result.status === 'rejected')
  if (failures.length) {
    const error = new ConfigRefreshError(
      new AggregateError(failures.map((result) => result.reason))
    )
    useToast().error(error.message)
    throw error
  }
  return response
}
