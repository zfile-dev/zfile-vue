import type {
  ActionCatalogItem,
  MenuCustomConfig,
  MenuPartition,
  MenuPrimaryGroup,
} from '~/types/action-bar'

export const GROUP_ORDER: Record<string, number> = {
  account: 1,
  main: 2,
  link: 3,
  manage: 4,
  create: 5,
  view: 6,
  global: 7,
}

const groupRank = (id: string): number => GROUP_ORDER[id] ?? Number.MAX_SAFE_INTEGER

export const sortGroupIds = (ids: string[]): string[] =>
  [...ids].sort((a, b) => groupRank(a) - groupRank(b))

const dedupe = (keys: string[]): string[] => {
  const seen = new Set<string>()
  const result: string[] = []
  for (const key of keys) {
    if (!seen.has(key)) {
      seen.add(key)
      result.push(key)
    }
  }
  return result
}

export const keysToGroups = (
  keys: string[],
  groupOf: (key: string) => string | undefined
): MenuPrimaryGroup[] => {
  const buckets = new Map<string, string[]>()
  for (const key of dedupe(keys)) {
    const id = groupOf(key) || 'main'
    const bucket = buckets.get(id)
    if (bucket) {
      bucket.push(key)
    } else {
      buckets.set(id, [key])
    }
  }
  return sortGroupIds([...buckets.keys()]).map((id) => ({
    id,
    keys: buckets.get(id) ?? [],
  }))
}

export const flattenVisibleGroups = (groups: MenuPrimaryGroup[]): string[] => {
  const result: string[] = []
  for (const group of groups) {
    if (group.hidden) {
      continue
    }
    result.push(...group.keys)
  }
  return result
}

/** 旧配置按内置分组迁移，已有分组保留用户顺序。可提升的子项只参与合法性校验，不会自动加入主栏。 */
export const resolveMenuConfig = (
  config: MenuCustomConfig,
  catalog: ActionCatalogItem[],
  promotableKeys: Set<string> = new Set()
): MenuPartition => {
  const groupMap = new Map(catalog.map((item) => [item.key, item.group]))
  const catalogKeys = new Set(groupMap.keys())
  const validKeys = new Set<string>([...catalogKeys, ...promotableKeys])
  const groupOf = (key: string): string | undefined => groupMap.get(key)

  let baseGroups: MenuPrimaryGroup[]
  if (config.primaryGroups && config.primaryGroups.length > 0) {
    baseGroups = config.primaryGroups.map((group) => ({
      id: group.id,
      hidden: group.hidden,
      keys: dedupe(group.keys).filter((key) => validKeys.has(key)),
    }))
  } else if (config.primary && config.primary.length > 0) {
    baseGroups = keysToGroups(
      config.primary.filter((key) => validKeys.has(key)),
      groupOf
    )
  } else {
    baseGroups = []
  }

  const more = dedupe(config.more || []).filter((key) => validKeys.has(key))
  const hidden = dedupe(config.hidden || []).filter((key) => validKeys.has(key))

  const known = new Set<string>([...baseGroups.flatMap((group) => group.keys), ...more, ...hidden])
  const freshByGroup = new Map<string, string[]>()
  for (const item of catalog) {
    if (known.has(item.key)) {
      continue
    }
    const bucket = freshByGroup.get(item.group)
    if (bucket) {
      bucket.push(item.key)
    } else {
      freshByGroup.set(item.group, [item.key])
    }
  }
  const groupIndex = new Map(baseGroups.map((group, index) => [group.id, index]))
  for (const [id, keys] of freshByGroup) {
    const index = groupIndex.get(id)
    if (index != null) {
      baseGroups[index] = { ...baseGroups[index], keys: [...baseGroups[index].keys, ...keys] }
    } else {
      baseGroups.push({ id, keys })
    }
  }

  const shouldSortGroups = !(config.primaryGroups && config.primaryGroups.length > 0)
  const primaryGroups = baseGroups.filter((group) => group.keys.length > 0)
  if (shouldSortGroups) {
    primaryGroups.sort((a, b) => groupRank(a.id) - groupRank(b.id))
  }

  return {
    primaryGroups,
    more,
    hidden,
    ...(config.subOrders ? { subOrders: config.subOrders } : {}),
    ...(config.moreOrder
      ? { moreOrder: dedupe(config.moreOrder).filter((key) => validKeys.has(key)) }
      : {}),
  }
}

export const hasMenuConfig = (config: MenuCustomConfig): boolean =>
  config.enabled &&
  ((config.primaryGroups?.length ?? 0) > 0 ||
    (config.primary?.length ?? 0) > 0 ||
    config.more.length > 0 ||
    config.hidden.length > 0)

export const partitionToConfig = (partition: MenuPartition): MenuCustomConfig => ({
  enabled: true,
  primaryGroups: partition.primaryGroups.map((group) => ({
    id: group.id,
    keys: [...group.keys],
    ...(group.hidden ? { hidden: true } : {}),
  })),
  more: [...partition.more],
  hidden: [...partition.hidden],
  ...(partition.moreOrder ? { moreOrder: [...partition.moreOrder] } : {}),
  primary: [],
  ...(partition.subOrders
    ? {
        subOrders: Object.fromEntries(
          Object.entries(partition.subOrders).map(([parent, keys]) => [parent, [...keys]])
        ),
      }
    : {}),
})

export const orderMenuSubItems = <T extends { key: string }>(
  items: T[],
  keys: string[] | undefined
): T[] => {
  if (!keys?.length) return items
  const rank = new Map(keys.map((key, index) => [key, index]))
  return [...items].sort(
    (first, second) => (rank.get(first.key) ?? keys.length) - (rank.get(second.key) ?? keys.length)
  )
}
