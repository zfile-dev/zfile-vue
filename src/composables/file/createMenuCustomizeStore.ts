import { useStorage } from '@vueuse/core'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'
import type { ActionCatalogItem, MenuCustomConfig, MenuPartition } from '~/types/action-bar'
import {
  hasMenuConfig,
  keysToGroups,
  partitionToConfig,
  resolveMenuConfig,
} from '~/composables/file/menuCustomizeShared'

const createDefaultConfig = (): MenuCustomConfig => ({
  enabled: false,
  primaryGroups: [],
  more: [],
  hidden: [],
})

export const createMenuCustomizeStore = (storageKey: string) => {
  const config = useStorage<MenuCustomConfig>(storageKey, createDefaultConfig(), undefined, {
    mergeDefaults: true,
  })

  registerUserPreference({
    key: storageKey,
    ref: config,
  })

  const buildPartition = (
    catalog: ActionCatalogItem[],
    promotableSubKeys: Set<string> = new Set()
  ): MenuPartition => {
    const cfg = config.value
    if (hasMenuConfig(cfg)) {
      return resolveMenuConfig(cfg, catalog, promotableSubKeys)
    }
    const groupMap = new Map(catalog.map((item) => [item.key, item.group]))
    const sortedKeys = [...catalog].sort((a, b) => a.order - b.order).map((item) => item.key)
    return {
      primaryGroups: keysToGroups(sortedKeys, (key) => groupMap.get(key)),
      more: [],
      hidden: [],
    }
  }

  const saveConfig = (partition: MenuPartition) => {
    config.value = partitionToConfig(partition)
  }

  const resetConfig = () => {
    config.value = createDefaultConfig()
  }

  return { config, buildPartition, saveConfig, resetConfig }
}
