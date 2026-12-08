import type {
  ActionCatalogItem,
  FileActionCatalogItem,
  MenuEditorEntry,
  MenuEditorZone,
  MenuPartition,
  MenuSelectionScene,
} from '~/types/action-bar'
import { keysToGroups, orderMenuSubItems } from '~/composables/file/menuCustomizeShared'

export const defaultMenuPartition = (catalog: ActionCatalogItem[]): MenuPartition => {
  const actions = catalog.filter((item) => !item.parentKey)
  const groupMap = new Map(actions.map((item) => [item.key, item.group]))
  return {
    primaryGroups: keysToGroups(
      [...actions].sort((first, second) => first.order - second.order).map((item) => item.key),
      (key) => groupMap.get(key)
    ),
    more: [],
    hidden: [],
  }
}

export const createMenuEntries = (
  partition: MenuPartition,
  catalog: ActionCatalogItem[],
  separators: boolean
): MenuEditorEntry[] => {
  const entries: MenuEditorEntry[] = []
  const byKey = new Map(catalog.map((item) => [item.key, item]))
  const moreRank = new Map(partition.moreOrder?.map((key, index) => [key, index]))
  const append = (keys: string[], zone: MenuEditorZone) => {
    for (const key of keys) {
      const item = byKey.get(key)
      if (item) entries.push({ key, zone, parentKey: item.parentKey, moreOrder: moreRank.get(key) })
    }
  }
  const groups = partition.primaryGroups.filter((group) => !group.hidden)
  groups.forEach((group, index) => {
    append(group.keys, 'primary')
    if (separators && index < groups.length - 1)
      entries.push({ key: `separator:${index + 1}`, zone: 'primary', separator: true })
  })
  append(partition.more, 'more')
  append(
    [
      ...partition.hidden,
      ...partition.primaryGroups.filter((group) => group.hidden).flatMap((group) => group.keys),
    ],
    'hidden'
  )
  const placed = new Set(entries.map((entry) => entry.key))
  const parents = new Set(
    catalog.map((item) => item.parentKey).filter((parent): parent is string => parent !== undefined)
  )
  for (const parent of parents) {
    const children = orderMenuSubItems(
      catalog.filter((item) => item.parentKey === parent && !placed.has(item.key)),
      partition.subOrders?.[parent]
    )
    append(
      children.map((item) => item.key),
      'nested'
    )
  }
  return entries
}

const orderMoreEntries = (entries: MenuEditorEntry[]): MenuEditorEntry[] =>
  entries
    .filter((entry) => entry.zone === 'primary' || entry.zone === 'more')
    .sort(
      (first, second) =>
        (first.moreOrder ?? Number.MAX_SAFE_INTEGER) - (second.moreOrder ?? Number.MAX_SAFE_INTEGER)
    )

export const entriesToPartition = (entries: MenuEditorEntry[]): MenuPartition => {
  const groups: MenuPartition['primaryGroups'] = []
  let keys: string[] = []
  const finishGroup = () => {
    if (keys.length) groups.push({ id: `group:${groups.length + 1}`, keys })
    keys = []
  }
  for (const entry of entries.filter((item) => item.zone === 'primary')) {
    if (entry.separator) finishGroup()
    else keys.push(entry.key)
  }
  finishGroup()
  const subOrders: Record<string, string[]> = {}
  for (const entry of entries) {
    if (entry.zone === 'nested' && entry.parentKey)
      (subOrders[entry.parentKey] ??= []).push(entry.key)
  }
  return {
    primaryGroups: groups,
    more: entries.filter((entry) => entry.zone === 'more').map((entry) => entry.key),
    hidden: entries.filter((entry) => entry.zone === 'hidden').map((entry) => entry.key),
    subOrders,
    ...(entries.some((entry) => entry.moreOrder !== undefined)
      ? { moreOrder: orderMoreEntries(entries).map((entry) => entry.key) }
      : {}),
  }
}

export const menuEntriesIn = (
  entries: MenuEditorEntry[],
  zone: MenuEditorZone,
  capacity?: number,
  parent?: string
): MenuEditorEntry[] => {
  const primary = entries.filter((entry) => entry.zone === 'primary')
  if (zone === 'primary') return capacity === undefined ? primary : primary.slice(0, capacity)
  if (zone === 'more')
    return orderMoreEntries([
      ...(capacity === undefined ? [] : primary.slice(capacity)),
      ...entries.filter((entry) => entry.zone === 'more'),
    ])
  return entries.filter(
    (entry) => entry.zone === zone && (zone !== 'nested' || entry.parentKey === parent)
  )
}

export const filterMenuEntriesForScene = (
  entries: MenuEditorEntry[],
  catalog: FileActionCatalogItem[],
  scene: MenuSelectionScene | 'all'
): MenuEditorEntry[] => {
  if (scene === 'all') return entries
  const catalogMap = new Map(catalog.map((item) => [item.key, item]))
  const filtered = entries.filter((entry) => {
    if (entry.separator) return true
    const item = catalogMap.get(entry.key)
    if (!item) throw new Error(`找不到菜单操作：${entry.key}`)
    return item.selectionScenes.includes(scene)
  })
  const primary: MenuEditorEntry[] = []
  let separator: MenuEditorEntry | undefined
  for (const entry of filtered.filter((item) => item.zone === 'primary')) {
    if (entry.separator) {
      if (primary.length && !separator) separator = entry
    } else {
      if (separator) primary.push(separator)
      primary.push(entry)
      separator = undefined
    }
  }
  return [...primary, ...filtered.filter((entry) => entry.zone !== 'primary')]
}

export const canDropMenuEntry = (
  entry: MenuEditorEntry,
  zone: MenuEditorZone,
  catalog: ActionCatalogItem[],
  parent?: string
): boolean => {
  if (entry.separator) return zone === 'primary'
  const item = catalog.find((candidate) => candidate.key === entry.key)
  if (!item) return false
  if (item.noCollapse && zone !== 'primary') return false
  return zone !== 'nested' || (item.parentKey !== undefined && item.parentKey === parent)
}

export const moveMenuEntry = (
  entries: MenuEditorEntry[],
  key: string,
  zone: MenuEditorZone,
  before: string,
  capacity?: number,
  visibleEntries = entries
): MenuEditorEntry[] => {
  const source = entries.find((entry) => entry.key === key)
  if (!source) throw new Error(`找不到菜单操作：${key}`)
  if (key === before) return entries
  const originalPrimary = visibleEntries.filter((entry) => entry.zone === 'primary')
  const overflowIndex =
    capacity !== undefined && zone === 'more'
      ? originalPrimary.findIndex((entry) => entry.key === before)
      : -1
  if (overflowIndex >= 0 && capacity !== undefined && overflowIndex < capacity)
    throw new Error(`菜单落点不在更多区域：${before}`)
  const rest = entries.filter((entry) => entry.key !== key)
  const item = { ...source, zone }
  const primary = originalPrimary.filter((entry) => entry.key !== key)
  if (
    overflowIndex >= 0 &&
    capacity !== undefined &&
    originalPrimary.findIndex((entry) => entry.key === key) >= capacity
  )
    item.zone = 'primary'
  let index: number
  if (before) {
    index = rest.findIndex((entry) => entry.key === before)
    if (index < 0) throw new Error(`菜单落点不存在：${before}`)
  } else if (zone === 'primary' && capacity !== undefined) {
    const after = primary[Math.max(0, capacity - 1)]
    index = after ? rest.indexOf(after) : rest.length
  } else {
    const last = rest.findLast(
      (entry) => entry.zone === zone && (zone !== 'nested' || entry.parentKey === item.parentKey)
    )
    index = last ? rest.indexOf(last) + 1 : rest.length
  }
  rest.splice(index, 0, item)
  if (capacity !== undefined && (zone === 'primary' || zone === 'more')) {
    const moreKeys = orderMoreEntries(entries)
      .filter((entry) => entry.key !== key)
      .map((entry) => entry.key)
    let moreIndex = moreKeys.length
    if (before) moreIndex = moreKeys.indexOf(before)
    else if (zone === 'primary') {
      const next = rest.slice(index + 1).find((entry) => entry.zone === 'primary')
      const previous = rest.slice(0, index).findLast((entry) => entry.zone === 'primary')
      if (next) moreIndex = moreKeys.indexOf(next.key)
      else if (previous) moreIndex = moreKeys.indexOf(previous.key) + 1
    }
    if (moreIndex < 0) throw new Error(`菜单排序落点不存在：${before}`)
    moreKeys.splice(moreIndex, 0, key)
    const rank = new Map(moreKeys.map((itemKey, itemIndex) => [itemKey, itemIndex]))
    return rest.map((entry) =>
      entry.zone === 'primary' || entry.zone === 'more'
        ? { ...entry, moreOrder: rank.get(entry.key) }
        : entry
    )
  }
  return rest
}
