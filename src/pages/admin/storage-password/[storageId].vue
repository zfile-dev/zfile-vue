<template>
  <AdminStorageRuleLayout
    title="密码文件夹"
    :storage-name="storageItem.name"
    :rule-icon="LockClosedIcon"
    rule-icon-tone="warning"
    rule-title="密码文件夹规则"
    :loading="loading"
    :saving="saving"
    :dirty="dirty"
    :show-rule="false"
    @reset="restoreData"
    @save="saveData"
  >
    <template #aside>
      <StorageFolderRulePreview
        kind="password"
        :storage-id="routeStorageId"
        :storage-name="storageItem.name"
        :rules="list"
        :dirty="dirty"
        @locate-rule="locateRule"
      />
    </template>

    <StorageRuleWorkbench
      v-model:dialog-visible="dialogVisible"
      :dialog-form-data="currentRow"
      :is-pc="isNotMobile"
      :has-data="list.length > 0"
      :dialog-body-visible="!!currentRow"
      :dialog-title="dialogTitle"
      dialog-size="sm"
      :confirm-text="isEditMode ? '应用修改' : '添加规则'"
      :is-edit-mode="isEditMode"
      add-button-position="top"
      :rule-count="list.length"
      empty-text="尚未配置任何密码规则"
      @dialog-opened="focusFirstInput"
      @add="handleAdd"
      @save="handleSaveRule"
    >
      <template #dialog-header>
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <span class="truncate text-lg font-semibold leading-6 text-primary">{{
              dialogTitle
            }}</span>
            <el-tag size="small" type="warning" effect="light">密码保护</el-tag>
          </div>
          <p
            v-if="storageItem.name"
            class="mt-0.5 truncate text-xs font-normal leading-5 text-secondary"
          >
            存储源：{{ storageItem.name }}
          </p>
        </div>
      </template>
      <template #pc-table>
        <el-table
          ref="tableRef"
          data-storage-rule-table
          :data="list"
          row-key="id"
          :class="{ 'is-empty-table': list.length === 0 }"
          :row-class-name="tableRowClassName"
          :header-cell-style="{
            background: 'var(--zf-tile-bg)',
            color: 'var(--el-text-color-regular)',
          }"
        >
          <StorageRuleTableColumns
            @edit="(index) => openEditor(list[index]!, index)"
            @copy="(index) => copyRule(list[index]!, index)"
            @delete="handleDelete"
          >
            <el-table-column label="匹配规则" min-width="260">
              <template #default="{ row }">
                <div class="flex min-w-0 items-center gap-2">
                  <el-tag
                    :type="getPasswordModeTagType(row.matchMode)"
                    size="small"
                    effect="light"
                    class="shrink-0"
                  >
                    {{ getPasswordModeLabel(row.matchMode) }}
                  </el-tag>
                  <el-tooltip
                    :content="'完整表达式：' + (row.expression || '未设置')"
                    placement="top"
                    :show-after="200"
                  >
                    <code class="zf-code-chip zf-code-chip--truncate">
                      {{ getPasswordRuleSummary(row) || '未设置' }}
                    </code>
                  </el-tooltip>
                </div>
              </template>
            </el-table-column>

            <el-table-column label="密码" width="160">
              <template #default="{ row }">
                <el-tooltip
                  :content="isPasswordShown(row) ? '点击隐藏密码' : '点击显示密码'"
                  placement="top"
                  :show-after="300"
                >
                  <code
                    class="password-cell__value"
                    :class="{ 'is-mask': !isPasswordShown(row) }"
                    role="button"
                    tabindex="0"
                    :aria-label="isPasswordShown(row) ? '隐藏密码' : '显示密码'"
                    @click="togglePasswordVisibility(row)"
                    @keydown.enter.prevent="togglePasswordVisibility(row)"
                    @keydown.space.prevent="togglePasswordVisibility(row)"
                  >
                    {{ isPasswordShown(row) ? row.password || '—' : '••••••' }}
                  </code>
                </el-tooltip>
              </template>
            </el-table-column>
          </StorageRuleTableColumns>

          <template #empty>
            <ZEmptyState illustration="rule" compact label="尚未配置任何密码规则">
              <el-button type="primary" :icon="PlusIcon" @click="handleAdd">
                添加第一条规则
              </el-button>
            </ZEmptyState>
          </template>
        </el-table>
      </template>

      <template #mobile-cards>
        <AdminRuleCard
          v-for="(item, index) in list"
          :key="item.id || index"
          :matched="highlightedIndex === index"
          :dimmed="getRuleEffectiveStatus(item.effectiveStartTime, item.effectiveEndTime).dimmed"
          :is-first="index === 0"
          :is-last="index === list.length - 1"
          @move-up="moveUp(index)"
          @move-down="moveDown(index)"
        >
          <template #header>
            <div class="flex flex-wrap items-center gap-2">
              <span class="zf-rule-priority--badge">{{ formatPriority(index) }}</span>
              <el-tag :type="getPasswordModeTagType(item.matchMode)" size="small" effect="light">
                {{ getPasswordModeLabel(item.matchMode) }}
              </el-tag>
              <RuleStatusBadge
                :start="item.effectiveStartTime"
                :end="item.effectiveEndTime"
                size="sm"
              />
            </div>
          </template>
          <div class="space-y-2 text-sm text-regular">
            <div class="font-medium">{{ item.description || '无描述' }}</div>
            <code class="zf-code-chip block w-fit text-xs">
              {{ getPasswordRuleSummary(item) || '未设置' }}
            </code>
            <div class="password-cell">
              <span class="text-xs text-secondary">密码：</span>
              <el-tooltip
                :content="isPasswordShown(item) ? '点击隐藏密码' : '点击显示密码'"
                placement="top"
                :show-after="300"
              >
                <code
                  class="password-cell__value"
                  :class="{ 'is-mask': !isPasswordShown(item) }"
                  role="button"
                  tabindex="0"
                  :aria-label="isPasswordShown(item) ? '隐藏密码' : '显示密码'"
                  @click="togglePasswordVisibility(item)"
                  @keydown.enter.prevent="togglePasswordVisibility(item)"
                  @keydown.space.prevent="togglePasswordVisibility(item)"
                >
                  {{ isPasswordShown(item) ? item.password || '—' : '••••••' }}
                </code>
              </el-tooltip>
            </div>
          </div>
          <template #actions>
            <StorageRuleRowActions
              variant="card"
              @edit="openEditor(item, index)"
              @copy="copyRule(item, index)"
              @delete="handleDelete(index)"
            />
          </template>
        </AdminRuleCard>
      </template>

      <template #dialog-body>
        <el-form
          v-if="currentRow"
          ref="formRef"
          :model="currentRow"
          :rules="formRules"
          label-position="top"
          class="zf-dialog-form zf-password-dialog-form"
        >
          <StorageRuleMatchModeFields
            ref="matchModeFieldsRef"
            v-model:match-mode="currentRow.matchMode"
            v-model:match-target="currentRow.matchTarget"
            v-model:expression="currentRow.expression"
            :options="PASSWORD_MATCH_MODE_OPTIONS"
            compact
            hide-glob-preview
            compact-label="保护位置"
            folder-kind-label="指定文件夹"
            keyword-kind-label="名称包含"
            root-shortcut-label="保护根目录 /"
            :scope-labels="['仅此文件夹', '含直接子项', '含全部子项']"
            folder-label="目标文件夹"
            folder-placeholder="例如：/music 或 /private"
            keyword-label="文件夹名称关键词"
            keyword-placeholder="例如：private"
            custom-example="/music/*.mp3"
            show-path-browser
            :glob-rules="globRules"
            @browse-path="openRulePathPicker"
          />

          <el-form-item prop="password">
            <template #label>
              <div class="flex w-full items-center justify-between gap-2">
                <span>访问密码</span>
                <button
                  type="button"
                  class="zf-password-label-action"
                  @click="dialogPasswordPlain = !dialogPasswordPlain"
                >
                  {{ dialogPasswordPlain ? '隐藏明文' : '显示明文' }}
                </button>
              </div>
            </template>
            <div class="flex w-full gap-2">
              <el-input
                v-model="currentRow.password"
                class="min-w-0 flex-1 font-mono"
                placeholder="请输入文件夹访问密码"
                :type="dialogPasswordPlain ? 'text' : 'password'"
                autocomplete="new-password"
              />
              <el-button :icon="KeyIcon" @click="generateRandomPassword">随机生成</el-button>
            </div>
          </el-form-item>

          <el-form-item prop="description">
            <template #label>
              <div class="flex w-full items-center justify-between gap-2">
                <span>规则描述</span>
                <span class="text-xs font-normal text-secondary">便于在列表中识别</span>
              </div>
            </template>
            <el-input v-model="currentRow.description" placeholder="例如：个人私密文件" />
          </el-form-item>

          <div class="overflow-hidden rounded-zf-md border border-border-light bg-zf-tile">
            <button
              type="button"
              class="flex w-full items-center justify-between gap-2.5 px-3 py-2 text-left transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zp"
              :aria-expanded="advancedOpen"
              @click="advancedOpen = !advancedOpen"
            >
              <span
                class="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-primary"
              >
                <AdjustmentsHorizontalIcon class="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
                更多设置
              </span>
              <span class="flex min-w-0 items-center gap-1.5 text-xs text-secondary">
                <span
                  class="max-w-56 truncate rounded-zf-sm px-1.5 py-0.5"
                  :class="hasCustomAdvanced ? 'zf-tone--primary border' : ''"
                  :title="advancedSummaryText"
                >
                  {{ advancedSummaryText }}
                </span>
                <ChevronDownIcon
                  class="h-3.5 w-3.5 shrink-0 transition-transform"
                  :class="{ 'rotate-180': advancedOpen }"
                  aria-hidden="true"
                />
              </span>
            </button>

            <div
              v-show="advancedOpen"
              class="space-y-3.5 border-t border-border-light bg-surface px-3.5 py-3"
            >
              <el-form-item label="生效时间" prop="effectiveEndTime" :show-message="false">
                <RuleEffectiveTimeFields
                  v-model:start="currentRow.effectiveStartTime"
                  v-model:end="currentRow.effectiveEndTime"
                  variant="segment"
                  show-presets
                  class="w-full"
                />
              </el-form-item>

              <div
                class="flex items-center gap-2 rounded-zf-md border border-border-light bg-zf-tile px-3 py-2 text-xs"
              >
                <span class="inline-flex shrink-0 items-center gap-1 font-medium text-secondary">
                  <SparklesIcon class="h-3.5 w-3.5 text-zp" aria-hidden="true" />
                  等效 Glob
                </span>
                <code class="code min-w-0 flex-1 break-all">{{
                  dialogPreviewGlob || '未生成'
                }}</code>
              </div>
            </div>
          </div>

          <div
            class="flex items-start gap-2 rounded-zf-md border border-border-light bg-zf-tile px-3 py-2.5 text-xs leading-5 text-regular"
            role="status"
          >
            <span class="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-warning" aria-hidden="true" />
            <div class="min-w-0 flex-1 break-all">
              <span>{{ dialogTimeSummary }}：访问 </span>
              <code class="code">{{ dialogTargetSummary }}</code>
              <span v-if="dialogScopeSuffix"> {{ dialogScopeSuffix }}</span>
              <span> 时需输入 </span>
              <strong class="font-semibold text-primary">访问密码</strong>
              <span> 校验。</span>
            </div>
          </div>
        </el-form>
      </template>
    </StorageRuleWorkbench>
  </AdminStorageRuleLayout>

  <StorageRuleTargetPickerDialog
    v-if="currentRow"
    v-model="pathPickerVisible"
    :storage-id="routeStorageId"
    :init-path="currentRow.matchTarget || '/'"
    path-coordinate="STORAGE"
    title="选择密码保护文件夹"
    @confirm="confirmRulePath"
  />
</template>

<script setup lang="ts">
import type { StorageSourceDetail } from '~/types/admin/storage'
import { ElTableColumn as TableColumn } from 'element-plus'
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import type { TagProps } from 'element-plus'
import AdminStorageRuleLayout from '~/components/admin/storage-rule/AdminStorageRuleLayout.vue'
import StorageRuleWorkbench from '~/components/admin/storage-rule/StorageRuleWorkbench.vue'
import RuleEffectiveTimeFields from '~/components/admin/storage-rule/RuleEffectiveTimeFields.vue'
import StorageFolderRulePreview from '~/components/admin/storage-rule/StorageFolderRulePreview.vue'
import AdminRuleCard from '~/components/admin/storage-rule/AdminRuleCard.vue'
import RuleStatusBadge from '~/components/admin/storage-rule/RuleStatusBadge.vue'
import StorageRuleRowActions from '~/components/admin/storage-rule/StorageRuleRowActions.vue'
import StorageRuleTableColumns from '~/components/admin/storage-rule/StorageRuleTableColumns.vue'
import StorageRuleMatchModeFields from '~/components/admin/storage-rule/StorageRuleMatchModeFields.vue'
import StorageRuleTargetPickerDialog from '~/components/admin/storage-rule/StorageRuleTargetPickerDialog.vue'
import { getRuleEffectiveStatus } from '~/utils/models/rule-effective-status'
import { isNotMobile } from '~/utils'
import { normalizeRouteValue } from '~/utils/route-value'
import useStoragePassword, {
  type StoragePasswordRule,
} from '~/composables/admin/storage/storage-password'
import useStorageRulePage, {
  STORAGE_RULE_FOLDER_MODES,
} from '~/composables/admin/storage/useStorageRulePage'
import {
  PASSWORD_MATCH_MODE_OPTIONS,
  buildPasswordExpression,
  getPasswordModeLabel,
  getPasswordRuleSummary,
  isPasswordKeywordValid,
  normalizePasswordRule,
} from '~/composables/admin/storage/password-rule-mode'
import AdjustmentsHorizontalIcon from '~icons/heroicons/adjustments-horizontal'
import ChevronDownIcon from '~icons/heroicons/chevron-down'
import KeyIcon from '~icons/heroicons/key'
import LockClosedIcon from '~icons/heroicons/lock-closed'
import PlusIcon from '~icons/heroicons/plus'
import SparklesIcon from '~icons/heroicons/sparkles'

const matchModeFieldsRef = ref<InstanceType<typeof StorageRuleMatchModeFields>>()
const focusFirstInput = useInputAutofocus(
  () => matchModeFieldsRef.value?.getInput(),
  () => dialogVisible.value
)
const advancedOpen = ref(false)
const dialogPasswordPlain = ref(false)

const route = useRoute()
const routeStorageId = computed(() => normalizeRouteValue(route.params.storageId))

defineProps<{ storageItem: StorageSourceDetail }>()

const ruleList = useStoragePassword(route)
const { loading, saving, dirty, list, moveUp, moveDown, saveData } = ruleList

const {
  highlightedIndex,
  locateRule,
  tableRowClassName,
  handleDelete,
  formatPriority,
  restoreData,
  dialogVisible,
  isEditMode,
  currentRow,
  formRef,
  pathPickerVisible,
  dialogTitle,
  openRulePathPicker,
  confirmRulePath,
  openEditor,
  copyRule,
  handleAdd,
  saveRule,
} = useStorageRulePage({
  feature: 'storage-password',
  route,
  ruleList,
  normalizeRule: normalizePasswordRule,
  buildExpression: buildPasswordExpression,
  createEmptyRule: (storageId): StoragePasswordRule => ({
    description: '',
    expression: '',
    matchMode: 'FOLDER_AND_DESCENDANTS',
    matchTarget: '/',
    password: '',
    storageId,
  }),
})

const getPasswordModeTagType = (matchMode?: string) => {
  return (matchMode === 'CUSTOM_GLOB' ? 'warning' : '') as TagProps['type']
}

const visiblePasswordRows = ref(new Set<StoragePasswordRule>())

const isPasswordShown = (row: StoragePasswordRule) => visiblePasswordRows.value.has(row)

const togglePasswordVisibility = (row: StoragePasswordRule) => {
  const next = new Set(visiblePasswordRows.value)
  if (next.has(row)) {
    next.delete(row)
  } else {
    next.add(row)
  }
  visiblePasswordRows.value = next
}

const globRules = [
  { scene: '仅根目录', pattern: '/', description: '只有根目录需要密码' },
  {
    scene: '单层匹配 *',
    pattern: '*',
    description:
      '匹配一层路径。如 <code class="code select-all">/{,*}</code> 对根目录及其直接子目录生效',
  },
  {
    scene: '多层匹配 **',
    pattern: '**',
    description:
      '匹配任意层路径。如 <code class="code select-all">/music/**</code> 对 /music 及所有子目录生效',
  },
]

const formRules = {
  description: [{ required: true, message: '请输入规则描述', trigger: 'blur' }],
  matchMode: [{ required: true, message: '请选择匹配方式', trigger: 'change' }],
  matchTarget: [
    {
      validator: (_rule: unknown, value: string, callback: (error?: Error) => void) => {
        const mode = currentRow.value?.matchMode
        if (mode !== undefined && STORAGE_RULE_FOLDER_MODES.includes(mode) && !value) {
          callback(new Error('请输入文件夹路径'))
          return
        }
        if (mode === 'FOLDER_NAME_CONTAINS' && !isPasswordKeywordValid(value)) {
          callback(
            new Error(value ? '关键词不能包含 /、*、?、{、}、[、]' : '请输入文件夹名称关键词')
          )
          return
        }
        callback()
      },
      trigger: ['blur', 'change'],
    },
  ],
  expression: [{ required: true, message: '请输入 Glob 表达式', trigger: 'blur' }],
  password: [{ required: true, message: '请输入访问密码', trigger: 'blur' }],
  effectiveEndTime: [
    {
      validator: (_rule: unknown, _value: unknown, callback: (error?: Error) => void) => {
        const start = currentRow.value?.effectiveStartTime
        const end = currentRow.value?.effectiveEndTime
        if (start && end && new Date(start).getTime() > new Date(end).getTime()) {
          callback(new Error('开始时间不能晚于结束时间'))
          return
        }
        callback()
      },
      trigger: 'change',
    },
  ],
}

const PASSWORD_CHARSET = 'abcdefghjkmnpqrstuvwxyz23456789ABCDEFGHJKMNPQRSTUVWXYZ'
const generateRandomPassword = () => {
  if (!currentRow.value) return
  const bytes = new Uint8Array(8)
  crypto.getRandomValues(bytes)
  currentRow.value.password = Array.from(
    bytes,
    (byte) => PASSWORD_CHARSET[byte % PASSWORD_CHARSET.length]
  ).join('')
  dialogPasswordPlain.value = true
}

const formatShortTime = (value?: string) => (value ? value.slice(5, 16) : '')
const dialogTimeSummary = computed(() => {
  const start = currentRow.value?.effectiveStartTime
  const end = currentRow.value?.effectiveEndTime
  if (!start && !end) return '永久有效'
  if (start && end) return `${formatShortTime(start)} ~ ${formatShortTime(end)}`
  if (start) return `${formatShortTime(start)} 起`
  return `至 ${formatShortTime(end)}`
})

const dialogPreviewGlob = computed(() => {
  const row = currentRow.value
  if (!row) return ''
  return buildPasswordExpression(row.matchMode, row.matchTarget, row.expression)
})

const hasCustomAdvanced = computed(() =>
  Boolean(currentRow.value?.effectiveStartTime || currentRow.value?.effectiveEndTime)
)

const advancedSummaryText = computed(() =>
  [dialogTimeSummary.value, dialogPreviewGlob.value || '未生成'].join(' · ')
)

const dialogTargetSummary = computed(() => {
  const row = currentRow.value
  if (!row) return '/'
  if (row.matchMode === 'ROOT_ONLY') return '/'
  if (row.matchMode === 'CUSTOM_GLOB') return row.expression || '[待填写表达式]'
  if (row.matchMode === 'FOLDER_NAME_CONTAINS') {
    return row.matchTarget ? `名称含「${row.matchTarget}」的文件夹` : '[待填写关键词]'
  }
  return row.matchTarget || '/'
})

const dialogScopeSuffix = computed(() => {
  const mode = currentRow.value?.matchMode
  if (mode === 'FOLDER_AND_CHILDREN') return '及直接子项'
  if (mode === 'FOLDER_AND_DESCENDANTS') return '及全部子项'
  return ''
})

watch(dialogVisible, (opened) => {
  if (!opened || !currentRow.value) return
  dialogPasswordPlain.value = false
  advancedOpen.value = Boolean(
    currentRow.value.effectiveStartTime || currentRow.value.effectiveEndTime
  )
})

const handleSaveRule = async () => {
  const row = currentRow.value
  if (row?.effectiveStartTime && row?.effectiveEndTime) {
    if (new Date(row.effectiveStartTime).getTime() > new Date(row.effectiveEndTime).getTime()) {
      advancedOpen.value = true
      return
    }
  }
  await saveRule()
}

const ElTableColumn = TableColumn<StoragePasswordRule>
</script>

<style scoped lang="scss">
.zf-password-dialog-form {
  @apply gap-4;

  :deep(.el-form-item__label) {
    @apply w-full pr-0;
  }
}

.zf-password-label-action {
  @apply rounded-full border border-dashed border-border bg-transparent px-2 py-0.5 text-xs font-normal leading-5 text-secondary transition-colors hover:border-solid hover:border-zp hover:bg-zp/10 hover:text-zp focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}
.password-cell {
  @apply inline-flex max-w-full items-center gap-1.5;

  &__value {
    @apply min-w-0 flex-1 cursor-pointer select-none truncate rounded-zf-sm font-mono text-sm;
    padding: 2px 6px;
    color: var(--zf-code-text);
    background: var(--zf-code-bg);
    transition: background-color 0.15s ease;

    &:hover {
      background: var(--el-fill-color);
    }

    &:focus-visible {
      @apply outline outline-2 outline-offset-2 outline-zp;
    }

    &.is-mask {
      letter-spacing: 0.15em;
      color: var(--el-text-color-secondary);
    }
  }
}
</style>

<route lang="yaml">
meta:
  layout: admin
  storageRule: true
  name: 密码文件夹
</route>
