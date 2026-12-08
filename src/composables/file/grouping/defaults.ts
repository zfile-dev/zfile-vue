import type { TimeGroupRule } from './types'

export const defaultTimeRules: TimeGroupRule[] = [
  {
    id: 'today',
    label: '今天',
    enabled: true,
    order: 1,
    mode: 'relative',
    relativeValue: 1,
    relativeUnit: 'day',
  },
  {
    id: '7d',
    label: '近 7 天',
    enabled: true,
    order: 2,
    mode: 'relative',
    relativeValue: 7,
    relativeUnit: 'day',
  },
  {
    id: '30d',
    label: '近 30 天',
    enabled: true,
    order: 3,
    mode: 'relative',
    relativeValue: 30,
    relativeUnit: 'day',
  },
  {
    id: 'older',
    label: '更早',
    enabled: true,
    order: 4,
    mode: 'relative',
    relativeValue: 36500,
    relativeUnit: 'day',
  },
  {
    id: 'unknown',
    label: '未知时间',
    enabled: true,
    order: 999,
    mode: 'unknown',
    matchUnknown: true,
  },
]
