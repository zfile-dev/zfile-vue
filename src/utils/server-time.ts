import { formatLocalDateTime } from './models/time'

// 分享和邀请码接口使用不带偏移量的 GMT+8 时间字符串，日期选择器使用本地 Date。
export const formatServerTime = (date: Date) =>
  new Date(date.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ')

export const parseServerTime = (value: string) => Date.parse(value.replace(' ', 'T') + '+08:00')

export const serverTimeToLocal = (value?: string | null) =>
  value ? formatLocalDateTime(parseServerTime(value)) : null
