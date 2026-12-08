import type {
  RulePreviewTime,
  RulePreviewTimeOption,
  RulePreviewTimedRule,
} from '~/types/admin/rule-preview'
import { formatLocalDateTime } from '~/utils/models/time'

const NOW = '__now'
export const CUSTOM_TIME = '__custom'

export const formatShortTime = (value: string) => {
  const [date = '', time = ''] = value.split(' ')
  const [, month, day] = date.split('-')
  return `${Number(month)}月${Number(day)}日 ${time.slice(0, 5)}`
}

const defaultRuleName = (rule: RulePreviewTimedRule) =>
  rule.description || rule.expression || '未命名规则'

export default function useRulePreviewTime<T extends RulePreviewTimedRule>(
  rules: () => T[],
  ruleName: (_rule: T) => string = defaultRuleName
): RulePreviewTime {
  const selected = ref<string>(NOW)
  const customAt = ref<string>()

  const options = computed<RulePreviewTimeOption[]>(() => {
    const timedRules = rules().filter((rule) => rule.effectiveStartTime || rule.effectiveEndTime)
    if (!timedRules.length) return []
    const result = [{ value: NOW, label: '现在' }]
    const seen = new Set<string>()
    timedRules.forEach((rule) => {
      const name = ruleName(rule)
      const points: Array<[string | null | undefined, string]> = [
        [rule.effectiveStartTime, '开始'],
        [rule.effectiveEndTime, '结束'],
      ]
      points.forEach(([value, action]) => {
        if (!value || seen.has(value)) return
        seen.add(value)
        result.push({ value, label: `${formatShortTime(value)} ·「${name}」${action}` })
      })
    })
    return result
  })

  const at = computed(() => {
    if (!options.value.length || selected.value === NOW) return undefined
    if (selected.value === CUSTOM_TIME) return customAt.value
    return selected.value
  })

  const atLabel = computed(() => (at.value ? formatShortTime(at.value) : ''))

  const select = (value: string) => {
    if (value === CUSTOM_TIME && !customAt.value) {
      customAt.value = formatLocalDateTime(new Date()) ?? undefined
    }
    selected.value = value
  }

  const setCustomAt = (value?: string | null) => {
    customAt.value = value || undefined
  }

  watch(options, (list) => {
    if (selected.value !== CUSTOM_TIME && !list.some((option) => option.value === selected.value)) {
      selected.value = NOW
    }
  })

  return { selected, customAt, options, at, atLabel, select, setCustomAt }
}
