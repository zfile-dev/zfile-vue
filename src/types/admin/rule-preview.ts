import type { ComputedRef, Ref } from 'vue'

export type RulePreviewMode = 'inspect' | 'preview'

export interface RulePreviewTimedRule {
  description?: string
  expression?: string
  effectiveStartTime?: string | null
  effectiveEndTime?: string | null
}

export interface RulePreviewTimeOption {
  value: string
  label: string
}

export interface RulePreviewTime {
  selected: Ref<string>
  customAt: Ref<string | undefined>
  options: ComputedRef<RulePreviewTimeOption[]>
  at: ComputedRef<string | undefined>
  atLabel: ComputedRef<string>
  select: (_value: string) => void
  setCustomAt: (_value?: string | null) => void
}

export interface RulePreviewUser {
  id: number
  username: string
  nickname?: string
}

export interface RulePreviewUserOption {
  id: number
  label: string
  secondary?: string
}

export interface RulePreviewResultBase {
  path: string
  rootPath: string
  truncated: boolean
  items: unknown[]
  current?: unknown
}
