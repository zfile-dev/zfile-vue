import type { AdminUserFilterValue, AdminUserOption } from '~/types/admin/user-filter'

export const userOptionLabel = (user: AdminUserOption): string =>
  `${user.nickname && user.nickname !== user.username ? `${user.nickname}（${user.username}）` : user.username} #${user.id}`

export const parseUserFilterInput = (input: string): AdminUserFilterValue => {
  const text = input.trim()
  if (!text) return null
  if (/^#\d+$/.test(text)) return { kind: 'id', id: text.slice(1), label: text }
  return { kind: 'keyword', keyword: input }
}

export const formatUserFilter = (value: unknown): string => {
  const filter = value as AdminUserFilterValue
  if (!filter) return ''
  return filter.kind === 'id' ? filter.label : `包含“${filter.keyword.trim()}”`
}

export const userFilterParams = (filter: AdminUserFilterValue) => {
  if (!filter) return {}
  return filter.kind === 'id' ? { userId: filter.id } : { userKeyword: filter.keyword.trim() }
}
