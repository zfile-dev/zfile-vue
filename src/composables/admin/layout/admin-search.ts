import type { EventBusKey } from '@vueuse/core'
import adminSearchIndex from 'virtual:admin-search-index'

export interface AdminSearchTarget {
  id: string
  type: 'page' | 'tab' | 'section' | 'field'
  title: string
  parent?: string
  group: string
  path: string
  tab?: string
  focus: string
  context?: string
  keywords?: string[]
  anchors?: string[]
}

export const adminSearchSelection: EventBusKey<AdminSearchTarget> = Symbol('admin-search-selection')

export interface AdminSearchPinyin {
  full: string
  initials: string
}

export interface AdminSearchResult {
  items: AdminSearchTarget[]
  total: number
}

interface AdminMenuItemLike {
  name: string
  href: string
  keywords?: string[]
}

interface AdminMenuGroupLike {
  title: string
  items: AdminMenuItemLike[]
}

interface PreparedTarget {
  target: AdminSearchTarget
  order: number
  title: string
  keywords: string
  context: string
}

const ACCOUNT_SEARCH_GROUPS: AdminMenuGroupLike[] = [
  {
    title: '账号',
    items: [{ name: '我的账户', href: '/admin/my-account', keywords: ['个人信息', '修改密码'] }],
  },
]

const TYPE_WEIGHT: Record<AdminSearchTarget['type'], number> = {
  page: 0,
  tab: 1,
  section: 2,
  field: 3,
}

const normalize = (value: string) => value.toLocaleLowerCase().replace(/\s+/g, '')

const joinFields = (values: Array<string | undefined>) =>
  values
    .filter((value): value is string => !!value)
    .map(normalize)
    .join('|')

export const buildAdminSearchTargets = (menuGroups: AdminMenuGroupLike[]) => {
  const targets: AdminSearchTarget[] = []

  ;[...menuGroups, ...ACCOUNT_SEARCH_GROUPS].forEach((group) => {
    group.items.forEach((item) => {
      targets.push({
        id: `page:${item.href}`,
        type: 'page',
        title: item.name,
        group: group.title,
        path: item.href,
        focus: 'page',
        keywords: item.keywords,
      })

      adminSearchIndex[item.href]?.forEach((entry) => {
        if (entry.title === item.name) return
        targets.push({
          ...entry,
          id: [entry.type, item.href, entry.tab, entry.context, entry.title]
            .filter(Boolean)
            .join(':'),
          focus: entry.type === 'tab' && entry.tab ? entry.tab : entry.title,
          parent: item.name,
          group: group.title,
          path: item.href,
        })
      })
    })
  })

  return targets
}

export const prepareAdminSearchTargets = (targets: AdminSearchTarget[]): PreparedTarget[] =>
  targets.map((target, order) => ({
    target,
    order,
    title: normalize(target.title),
    keywords: joinFields(target.keywords || []),
    context: joinFields([target.parent, target.context, target.group]),
  }))

const isPinyinToken = (token: string) => /^[a-z]+$/.test(token)

export const searchAdminTargets = (
  prepared: PreparedTarget[],
  keyword: string,
  pinyin?: Map<string, AdminSearchPinyin>,
  limit = 20
): AdminSearchResult => {
  const tokens = keyword.toLocaleLowerCase().split(/\s+/).filter(Boolean)
  if (!tokens.length) return { items: [], total: 0 }
  const query = tokens.join('')

  const matched: Array<{ item: PreparedTarget; score: number }> = []
  for (const item of prepared) {
    const titlePinyin = pinyin?.get(item.target.title)
    let weakest = 0
    const allMatched = tokens.every((token) => {
      const level = item.title.includes(token)
        ? 0
        : titlePinyin &&
            isPinyinToken(token) &&
            (titlePinyin.full.includes(token) || titlePinyin.initials.includes(token))
          ? 1
          : item.keywords.includes(token)
            ? 2
            : item.context.includes(token)
              ? 3
              : -1
      weakest = Math.max(weakest, level)
      return level >= 0
    })
    if (!allMatched) continue
    const score =
      item.title === query ? 0 : item.title.startsWith(query) ? 1 : weakest === 0 ? 2 : weakest + 2
    matched.push({ item, score })
  }

  matched.sort(
    (a, b) =>
      a.score - b.score ||
      TYPE_WEIGHT[a.item.target.type] - TYPE_WEIGHT[b.item.target.type] ||
      a.item.order - b.item.order
  )
  return { items: matched.slice(0, limit).map(({ item }) => item.target), total: matched.length }
}

export const loadAdminSearchPinyin = async (titles: string[]) => {
  const { pinyin } = await import('pinyin-pro')
  const convert = (title: string, pattern?: 'first') =>
    normalize(
      pinyin(title, {
        toneType: 'none',
        type: 'string',
        separator: '',
        nonZh: 'consecutive',
        pattern,
      })
    )
  return new Map<string, AdminSearchPinyin>(
    titles.map((title) => [title, { full: convert(title), initials: convert(title, 'first') }])
  )
}
