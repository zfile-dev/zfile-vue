<template>
  <el-dropdown trigger="click" placement="bottom-end" :hide-on-click="false" @command="apply">
    <el-button size="small" :data-testid="testId">
      {{ text }}
      <i-heroicons-chevron-down class="ml-1 h-3.5 w-3.5 text-placeholder" aria-hidden="true" />
    </el-button>
    <template #dropdown>
      <el-dropdown-menu class="w-[24rem] max-w-[calc(100vw_-_2rem)]">
        <el-dropdown-item
          v-for="preset in presets"
          :key="preset.key"
          :command="preset.key"
          :disabled="isApplied(preset)"
          :data-testid="testId && `${testId}-${preset.key}`"
          class="whitespace-normal !leading-normal"
        >
          <div class="grid w-full grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 py-1">
            <span class="text-sm text-regular">{{ preset.label }}</span>
            <span
              class="row-span-2 self-center text-xs"
              :class="isApplied(preset) ? 'text-zp' : 'text-secondary'"
            >
              {{ isApplied(preset) ? `✓ 已${actionText}` : `+ ${actionText}` }}
            </span>
            <span class="flex min-w-0 items-baseline gap-2 text-xs leading-5 text-secondary">
              <code class="min-w-0 truncate font-mono">{{ summaryOf(preset) }}</code>
              <span v-if="countOf(preset) > SUMMARY_LIMIT" class="shrink-0">
                共 {{ countOf(preset) }} 条
              </span>
            </span>
          </div>
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<script setup lang="ts">
import { splitLines } from '../client-ip'

export interface RulePreset {
  key: string
  label: string
  rules: string
}

const SUMMARY_LIMIT = 3

const props = withDefaults(
  defineProps<{
    presets: RulePreset[]
    current?: string | null
    mode?: 'append' | 'replace'
    text?: string
    testId?: string
  }>(),
  { current: '', mode: 'append', text: '快速添加', testId: undefined }
)

const emit = defineEmits<{
  (_e: 'apply', _rules: string): void
}>()

const actionText = computed(() => (props.mode === 'replace' ? '填入' : '添加'))
const currentLines = computed(() => splitLines(props.current || ''))

const isApplied = (preset: RulePreset) => {
  const rules = splitLines(preset.rules)
  if (!rules.length) return true
  if (props.mode === 'replace') return rules.join('\n') === currentLines.value.join('\n')
  const existing = new Set(currentLines.value)
  return rules.every((rule) => existing.has(rule))
}

const countOf = (preset: RulePreset) => splitLines(preset.rules).length

const summaryOf = (preset: RulePreset) => {
  const rules = splitLines(preset.rules)
  const shown = rules.slice(0, SUMMARY_LIMIT).join('  ')
  return rules.length > SUMMARY_LIMIT ? `${shown} …` : shown
}

const apply = (key: string) => {
  const preset = props.presets.find((item) => item.key === key)
  if (preset && !isApplied(preset)) emit('apply', preset.rules)
}
</script>
