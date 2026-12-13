<template>
  <div class="flex h-full flex-col">
    <AdminSettingLayout
      show-save-button
      show-reset-button
      :save-loading="saving"
      :save-disabled="!dirty || loading"
      :save-dirty="dirty"
      save-button-text="保存并生效"
      @reset="resetData"
      @save="saveData"
    >
      <div class="space-y-5">
        <AdminPageHeader title="过滤文件" back-to="/admin/storage-list">
          <template v-if="storageItem.name" #badge>
            <span
              class="max-w-[42vw] truncate border-l border-border pl-3 text-sm font-normal text-secondary"
              :title="storageItem.name"
              >{{ storageItem.name }}</span
            >
          </template>
        </AdminPageHeader>

        <div class="zf-storage-filter-editor grid min-h-0 gap-5">
          <StorageFilterPreview
            class="dark:!bg-transparent"
            :storage-id="routeStorageId"
            :storage-name="storageItem.name"
            :rules="normalizedRules"
            :dirty="dirty"
            @locate-rule="locateRule"
          />

          <section ref="rulePanelRef" class="zf-storage-filter-rules min-w-0">
            <div class="space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <h2 class="flex items-center gap-2 text-sm font-semibold text-primary">
                  <span
                    class="inline-flex size-8 items-center justify-center rounded-zf-md bg-zp/10 text-zp"
                    ><FunnelIcon class="size-4" aria-hidden="true"
                  /></span>
                  过滤规则
                  <span
                    class="rounded-zf-sm bg-zf-tile px-1.5 py-0.5 text-xs font-normal tabular-nums text-secondary"
                    >{{ list.length }}</span
                  >
                  <span v-if="pendingCount" class="text-xs font-normal text-secondary"
                    >{{ pendingCount }} 条待生效</span
                  >
                </h2>
                <ElDropdown trigger="click" @command="openCreate">
                  <ElButton type="primary" :icon="PlusIcon">
                    新增规则
                    <ChevronDownIcon class="ml-1 h-4 w-4" />
                  </ElButton>
                  <template #dropdown>
                    <ElDropdownMenu>
                      <ElDropdownItem command="path">路径规则</ElDropdownItem>
                      <ElDropdownItem command="extension" divided>
                        <span class="mr-3 flex-1">扩展名</span>
                        <ElTag type="info" effect="plain" size="small">所有目录</ElTag>
                      </ElDropdownItem>
                      <ElDropdownItem command="name">
                        <span class="mr-3 flex-1">名称包含</span>
                        <ElTag type="info" effect="plain" size="small">所有目录</ElTag>
                      </ElDropdownItem>
                      <ElDropdownItem command="glob" divided>Glob 表达式</ElDropdownItem>
                    </ElDropdownMenu>
                  </template>
                </ElDropdown>
              </div>

              <div
                v-loading="loading"
                class="overflow-hidden rounded-zf-lg border border-zf-edge bg-surface shadow-zf-frame"
                data-testid="storage-filter-rule-table"
              >
                <table
                  v-if="tableRows.length"
                  class="zf-storage-filter-table w-full table-fixed text-left text-sm"
                >
                  <thead class="bg-zf-tile text-xs text-secondary">
                    <tr>
                      <th>匹配条件</th>
                      <th class="w-44">规则效果</th>
                      <th class="w-44 text-center">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="row in tableRows"
                      :key="row.key"
                      :data-storage-filter-rule-index="row.index"
                      class="border-t border-border-light hover:bg-zf-hover"
                      :class="{ 'zf-flash-bg': row.index === highlightedIndex }"
                    >
                      <td :class="{ 'opacity-60': row.dimmed }">
                        <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span class="font-medium text-primary">{{ row.group }}</span>
                          <span v-if="row.subtitle" class="break-all text-xs text-secondary">{{
                            row.subtitle
                          }}</span>
                        </div>
                        <p
                          class="mt-1 break-all text-xs text-secondary"
                          :class="{ 'font-mono': row.kind === 'glob' }"
                          :title="row.rule.expression"
                        >
                          {{ describeFilterRuleTarget(row.rule) }}
                        </p>
                      </td>
                      <td :class="{ 'opacity-60': row.dimmed }">
                        <div class="flex flex-wrap items-center gap-1">
                          <ElTag
                            size="small"
                            effect="light"
                            :type="
                              row.rule.mode === 'hidden'
                                ? 'warning'
                                : getFilterModeMeta(row.rule.mode).tagType
                            "
                            >{{ getFilterModeMeta(row.rule.mode).label }}</ElTag
                          >
                          <RuleStatusBadge
                            v-if="hasEffectiveTime(row.rule)"
                            :start="row.rule.effectiveStartTime"
                            :end="row.rule.effectiveEndTime"
                            size="sm"
                          />
                        </div>
                        <div class="mt-1 text-xs text-secondary">
                          {{ hasEffectiveTime(row.rule) ? timeRangeText(row.rule) : '始终生效' }}
                        </div>
                      </td>
                      <td>
                        <div class="flex items-center justify-end gap-3 sm:justify-center">
                          <StorageRuleRowActions
                            @edit="openEdit(row.index)"
                            @copy="openCopy(row.index)"
                            @delete="deleteItem(row.index)"
                          />
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
                <ZEmptyState v-else illustration="rule" label="尚未配置过滤规则" compact />
              </div>

              <p class="text-xs leading-5 text-secondary">
                所有匹配的规则同时生效，与顺序无关。拥有「忽略隐藏」权限的用户不受这些规则限制。
              </p>
            </div>
          </section>
        </div>
      </div>
    </AdminSettingLayout>
  </div>

  <ExtensionSlot name="admin.storage-filter.tour" :storage-id="routeStorageId" />

  <StorageFilterRuleDialog
    v-model="dialogVisible"
    :rule="editingRule"
    :is-new="editingIndex === -1"
    :is-copy="copyAfterIndex !== -1"
    :storage-id="routeStorageId"
    :storage-name="storageItem.name"
    @confirm="applyRule"
  />
</template>

<script setup lang="ts">
import ZEmptyState from '~/components/ZEmptyState.vue'
import type { StorageSourceDetail } from '~/types/admin/storage'
import ChevronDownIcon from '~icons/heroicons/chevron-down'
import StorageRuleRowActions from '~/components/admin/storage-rule/StorageRuleRowActions.vue'
import FunnelIcon from '~icons/heroicons/funnel'
import PlusIcon from '~icons/heroicons/plus'

import RuleStatusBadge from '~/components/admin/storage-rule/RuleStatusBadge.vue'
import useStorageFilter, {
  type StorageFilterRule,
} from '~/composables/admin/storage/storage-filter'
import ExtensionSlot from '~/components/common/ExtensionSlot.vue'
import { getRuleEffectiveStatus } from '~/utils/models/rule-effective-status'
import StorageFilterPreview from '~/pages/admin/storage-filter/components/StorageFilterPreview.vue'
import StorageFilterRuleDialog from '~/pages/admin/storage-filter/components/StorageFilterRuleDialog.vue'
import {
  describeFilterRuleTarget,
  getFilterModeMeta,
  getFilterRuleKind,
  getPathScopeLabel,
  hasEffectiveTime,
  normalizeFilterRule,
  type StorageFilterRuleKind,
} from '~/pages/admin/storage-filter/components/storage-filter-rule'

const route = useRoute()
const routeStorageId = computed(() => String(route.params.storageId))

const { loading, saving, dirty, list, loadData, saveData, resetData, deleteItem } =
  useStorageFilter(route)

defineProps<{ storageItem: StorageSourceDetail }>()
const rulePanelRef = ref<HTMLElement>()
const highlightedIndex = ref<number>()
let highlightTimer: ReturnType<typeof setTimeout> | undefined

const dialogVisible = ref(false)
const editingIndex = ref(-1)
const copyAfterIndex = ref(-1)
const editingRule = ref<StorageFilterRule>()

const normalizedRules = computed(() => list.value.map(normalizeFilterRule))

const GROUPS: Array<{ key: string; title: string; kinds: StorageFilterRuleKind[] }> = [
  { key: 'path', title: '按路径', kinds: ['path'] },
  { key: 'global', title: '所有目录', kinds: ['extension', 'name'] },
  { key: 'glob', title: 'Glob 表达式', kinds: ['glob'] },
]

const tableRows = computed(() => {
  const rows = normalizedRules.value.map((rule, index) => {
    const kind = getFilterRuleKind(rule)
    const parts = [kind === 'path' ? getPathScopeLabel(rule.matchMode) : '', rule.description]
    return {
      dimmed: getRuleEffectiveStatus(rule.effectiveStartTime, rule.effectiveEndTime).dimmed,
      key: `rule-${index}`,
      index,
      kind,
      rule,
      subtitle: parts.filter(Boolean).join(' · '),
    }
  })
  return GROUPS.flatMap((group) => {
    const groupRows = rows.filter((row) => group.kinds.includes(row.kind))
    if (group.key === 'path') {
      groupRows.sort((a, b) => (a.rule.matchTarget || '').localeCompare(b.rule.matchTarget || ''))
    }
    return groupRows.map((row) => ({ ...row, group: group.title }))
  })
})

const pendingCount = computed(
  () =>
    list.value.filter(
      (rule) =>
        getRuleEffectiveStatus(rule.effectiveStartTime, rule.effectiveEndTime).code === 'pending'
    ).length
)

const formatDay = (value?: string) => {
  if (!value) return ''
  const [date = ''] = value.split(' ')
  const [, month, day] = date.split('-')
  return `${Number(month)}月${Number(day)}日`
}

const timeRangeText = (rule: StorageFilterRule) => {
  const start = formatDay(rule.effectiveStartTime)
  const end = formatDay(rule.effectiveEndTime)
  if (start && end) return `${start} – ${end}`
  if (start) return `${start}起`
  return `至 ${end}`
}

const openCreate = (kind: StorageFilterRuleKind) => {
  const matchMode = {
    path: 'FOLDER_AND_DESCENDANTS',
    extension: 'FILE_EXTENSION',
    name: 'FOLDER_NAME_CONTAINS',
    glob: 'CUSTOM_GLOB',
  }[kind] as StorageFilterRule['matchMode']
  editingIndex.value = -1
  copyAfterIndex.value = -1
  editingRule.value = {
    description: '',
    expression: '',
    matchMode,
    matchTarget: '',
    mode: 'hidden',
    storageId: routeStorageId.value,
  }
  dialogVisible.value = true
}

const openEdit = (index: number) => {
  editingIndex.value = index
  copyAfterIndex.value = -1
  editingRule.value = { ...normalizedRules.value[index]! }
  dialogVisible.value = true
}

const openCopy = (index: number) => {
  const { id: _id, ...rest } = normalizedRules.value[index]!
  editingIndex.value = -1
  copyAfterIndex.value = index
  editingRule.value = { ...rest }
  dialogVisible.value = true
}

const applyRule = (rule: StorageFilterRule) => {
  if (editingIndex.value === -1 && copyAfterIndex.value !== -1) {
    list.value.splice(copyAfterIndex.value + 1, 0, rule)
    highlight(copyAfterIndex.value + 1)
  } else if (editingIndex.value === -1) {
    list.value.push(rule)
    highlight(list.value.length - 1)
  } else {
    list.value.splice(editingIndex.value, 1, rule)
    highlight(editingIndex.value)
  }
}

const highlight = (index: number) => {
  highlightedIndex.value = index
  if (highlightTimer) clearTimeout(highlightTimer)
  highlightTimer = setTimeout(() => {
    highlightedIndex.value = undefined
  }, 2400)
}

import { getScrollBehavior } from '~/utils/motion'

const locateRule = (index: number) => {
  highlight(index)
  nextTick(() => {
    rulePanelRef.value
      ?.querySelector(`[data-storage-filter-rule-index="${index}"]`)
      ?.scrollIntoView({ block: 'nearest', behavior: getScrollBehavior() })
  })
}

onMounted(loadData)

onBeforeUnmount(() => {
  if (highlightTimer) clearTimeout(highlightTimer)
})
</script>

<style scoped>
.zf-storage-filter-editor {
  grid-template-columns: minmax(0, 1fr);
}

.zf-storage-filter-editor > :first-child {
  order: 2;
}
.zf-storage-filter-table th {
  @apply px-4 py-3 font-medium;
}
.zf-storage-filter-table td {
  @apply px-4 py-3 align-middle;
}
.zf-storage-filter-table :deep(.el-button) {
  @apply m-0 min-h-8 px-0 text-[13px];
}
@media (max-width: 639px) {
  .zf-storage-filter-table,
  .zf-storage-filter-table tbody {
    @apply block;
  }
  .zf-storage-filter-table thead {
    @apply sr-only;
  }
  .zf-storage-filter-table tbody tr {
    @apply grid grid-cols-[minmax(0,1fr)_minmax(0,42%)] gap-x-3 gap-y-1 px-3.5 pb-2 pt-3.5 first:border-t-0;
  }
  .zf-storage-filter-table td {
    @apply min-w-0 p-0;
  }
  .zf-storage-filter-table td:nth-child(2) {
    @apply text-right;
  }
  .zf-storage-filter-table td:nth-child(2) > div:first-child {
    @apply justify-end;
  }
  .zf-storage-filter-table td:last-child {
    @apply col-span-full;
  }
  .zf-storage-filter-table :deep(.el-button) {
    @apply min-h-9 min-w-7;
  }
}

@media (min-width: 1280px) {
  .zf-storage-filter-editor {
    grid-template-columns: minmax(300px, 31%) minmax(0, 1fr);
  }

  .zf-storage-filter-editor > :first-child {
    order: initial;
  }
}
</style>

<route lang="yaml">
meta:
  layout: admin
  storageRule: true
  name: 过滤文件
</route>
