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
        <AdminPageHeader
          :title="storageItem.name ? `过滤文件（${storageItem.name}）` : '过滤文件'"
          back-to="/admin/storage-list"
        />

        <div class="zf-storage-filter-editor grid min-h-0 gap-5">
          <StorageFilterPreview
            :storage-id="routeStorageId"
            :storage-name="storageItem.name"
            :rules="normalizedRules"
            :dirty="dirty"
            @locate-rule="locateRule"
          />

          <section
            ref="rulePanelRef"
            class="zf-storage-filter-rules min-w-0 rounded-zf-lg border border-zf-edge bg-surface shadow-zf-frame"
          >
            <div class="space-y-4 p-4">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 class="text-sm font-medium text-primary">过滤规则</h3>
                  <p class="mt-1 text-xs text-secondary">{{ ruleSummary }}</p>
                </div>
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

              <div class="overflow-hidden rounded-zf-md border border-border">
                <ElTable
                  v-loading="loading"
                  :data="tableRows"
                  row-key="key"
                  :span-method="spanMethod"
                  :row-class-name="rowClassName"
                  data-testid="storage-filter-rule-table"
                >
                  <template #empty>
                    <ZEmptyState illustration="rule" label="尚未配置过滤规则" compact />
                  </template>
                  <ElTableColumn label="规则 / 路径" min-width="200">
                    <template #default="{ row }">
                      <span v-if="row.type === 'group'" class="text-xs font-medium text-secondary">
                        {{ row.title }}
                      </span>
                      <div v-else class="min-w-0" :data-storage-filter-rule-index="row.index">
                        <p
                          class="truncate text-sm text-primary"
                          :class="{ 'font-mono': row.kind === 'glob' }"
                          :title="row.rule.expression"
                        >
                          {{ describeFilterRuleTarget(row.rule) }}
                        </p>
                        <p
                          v-if="row.subtitle"
                          class="mt-0.5 truncate text-xs text-secondary"
                          :title="row.subtitle"
                        >
                          {{ row.subtitle }}
                        </p>
                      </div>
                    </template>
                  </ElTableColumn>
                  <ElTableColumn label="效果" width="136">
                    <template #default="{ row }">
                      <ElTag
                        v-if="row.type === 'rule'"
                        size="small"
                        effect="light"
                        :type="getFilterModeMeta(row.rule.mode).tagType"
                      >
                        {{ getFilterModeMeta(row.rule.mode).label }}
                      </ElTag>
                    </template>
                  </ElTableColumn>
                  <ElTableColumn label="生效时间" width="160">
                    <template #default="{ row }">
                      <div v-if="row.type === 'rule'" class="flex flex-wrap items-center gap-1.5">
                        <span v-if="!hasEffectiveTime(row.rule)" class="text-sm text-secondary">
                          始终
                        </span>
                        <template v-else>
                          <span class="text-xs leading-5 text-regular">{{
                            timeRangeText(row.rule)
                          }}</span>
                          <RuleStatusBadge
                            :start="row.rule.effectiveStartTime"
                            :end="row.rule.effectiveEndTime"
                            size="sm"
                          />
                        </template>
                      </div>
                    </template>
                  </ElTableColumn>
                  <ElTableColumn label="操作" width="116" align="center" fixed="right">
                    <template #default="{ row }">
                      <div
                        v-if="row.type === 'rule'"
                        class="flex items-center justify-center gap-1"
                      >
                        <ElButton
                          type="primary"
                          link
                          :icon="PencilSquareIcon"
                          aria-label="编辑规则"
                          title="编辑"
                          @click="openEdit(row.index)"
                        />
                        <ElButton
                          type="primary"
                          link
                          :icon="DocumentDuplicateIcon"
                          aria-label="复制规则"
                          title="复制"
                          @click="openCopy(row.index)"
                        />
                        <ElPopconfirm
                          title="确定删除该规则？"
                          confirm-button-text="删除"
                          confirm-button-type="danger"
                          cancel-button-text="取消"
                          @confirm="deleteItem(row.index)"
                        >
                          <template #reference>
                            <ElButton type="danger" link :icon="TrashIcon" aria-label="删除规则" />
                          </template>
                        </ElPopconfirm>
                      </div>
                    </template>
                  </ElTableColumn>
                </ElTable>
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
import DocumentDuplicateIcon from '~icons/heroicons/document-duplicate'
import PencilSquareIcon from '~icons/heroicons/pencil-square'
import PlusIcon from '~icons/heroicons/plus'
import TrashIcon from '~icons/heroicons/trash'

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

type GroupRow = { type: 'group'; key: string; title: string }
type RuleRow = {
  type: 'rule'
  key: string
  index: number
  kind: StorageFilterRuleKind
  rule: StorageFilterRule
  subtitle: string
}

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

const tableRows = computed<Array<GroupRow | RuleRow>>(() => {
  const rows = normalizedRules.value.map<RuleRow>((rule, index) => {
    const kind = getFilterRuleKind(rule)
    const parts = [kind === 'path' ? getPathScopeLabel(rule.matchMode) : '', rule.description]
    return {
      type: 'rule',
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
    return groupRows.length
      ? [{ type: 'group' as const, key: `group-${group.key}`, title: group.title }, ...groupRows]
      : []
  })
})

const ruleSummary = computed(() => {
  const total = list.value.length
  if (!total) return '没有规则'
  const pending = list.value.filter(
    (rule) =>
      getRuleEffectiveStatus(rule.effectiveStartTime, rule.effectiveEndTime).code === 'pending'
  ).length
  return `共 ${total} 条${pending ? ` · ${pending} 条尚未到生效时间` : ''}`
})

const spanMethod = ({ row, columnIndex }: { row: GroupRow | RuleRow; columnIndex: number }) => {
  if (row.type !== 'group') return { rowspan: 1, colspan: 1 }
  return columnIndex === 0 ? { rowspan: 1, colspan: 4 } : { rowspan: 0, colspan: 0 }
}

const rowClassName = ({ row }: { row: GroupRow | RuleRow }) => {
  if (row.type === 'group') return 'is-storage-filter-group'
  const classes: string[] = []
  if (getRuleEffectiveStatus(row.rule.effectiveStartTime, row.rule.effectiveEndTime).dimmed) {
    classes.push('is-storage-filter-dimmed')
  }
  if (row.index === highlightedIndex.value) classes.push('is-storage-filter-highlighted')
  return classes.join(' ')
}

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

@media (min-width: 640px) {
  .zf-storage-filter-rules {
    min-height: 600px;
  }
}

.zf-storage-filter-editor > :first-child {
  order: 2;
}

.zf-storage-filter-rules :deep(.is-storage-filter-group > .el-table__cell) {
  background: var(--zf-tile-bg);
  padding-top: 6px;
  padding-bottom: 6px;
}

.zf-storage-filter-rules :deep(.is-storage-filter-dimmed > .el-table__cell) {
  opacity: 0.6;
}

.zf-storage-filter-rules :deep(.is-storage-filter-highlighted > .el-table__cell) {
  @apply zf-flash-bg;
  background: var(--el-color-primary-light-8);
}

@media (min-width: 1280px) {
  .zf-storage-filter-editor {
    grid-template-columns: 400px minmax(0, 1fr);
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
