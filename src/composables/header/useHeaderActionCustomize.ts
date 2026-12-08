import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'
import type { ActionCatalogItem } from '~/types/action-bar'
import type { HeaderActionConfig, HeaderActionPartition } from '~/types/header-action'
import {
  hasMenuConfig,
  partitionToConfig,
  resolveMenuConfig,
} from '~/composables/file/menuCustomizeShared'
import {
  defaultHeaderPartition,
  HEADER_CUSTOMIZE_ACTION_KEY,
  headerZoneKeys,
  placeHeaderAction,
} from '~/utils/header-actions'

const STORAGE_KEY = 'zfile-header-action-custom'

const createDefaultConfig = (): HeaderActionConfig => ({
  enabled: false,
  primaryGroups: [],
  more: [],
  hidden: [],
  presentations: {},
})

const headerActionConfig = useStorage<HeaderActionConfig>(
  STORAGE_KEY,
  createDefaultConfig(),
  undefined,
  { mergeDefaults: true }
)

registerUserPreference({
  key: STORAGE_KEY,
  ref: headerActionConfig,
})

export const buildHeaderPartition = (catalog: ActionCatalogItem[]): HeaderActionPartition => {
  const cfg = headerActionConfig.value
  const defaults = defaultHeaderPartition(catalog)
  if (hasMenuConfig(cfg)) {
    const partition = {
      ...resolveMenuConfig(cfg, catalog),
      presentations: { ...defaults.presentations, ...cfg.presentations },
    }
    const customizeConfigured =
      cfg.primaryGroups?.some((group) => group.keys.includes(HEADER_CUSTOMIZE_ACTION_KEY)) ||
      cfg.primary?.includes(HEADER_CUSTOMIZE_ACTION_KEY) ||
      cfg.more.includes(HEADER_CUSTOMIZE_ACTION_KEY) ||
      cfg.hidden.includes(HEADER_CUSTOMIZE_ACTION_KEY)
    if (!customizeConfigured && catalog.some((item) => item.key === HEADER_CUSTOMIZE_ACTION_KEY)) {
      return placeHeaderAction(partition, HEADER_CUSTOMIZE_ACTION_KEY, 'more')
    }
    return partition
  }
  return defaults
}

export default function useHeaderActionCustomize() {
  const saveConfig = (partition: HeaderActionPartition) => {
    if (headerZoneKeys(partition, 'hidden').includes(HEADER_CUSTOMIZE_ACTION_KEY)) {
      throw new Error('自定义操作栏不可隐藏')
    }
    headerActionConfig.value = {
      ...partitionToConfig(partition),
      presentations: { ...partition.presentations },
    }
  }

  const resetConfig = () => {
    headerActionConfig.value = createDefaultConfig()
  }

  return {
    headerActionConfig,
    saveHeaderActionConfig: saveConfig,
    resetHeaderActionConfig: resetConfig,
  }
}
