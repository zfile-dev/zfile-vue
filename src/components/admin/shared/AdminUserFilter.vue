<template>
  <div class="w-full">
    <el-autocomplete
      ref="autocomplete"
      v-model="input"
      class="w-full"
      :fetch-suggestions="fetchSuggestions"
      :debounce="0"
      :fit-input-width="true"
      clearable
      placeholder="用户名、昵称、拼音或 #ID"
      aria-label="用户筛选"
      @select="selectOption"
      @keyup.enter.stop
    >
      <template #suffix>
        <button
          type="button"
          aria-label="展开用户候选"
          @mousedown.prevent.stop
          @keydown.stop
          @keyup.stop
          @click="openOptions"
        >
          <ChevronDownIcon class="h-4 w-4" aria-hidden="true" />
        </button>
      </template>
      <template #default="{ item }">
        <div class="flex min-w-0 items-center justify-between gap-2">
          <span class="truncate" :title="item.value">{{ item.value }}</span>
          <span v-if="item.disabledUser" class="shrink-0 text-xs text-placeholder">已禁用</span>
        </div>
      </template>
    </el-autocomplete>
    <span v-if="error" class="text-xs text-danger">{{ error }}</span>
  </div>
</template>

<script setup lang="ts">
import { getUserOptionsReq } from '~/api/admin/admin-user'
import type { AutocompleteInstance } from 'element-plus'
import ChevronDownIcon from '~icons/heroicons/chevron-down'
import { createPinyinMatcher } from '~/composables/usePinyinSelectFilter'
import type { AdminUserFilterValue, AdminUserOption } from '~/types/admin/user-filter'
import { parseUserFilterInput, userOptionLabel } from '~/utils/admin-user-filter'

const model = defineModel<AdminUserFilterValue>({ required: true })
const autocomplete = ref<AutocompleteInstance>()
const input = computed({
  get: () => {
    const value = model.value
    return value?.kind === 'id' ? value.label : (value?.keyword ?? '')
  },
  set: (value: string) => {
    model.value = parseUserFilterInput(value)
  },
})

interface Suggestion {
  value: string
  filter: AdminUserFilterValue
  disabledUser?: boolean
}

const error = ref('')
const matcher = createPinyinMatcher()
let users: AdminUserOption[] | undefined
let pending: Promise<AdminUserOption[]> | undefined
let sequence = 0

const loadUsers = () => {
  if (users) return Promise.resolve(users)
  if (!pending) {
    pending = getUserOptionsReq()
      .then((response) => {
        users = response.data
        return users
      })
      .finally(() => {
        pending = undefined
      })
  }
  return pending
}

const suggest = async (query: string, callback: (_items: Suggestion[]) => void) => {
  const current = ++sequence
  error.value = ''
  const keyword =
    model.value?.kind === 'id' && query === model.value.label && !query.startsWith('#')
      ? ''
      : query.trim()
  try {
    const options = await loadUsers()
    const matches = await Promise.all(
      options.map(async (user) => ({
        user,
        matched: await matcher.isMatchKeyword(
          keyword,
          `${userOptionLabel(user)} ${user.email ?? ''}`
        ),
      }))
    )
    if (current !== sequence) return
    const suggestions: Suggestion[] = matches
      .filter(({ matched }) => matched)
      .map(({ user }) => ({
        value: userOptionLabel(user),
        filter: { kind: 'id', id: user.id, label: userOptionLabel(user) },
        disabledUser: !user.enable,
      }))
    if (keyword) {
      const filter = parseUserFilterInput(keyword)
      suggestions.unshift({
        value: filter?.kind === 'id' ? `按用户 ID ${filter.id} 查询` : `按“${keyword}”模糊查询`,
        filter,
      })
    }
    callback(suggestions)
  } catch (cause) {
    if (current !== sequence) return
    console.error('加载用户筛选候选失败', cause)
    error.value = '用户候选加载失败，重新输入可重试；也可直接应用当前输入。'
    callback([])
  }
}

const selectOption = (item: Record<string, unknown>) => {
  model.value = (item as unknown as Suggestion).filter
}

const fetchSuggestions = (query: string, callback: (_items: Suggestion[]) => void) => {
  void suggest(query, callback)
}

const openOptions = () => {
  const control = autocomplete.value
  if (!control) return
  control.activated = true
  control.focus()
  control.getData(input.value)
}

onBeforeUnmount(() => {
  sequence += 1
})
</script>
