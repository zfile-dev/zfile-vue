<template>
  <div class="shrink-0 space-y-3 border-b border-border p-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="font-medium text-primary">{{ title }}</h2>
      <div v-if="modeSwitchable" class="flex gap-2">
        <ElButton
          size="small"
          :type="mode === 'inspect' ? 'primary' : 'default'"
          :plain="mode !== 'inspect'"
          @click="mode = 'inspect'"
        >
          检查模式
        </ElButton>
        <ElButton
          size="small"
          :type="mode === 'preview' ? 'primary' : 'default'"
          :plain="mode !== 'preview'"
          @click="mode = 'preview'"
        >
          预览模式
        </ElButton>
      </div>
    </div>
    <ElSelect
      v-model="userId"
      filterable
      :filter-method="(query: string) => (userQuery = query)"
      :aria-label="userLabel"
      :placeholder="`选择${userLabel}`"
      class="w-full"
      @visible-change="userQuery = ''"
    >
      <template #prefix>
        <span class="mr-1 text-xs text-secondary">{{ userLabel }}</span>
      </template>
      <ElOption v-for="user in filteredUsers" :key="user.id" :label="user.label" :value="user.id">
        <div class="flex min-w-0 items-center justify-between gap-4">
          <span class="truncate">{{ user.label }}</span>
          <span v-if="user.secondary" class="truncate text-xs text-secondary">
            {{ user.secondary }}
          </span>
        </div>
      </ElOption>
    </ElSelect>
    <div v-if="time.options.value.length" class="space-y-2" :data-testid="timeTestId">
      <ElSelect
        :model-value="time.selected.value"
        aria-label="模拟时间"
        class="w-full"
        @update:model-value="time.select"
      >
        <template #prefix>
          <span class="mr-1 text-xs text-secondary">模拟时间</span>
        </template>
        <ElOption
          v-for="option in time.options.value"
          :key="option.value"
          :label="option.label"
          :value="option.value"
        />
        <ElOption label="自定义时间…" :value="CUSTOM_TIME" />
      </ElSelect>
      <ElDatePicker
        v-if="time.selected.value === CUSTOM_TIME"
        :model-value="time.customAt.value"
        type="datetime"
        value-format="YYYY-MM-DD HH:mm:ss"
        placeholder="选择模拟时间"
        aria-label="自定义模拟时间"
        style="--el-date-editor-width: 100%"
        @update:model-value="time.setCustomAt"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { CUSTOM_TIME } from '~/composables/admin/storage/useRulePreviewTime'
import type {
  RulePreviewMode,
  RulePreviewTime,
  RulePreviewUserOption,
} from '~/types/admin/rule-preview'

const props = withDefaults(
  defineProps<{
    title: string
    users: RulePreviewUserOption[]
    time: RulePreviewTime
    userLabel?: string
    modeSwitchable?: boolean
    timeTestId?: string
  }>(),
  { userLabel: '预览身份', modeSwitchable: false, timeTestId: undefined }
)

const userId = defineModel<number | undefined>('userId')
const mode = defineModel<RulePreviewMode>('mode', { default: 'inspect' })

const userQuery = ref('')
const filteredUsers = computed(() => {
  const query = userQuery.value.toLowerCase()
  return props.users.filter((user) =>
    `${user.label} ${user.secondary || ''}`.toLowerCase().includes(query)
  )
})
</script>
