import type { ActionCatalogItem, MenuPartition } from '~/types/action-bar'
import type {
  HeaderActionPartition,
  HeaderActionPresentation,
  HeaderActionZone,
} from '~/types/header-action'

export const HEADER_CUSTOMIZE_ACTION_KEY = 'header_customize'

export const canPlaceHeaderAction = (key: string, zone: HeaderActionZone): boolean =>
  key !== HEADER_CUSTOMIZE_ACTION_KEY || zone !== 'hidden'

export const defaultHeaderPartition = (catalog: ActionCatalogItem[]): HeaderActionPartition => {
  const available = new Set(catalog.map((item) => item.key))
  const primary = ['header_upload', 'header_new_folder', 'header_my_favorite'].filter((key) =>
    available.has(key)
  )
  return {
    primaryGroups: primary.length ? [{ id: 'header', keys: primary }] : [],
    more: catalog.filter((item) => !primary.includes(item.key)).map((item) => item.key),
    hidden: [],
    presentations: Object.fromEntries(catalog.map((item) => [item.key, 'icon' as const])),
  }
}

export const headerZoneKeys = (partition: MenuPartition, zone: HeaderActionZone): string[] => {
  if (zone === 'more') return [...partition.more]
  const keys = partition.primaryGroups
    .filter((group) => Boolean(group.hidden) === (zone === 'hidden'))
    .flatMap((group) => group.keys)
  return zone === 'hidden' ? [...keys, ...partition.hidden] : keys
}

export const placeHeaderAction = (
  partition: HeaderActionPartition,
  key: string,
  zone: HeaderActionZone,
  beforeKey?: string
): HeaderActionPartition => {
  if (!canPlaceHeaderAction(key, zone)) throw new Error('自定义操作栏不可隐藏')
  const next: HeaderActionPartition = {
    primaryGroups: partition.primaryGroups.map((group) => ({ ...group, keys: [...group.keys] })),
    more: [...partition.more],
    hidden: [...partition.hidden],
    presentations: { ...partition.presentations },
  }
  const allKeys = [
    ...next.primaryGroups.flatMap((group) => group.keys),
    ...next.more,
    ...next.hidden,
  ]
  if (!allKeys.includes(key)) throw new Error(`操作不存在：${key}`)
  if (beforeKey === key) return next
  if (beforeKey && !headerZoneKeys(next, zone).includes(beforeKey)) {
    throw new Error(`目标操作不在所选区域：${beforeKey}`)
  }
  next.primaryGroups.forEach((group) => {
    group.keys = group.keys.filter((item) => item !== key)
  })
  next.more = next.more.filter((item) => item !== key)
  next.hidden = next.hidden.filter((item) => item !== key)
  const group = next.primaryGroups.find(
    (item) =>
      Boolean(item.hidden) === (zone === 'hidden') && beforeKey && item.keys.includes(beforeKey)
  )
  if (zone !== 'more' && group) {
    group.keys.splice(group.keys.indexOf(beforeKey!), 0, key)
  } else if (zone === 'primary') {
    const lastGroup = next.primaryGroups.filter((item) => !item.hidden).at(-1)
    if (lastGroup) lastGroup.keys.push(key)
    else {
      let id = 'header'
      while (next.primaryGroups.some((item) => item.id === id)) id += '-custom'
      next.primaryGroups.push({ id, keys: [key] })
    }
  } else {
    const list = zone === 'more' ? next.more : next.hidden
    list.splice(beforeKey ? list.indexOf(beforeKey) : list.length, 0, key)
  }
  next.primaryGroups = next.primaryGroups.filter((item) => item.keys.length > 0)
  return next
}

export const setHeaderActionPresentation = (
  partition: HeaderActionPartition,
  key: string,
  presentation: HeaderActionPresentation
): HeaderActionPartition => {
  if (!Object.hasOwn(partition.presentations, key)) throw new Error(`操作不存在：${key}`)
  return { ...partition, presentations: { ...partition.presentations, [key]: presentation } }
}

export const fitHeaderActions = <T extends { key: string }>(
  actions: T[],
  widths: ReadonlyMap<string, number>,
  availableWidth: number,
  moreWidth: number,
  gap: number,
  hasMoreActions: boolean
) => {
  if (!hasMoreActions) {
    let fullWidth = Math.max(0, actions.length - 1) * gap
    let measured = true
    for (const action of actions) {
      const width = widths.get(action.key)
      if (width === undefined || width <= 0) {
        measured = false
        break
      }
      fullWidth += width
    }
    if (measured && fullWidth <= availableWidth) {
      return { primary: actions, overflow: [] }
    }
  }
  let remaining = availableWidth - moreWidth
  let count = 0
  for (const action of actions) {
    const width = widths.get(action.key)
    if (width === undefined || width <= 0 || width + gap > remaining) break
    remaining -= width + gap
    count++
  }
  return { primary: actions.slice(0, count), overflow: actions.slice(count) }
}
