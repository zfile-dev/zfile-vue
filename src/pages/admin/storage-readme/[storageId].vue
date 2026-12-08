<template>
  <AdminStorageRuleLayout
    title="目录文档"
    :storage-name="storageItem.name"
    :rule-icon="DocumentTextIcon"
    rule-icon-tone="primary"
    rule-title="Glob 表达式规则"
    :loading="loading"
    :saving="saving"
    :dirty="dirty"
    :show-rule="false"
    @reset="restoreData"
    @save="saveData"
  >
    <template #header-action>
      <el-tooltip
        placement="top"
        content="当前目录未匹配目录文档规则时，读取该目录下的 readme.md（文件名忽略大小写），在文件列表底部显示。"
      >
        <div class="flex items-center gap-2">
          <span class="text-sm text-secondary">读取 readme.md</span>
          <el-switch
            aria-label="读取 readme.md"
            :model-value="compatibilityReadme"
            active-text="是"
            inline-prompt
            inactive-text="否"
            @change="changeCompatibilityReadmeStatus"
          ></el-switch>
        </div>
      </el-tooltip>
    </template>

    <template #aside>
      <StorageFolderRulePreview
        kind="readme"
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
      empty-text="尚未配置任何目录文档规则"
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
            <el-tag size="small" effect="light">目录文档</el-tag>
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
          :row-class-name="tableRowClassName"
          :class="{ 'is-empty-table': list.length === 0 }"
          :header-cell-style="{
            background: 'var(--zf-tile-bg)',
            color: 'var(--el-text-color-regular)',
          }"
        >
          <StorageRuleTableColumns
            :actions-width="180"
            @edit="(index) => openEditor(list[index]!, index)"
            @copy="(index) => copyRule(list[index]!, index)"
            @delete="handleDelete"
          >
            <template #actions-before="{ index }">
              <el-tooltip content="编辑文档内容" placement="top">
                <el-button
                  type="success"
                  link
                  :icon="DocumentTextIcon"
                  aria-label="编辑文档内容"
                  @click="openReadmeEditor(list[index]!)"
                />
              </el-tooltip>
              <el-divider direction="vertical" />
            </template>
            <el-table-column label="匹配规则" min-width="260">
              <template #default="{ row }">
                <div class="flex min-w-0 items-center gap-2">
                  <el-tag
                    :type="getMatchModeTagType(row)"
                    size="small"
                    effect="light"
                    class="shrink-0"
                  >
                    {{ getMatchModeLabel(row) }}
                  </el-tag>
                  <el-tooltip
                    :content="'完整表达式：' + (row.expression || '未设置')"
                    placement="top"
                    :show-after="200"
                  >
                    <code class="zf-code-chip zf-code-chip--truncate">
                      {{ getRuleSummary(row) || '未设置' }}
                    </code>
                  </el-tooltip>
                </div>
              </template>
            </el-table-column>

            <el-table-column label="显示方式" width="180">
              <template #default="{ row }">
                <div class="flex flex-wrap gap-1">
                  <el-tag size="small" effect="plain">{{
                    getDisplayModeLabel(row.displayMode)
                  }}</el-tag>
                  <el-tag v-if="showPathMode(row)" size="small" type="info">{{
                    getPathModeLabel(row.pathMode)
                  }}</el-tag>
                </div>
              </template>
            </el-table-column>
          </StorageRuleTableColumns>

          <template #empty>
            <ZEmptyState illustration="rule" compact label="尚未配置任何目录文档规则">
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
              <el-tag :type="getMatchModeTagType(item)" size="small" effect="light">
                {{ getMatchModeLabel(item) }}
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
            <code class="zf-code-chip text-xs">
              {{ getRuleSummary(item) || '未设置' }}
            </code>
          </div>
          <div class="mt-2 flex flex-wrap gap-1">
            <el-tag size="small" effect="plain">{{ getDisplayModeLabel(item.displayMode) }}</el-tag>
            <el-tag v-if="showPathMode(item)" size="small" type="info">{{
              getPathModeLabel(item.pathMode)
            }}</el-tag>
          </div>
          <template #actions>
            <StorageRuleRowActions
              variant="card"
              @edit="openEditor(item, index)"
              @copy="copyRule(item, index)"
              @delete="handleDelete(index)"
            >
              <template #before>
                <el-button
                  type="success"
                  size="small"
                  :icon="DocumentTextIcon"
                  aria-label="编辑文档内容"
                  @click="openReadmeEditor(item)"
                />
              </template>
            </StorageRuleRowActions>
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
          class="zf-dialog-form zf-readme-dialog-form"
        >
          <StorageRuleMatchModeFields
            ref="matchModeFieldsRef"
            v-model:match-mode="currentRow.matchMode"
            v-model:match-target="currentRow.matchTarget"
            v-model:expression="currentRow.expression"
            :options="README_MATCH_MODE_OPTIONS"
            compact
            hide-glob-preview
            compact-label="匹配位置"
            folder-kind-label="指定目录"
            keyword-kind-label="目录名包含"
            root-shortcut-label="设为根目录 /"
            :scope-labels="['仅此目录', '含一级子目录', '含所有子目录']"
            folder-label="目标目录"
            folder-placeholder="例如：/music 或 /"
            keyword-label="目录名称关键词"
            keyword-placeholder="例如：help"
            custom-example="/music/**"
            show-path-browser
            :glob-rules="globRules"
            @browse-path="openRulePathPicker"
          />

          <el-form-item>
            <template #label>
              <div class="flex w-full items-center justify-between gap-2">
                <span>文档内容</span>
                <span class="text-xs font-normal text-secondary">
                  {{
                    currentRow.readmeText
                      ? `Markdown · ${currentRow.readmeText.length} 字符`
                      : '尚未编写'
                  }}
                </span>
              </div>
            </template>
            <div
              class="flex w-full items-start justify-between gap-3 rounded-zf-md border border-border-light bg-zf-tile px-3 py-2.5"
            >
              <div class="min-w-0 flex-1">
                <p
                  v-if="currentRow.readmeText"
                  class="line-clamp-2 whitespace-pre-line break-all text-xs leading-5 text-regular"
                >
                  {{ currentRow.readmeText }}
                </p>
                <p v-else class="text-xs leading-5 text-secondary">
                  点击右侧按钮编写 Markdown 目录说明文档
                </p>
              </div>
              <el-button
                size="small"
                :icon="PencilSquareIcon"
                class="shrink-0"
                @click="openReadmeEditor(currentRow)"
              >
                {{ currentRow.readmeText ? '编辑内容' : '编写文档' }}
              </el-button>
            </div>
          </el-form-item>

          <el-form-item label="显示位置">
            <ZFilterSegment
              v-model="displayModeModel"
              :options="DISPLAY_MODE_OPTIONS"
              :responsive="false"
              block
              aria-label="显示位置"
            />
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
              <el-form-item v-if="currentRow.matchMode !== 'FOLDER_NAME_CONTAINS'" label="路径模式">
                <div class="w-full space-y-1.5">
                  <ZFilterSegment
                    v-model="pathModeModel"
                    :options="PATH_MODE_OPTIONS"
                    :responsive="false"
                    block
                    aria-label="路径模式"
                  />
                  <p class="text-xs leading-5 text-secondary">
                    {{
                      currentRow.pathMode === 'absolute'
                        ? '按存储源中的真实路径匹配'
                        : '按用户的根目录匹配，不同根目录的用户都能看到'
                    }}
                  </p>
                </div>
              </el-form-item>

              <el-form-item label="生效时间" prop="effectiveEndTime" :show-message="false">
                <RuleEffectiveTimeFields
                  v-model:start="currentRow.effectiveStartTime"
                  v-model:end="currentRow.effectiveEndTime"
                  variant="segment"
                  show-presets
                  class="w-full"
                />
              </el-form-item>

              <el-form-item>
                <template #label>
                  <div class="flex w-full items-center justify-between gap-2">
                    <span>规则描述</span>
                    <span class="text-xs font-normal text-secondary">选填</span>
                  </div>
                </template>
                <el-input v-model="currentRow.description" placeholder="例如：音乐目录说明" />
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
            <span class="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-zp" aria-hidden="true" />
            <div class="min-w-0 flex-1 break-all">
              <span>{{ dialogTimeSummary }}</span>
              <span v-if="currentRow.matchMode !== 'FOLDER_NAME_CONTAINS'">
                （{{ getPathModeLabel(currentRow.pathMode) }}）
              </span>
              <span>：在 </span>
              <code class="code">{{ dialogTargetSummary }}</code>
              <span v-if="dialogScopeSuffix"> {{ dialogScopeSuffix }} </span>
              <strong class="font-semibold text-primary">
                {{ getDisplayModeLabel(currentRow.displayMode) }}
              </strong>
              <span> 说明文档。</span>
            </div>
          </div>
        </el-form>
      </template>
    </StorageRuleWorkbench>
  </AdminStorageRuleLayout>

  <ReadmeEditorDialog
    v-if="editorVisible"
    v-model="currentEditorRow.readmeText"
    v-model:visible="editorVisible"
    :title="currentEditorTitle"
  />

  <StorageRuleTargetPickerDialog
    v-if="currentRow"
    v-model="pathPickerVisible"
    v-model:root-path="pathPickerRootPath"
    :storage-id="routeStorageId"
    :init-path="currentRow.matchTarget || '/'"
    :root-path-editable="currentRow.pathMode !== 'absolute'"
    :path-coordinate="currentRow.pathMode === 'absolute' ? 'STORAGE' : 'VISIBLE'"
    title="选择目录文档目标"
    @confirm="confirmRulePath"
  />
</template>

<script setup lang="ts">
import type { StorageSourceDetail } from '~/types/admin/storage'
import { ElTableColumn as TableColumn } from 'element-plus'
import type { ZFilterSegmentOption } from '~/components/ZFilterSegment.vue'
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import { changeCompatibilityReadmeEnableReq } from '~/api/admin/admin-storage'
import ReadmeEditorDialog from './components/ReadmeEditorDialog.vue'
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
import useStorageReadme, {
  type StorageReadmeRule,
} from '~/composables/admin/storage/storage-readme'
import useStorageRulePage, {
  STORAGE_RULE_FOLDER_MODES,
} from '~/composables/admin/storage/useStorageRulePage'
import {
  buildStorageRuleExpression,
  getStorageRuleModeLabel,
  isRuleKeywordValid,
  normalizeStorageRule,
  type StorageRuleMatchModeOption,
} from '~/composables/admin/storage/storage-rule-match-mode'
import AdjustmentsHorizontalIcon from '~icons/heroicons/adjustments-horizontal'
import ChevronDownIcon from '~icons/heroicons/chevron-down'
import DocumentTextIcon from '~icons/heroicons/document-text'
import PencilSquareIcon from '~icons/heroicons/pencil-square'
import PlusIcon from '~icons/heroicons/plus'
import SparklesIcon from '~icons/heroicons/sparkles'

const toast = useToast()
const matchModeFieldsRef = ref<InstanceType<typeof StorageRuleMatchModeFields>>()
const focusFirstInput = useInputAutofocus(
  () => matchModeFieldsRef.value?.getInput(),
  () => dialogVisible.value
)
const advancedOpen = ref(false)

const route = useRoute()
const router = useRouter()
const routeStorageId = computed(() => String(route.params.storageId))

const props = defineProps<{ storageItem: StorageSourceDetail }>()
const compatibilityReadme = ref(props.storageItem.compatibilityReadme ?? false)

type ElTagType = 'primary' | 'success' | 'info' | 'warning' | 'danger'

const globRules = [
  { scene: '仅根目录', pattern: '/', description: '仅在根目录显示此文档' },
  {
    scene: '单层匹配 *',
    pattern: '*',
    description:
      '匹配一层路径。如 <code class="code select-all">/{,*}</code> 在根目录及其直接子目录中显示',
  },
  {
    scene: '多层匹配 **',
    pattern: '**',
    description:
      '匹配任意层路径。如 <code class="code select-all">/music/**</code> 在 /music 及所有子目录中显示',
  },
]

const README_MATCH_MODE_OPTIONS: StorageRuleMatchModeOption[] = [
  { value: 'ROOT_ONLY', label: '仅根目录', help: '只在存储源根目录显示文档' },
  { value: 'FOLDER_ONLY', label: '指定目录', help: '只在这个目录显示文档' },
  {
    value: 'FOLDER_AND_CHILDREN',
    label: '目录及一级子目录',
    help: '在该目录和第一层子目录显示文档',
  },
  {
    value: 'FOLDER_AND_DESCENDANTS',
    label: '目录及所有子目录',
    help: '在该目录及所有子目录显示文档',
  },
  {
    value: 'FOLDER_NAME_CONTAINS',
    label: '目录名包含',
    help: '在名称包含关键词的目录及子目录显示文档',
  },
  { value: 'CUSTOM_GLOB', label: '自定义 Glob', help: '自定义 Glob 表达式，适合复杂规则' },
]

const ruleList = useStorageReadme(route)
const { loading, saving, dirty, dataLoaded, list, moveUp, moveDown, saveData } = ruleList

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
  pathPickerRootPath,
  dialogTitle,
  openRulePathPicker,
  confirmRulePath,
  openEditor,
  copyRule,
  handleAdd,
  saveRule,
} = useStorageRulePage({
  feature: 'storage-readme',
  route,
  ruleList,
  normalizeRule: normalizeStorageRule,
  buildExpression: buildStorageRuleExpression,
  createEmptyRule: (storageId) => ({
    description: '',
    expression: '',
    matchMode: 'ROOT_ONLY' as const,
    matchTarget: '/',
    readmeText: '',
    pathMode: 'relative',
    displayMode: 'top',
    storageId,
  }),
})

const DISPLAY_MODE_OPTIONS: ZFilterSegmentOption[] = [
  { value: 'top', label: '顶部显示' },
  { value: 'bottom', label: '底部显示' },
  { value: 'dialog', label: '弹窗显示' },
]

const PATH_MODE_OPTIONS: ZFilterSegmentOption[] = [
  { value: 'relative', label: '相对路径（推荐）' },
  { value: 'absolute', label: '绝对路径' },
]

const displayModeModel = computed({
  get: () => currentRow.value?.displayMode || 'top',
  set: (value: string | number) => {
    if (currentRow.value) currentRow.value.displayMode = String(value)
  },
})

const pathModeModel = computed({
  get: () => currentRow.value?.pathMode || 'relative',
  set: (value: string | number) => {
    if (currentRow.value) currentRow.value.pathMode = String(value)
  },
})

const formatShortTime = (value?: string) => (value ? value.slice(5, 16) : '')
const dialogTimeSummary = computed(() => {
  const start = currentRow.value?.effectiveStartTime
  const end = currentRow.value?.effectiveEndTime
  if (!start && !end) return '永久有效'
  if (start && end) return `${formatShortTime(start)} ~ ${formatShortTime(end)}`
  if (start) return `${formatShortTime(start)} 起`
  return `至 ${formatShortTime(end)}`
})

const hasCustomAdvanced = computed(() =>
  Boolean(
    currentRow.value &&
    (currentRow.value.pathMode === 'absolute' ||
      currentRow.value.effectiveStartTime ||
      currentRow.value.effectiveEndTime ||
      currentRow.value.description?.trim())
  )
)

const advancedSummaryText = computed(() => {
  const row = currentRow.value
  if (!row) return ''
  const parts: string[] = []
  if (row.matchMode !== 'FOLDER_NAME_CONTAINS') {
    parts.push(getPathModeLabel(row.pathMode))
  }
  parts.push(dialogTimeSummary.value)
  parts.push(row.description?.trim() ? `描述：${row.description.trim()}` : '无描述')
  return parts.join(' · ')
})

const dialogPreviewGlob = computed(() => {
  const row = currentRow.value
  if (!row) return ''
  return buildStorageRuleExpression(row.matchMode, row.matchTarget, row.expression)
})

const dialogTargetSummary = computed(() => {
  const row = currentRow.value
  if (!row) return '/'
  if (row.matchMode === 'ROOT_ONLY') return '/'
  if (row.matchMode === 'CUSTOM_GLOB') return row.expression || '[待填写表达式]'
  if (row.matchMode === 'FOLDER_NAME_CONTAINS') {
    return row.matchTarget ? `名称含「${row.matchTarget}」的目录` : '[待填写关键词]'
  }
  return row.matchTarget || '/'
})

const dialogScopeSuffix = computed(() => {
  const mode = currentRow.value?.matchMode
  if (mode === 'FOLDER_AND_CHILDREN') return '及一级子目录'
  if (mode === 'FOLDER_AND_DESCENDANTS') return '及所有子目录'
  return ''
})

watch(dialogVisible, (opened) => {
  if (!opened || !currentRow.value) return
  advancedOpen.value = Boolean(
    currentRow.value.pathMode === 'absolute' ||
    currentRow.value.effectiveStartTime ||
    currentRow.value.effectiveEndTime ||
    currentRow.value.description?.trim()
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

const getPathModeLabel = (mode?: string) => {
  return mode === 'absolute' ? '绝对路径' : '相对路径'
}

const showPathMode = (row: StorageReadmeRule) => {
  return normalizeStorageRule(row).matchMode !== 'FOLDER_NAME_CONTAINS'
}

const getDisplayModeLabel = (mode: string) => {
  const map: Record<string, string> = { top: '顶部显示', bottom: '底部显示', dialog: '弹窗显示' }
  return map[mode] || mode
}

const getMatchModeLabel = (row: StorageReadmeRule) => {
  return getStorageRuleModeLabel(normalizeStorageRule(row).matchMode, README_MATCH_MODE_OPTIONS)
}

const getMatchModeTagType = (row: StorageReadmeRule): ElTagType => {
  return normalizeStorageRule(row).matchMode === 'CUSTOM_GLOB' ? 'warning' : ('' as ElTagType)
}

const getRuleSummary = (row: StorageReadmeRule) => {
  const normalized = normalizeStorageRule(row)
  if (normalized.matchMode === 'ROOT_ONLY') {
    return '/'
  }
  if (normalized.matchMode === 'CUSTOM_GLOB') {
    return normalized.expression || normalized.matchTarget || ''
  }
  return normalized.matchTarget || ''
}

const formRules = {
  matchMode: [{ required: true, message: '请选择匹配方式', trigger: 'change' }],
  matchTarget: [
    {
      validator: (_rule: unknown, value: string, callback: (error?: Error) => void) => {
        const mode = currentRow.value?.matchMode
        if (mode && STORAGE_RULE_FOLDER_MODES.includes(mode) && !value) {
          callback(new Error('请输入目录路径'))
          return
        }
        if (mode === 'FOLDER_NAME_CONTAINS' && !isRuleKeywordValid(value)) {
          callback(new Error(value ? '关键词不能包含 /、*、?、{、}、[、]' : '请输入目录名称关键词'))
          return
        }
        callback()
      },
      trigger: ['blur', 'change'],
    },
  ],
  expression: [{ required: true, message: '请输入 Glob 表达式', trigger: 'blur' }],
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

const currentEditorRow = ref<Partial<StorageReadmeRule>>({})
const editorVisible = ref(false)
const currentEditorTitle = computed(() => {
  return currentEditorRow.value.description
    ? `编辑目录文档：${currentEditorRow.value.description}`
    : '编辑目录文档'
})

const openReadmeEditor = (row: StorageReadmeRule) => {
  editorVisible.value = true
  currentEditorRow.value = row
}

const getTargetReadmeId = () => {
  const value = Array.isArray(route.query.readmeId) ? route.query.readmeId[0] : route.query.readmeId
  const readmeId = Number(value)
  return Number.isInteger(readmeId) && readmeId > 0 ? readmeId : null
}

watch(
  [dataLoaded, () => route.query.readmeId],
  ([loaded]) => {
    if (!loaded) return

    const readmeId = getTargetReadmeId()
    if (readmeId === null) return

    const targetRow = list.value.find((row) => row.id === readmeId)
    if (targetRow) {
      openReadmeEditor(targetRow)
    } else {
      toast.warning('目录文档规则已变更，请从列表中重新选择')
    }

    const query = { ...route.query }
    delete query.readmeId
    void router.replace({ query })
  },
  { immediate: true }
)

const changeCompatibilityReadmeStatus = (value: string | number | boolean) => {
  const enabled = Boolean(value)
  compatibilityReadme.value = enabled
  changeCompatibilityReadmeEnableReq(routeStorageId.value, String(enabled)).then(() => {
    toast.success('保存成功')
  })
}

const ElTableColumn = TableColumn<StorageReadmeRule>
</script>

<style scoped lang="scss">
.zf-readme-dialog-form {
  @apply gap-4;

  :deep(.el-form-item__label) {
    @apply w-full pr-0;
  }
}
</style>

<route lang="yaml">
meta:
  layout: admin
  storageRule: true
  name: 目录文档
</route>
