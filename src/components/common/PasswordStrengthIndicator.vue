<template>
  <div v-if="password" class="mt-3 w-full">
    <div class="mb-2 flex items-center justify-between gap-3 text-xs">
      <span class="text-secondary">密码强度</span>
      <span :class="strength.textClass">{{ strength.label }}</span>
    </div>
    <div class="flex gap-2">
      <div
        v-for="(_, index) in 3"
        :key="index"
        class="h-1 w-full rounded-full transition-colors duration-300"
        :class="index < strength.level ? strength.barClass : 'bg-border-light'"
      ></div>
    </div>
    <ul v-if="showChecklist" class="mt-2 space-y-1 text-xs leading-5">
      <li
        v-for="item in checklistItems"
        :key="item.key"
        class="flex items-center gap-1.5"
        :class="item.met ? 'text-success' : 'text-placeholder'"
      >
        <span class="inline-flex h-3.5 w-3.5 items-center justify-center">
          <i-heroicons-check v-if="item.met" class="h-3.5 w-3.5" />
          <span v-else class="h-1.5 w-1.5 rounded-full bg-placeholder"></span>
        </span>
        <span>{{ item.label }}</span>
      </li>
    </ul>
    <div v-if="showTip && !minLevel" class="mt-2 text-xs leading-5 text-secondary">
      建议同时包含字母、数字和符号，长度不少于 {{ minLength }} 位。
    </div>
    <div v-if="minLevel > 0 && meetsRequirements" class="mt-2 text-xs leading-5 text-success">
      {{ requirementHint }}
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  getPasswordRuleError,
  getPasswordStrengthItems,
  getPasswordStrengthLevel,
  PASSWORD_STRENGTH_LABELS,
} from '~/utils/password-strength'

interface StrengthResult {
  level: number
  label: string
  textClass: string
  barClass: string
}

const props = withDefaults(
  defineProps<{
    password: string
    showTip?: boolean
    minLevel?: number
    minLength?: number
    maxLength?: number
    showChecklist?: boolean
  }>(),
  {
    showTip: true,
    minLevel: 0,
    minLength: 8,
    maxLength: undefined,
    showChecklist: true,
  }
)

function getPasswordStrength(password: string): StrengthResult {
  const level = getPasswordStrengthLevel(password, props.minLength)
  if (level === 0) {
    return {
      level: 0,
      label: '未设置',
      textClass: 'text-placeholder',
      barClass: 'bg-border-light',
    }
  }

  if (level === 1) {
    return {
      level: 1,
      label: '较弱',
      textClass: 'text-danger',
      barClass: 'bg-danger',
    }
  }

  if (level === 2) {
    return {
      level: 2,
      label: '中等',
      textClass: 'text-warning',
      barClass: 'bg-warning',
    }
  }

  return {
    level: 3,
    label: '较强',
    textClass: 'text-success',
    barClass: 'bg-success',
  }
}

const strength = computed(() => getPasswordStrength(props.password))

const checklistItems = computed(() => getPasswordStrengthItems(props.password, props.minLength))

const meetsRequirements = computed(
  () =>
    getPasswordRuleError(props.password, props.minLevel, props.minLength, props.maxLength) === null
)

const requirementHint = computed(() => {
  const label = PASSWORD_STRENGTH_LABELS[props.minLevel] || ''
  return `已满足最低强度要求（${label}）`
})
</script>
