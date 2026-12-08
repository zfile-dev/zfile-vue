<template>
  <ZDialog
    v-slot="{ fullscreen, toggleFullscreen, canToggleFullscreen }"
    v-model="visible"
    show-full-btn
    title="系统诊断"
    aria-label="系统诊断"
    size="xl"
    top="5vh"
    layout="flush"
    dialog-class="zf-admin-diagnostic-dialog zf-dialog-content-flex-col"
    :show-header="false"
    :show-footer="false"
    close-on-click-modal
    @open="ensureDiagnostic"
  >
    <div class="zf-admin-diagnostic" data-testid="admin-system-diagnostic">
      <header class="zf-admin-diagnostic__header">
        <h2>系统诊断</h2>
        <span class="zf-admin-diagnostic__phase">
          <span
            class="zf-admin-diagnostic__dot"
            :class="{ 'zf-admin-diagnostic__dot--running': phaseLabel === '检测中' }"
          />
          {{ phaseLabel }}
        </span>
        <button
          v-if="canToggleFullscreen"
          type="button"
          class="zf-dialog__header-btn ml-auto"
          :aria-label="fullscreen ? '退出全屏' : '切换全屏'"
          @click="toggleFullscreen"
        >
          <i-material-symbols-fullscreen-exit-rounded v-if="fullscreen" class="h-[18px] w-[18px]" />
          <i-material-symbols-fullscreen-rounded v-else class="h-[18px] w-[18px]" />
        </button>
        <button
          type="button"
          class="zf-admin-diagnostic__close"
          :class="{ 'ml-auto': !canToggleFullscreen }"
          aria-label="关闭系统诊断"
          @click="visible = false"
        >
          <i-heroicons-x-mark aria-hidden="true" />
        </button>
      </header>
      <SystemDiagnosticSummary
        v-if="result"
        v-model:filter="filter"
        class="mx-4 mb-3 shrink-0 md:mx-6"
        :result="result"
        :items="categoryItems"
        :elapsed-ms="elapsedMs"
      />
      <div class="zf-admin-diagnostic__workspace">
        <nav v-if="result" class="zf-admin-diagnostic__sidebar" aria-label="按诊断类别筛选">
          <button
            v-for="entry in categoryNav"
            :key="entry.category"
            type="button"
            :aria-pressed="activeCategory === entry.category"
            @click="activeCategory = entry.category"
          >
            <span
              class="h-1.5 w-1.5 shrink-0 rounded-full"
              :style="{ backgroundColor: entry.color }"
            />
            <span class="min-w-0 flex-1">{{ entry.label }}</span>
            <span class="zf-admin-diagnostic__category-count font-mono">{{ entry.count }}</span>
          </button>
        </nav>
        <div class="zf-admin-diagnostic__body">
          <div class="zf-admin-diagnostic__content">
            <div v-if="error" class="zf-admin-diagnostic__empty" role="alert">
              <i-heroicons-exclamation-triangle aria-hidden="true" />
              <p>诊断未能完成</p>
              <p>{{ error }}</p>
            </div>
            <div v-else-if="!result" class="zf-admin-diagnostic__empty" role="status">
              <i-heroicons-arrow-path
                v-if="starting"
                class="animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
              <i-heroicons-wrench-screwdriver v-else aria-hidden="true" />
              <p>{{ starting ? '正在获取诊断清单…' : '准备检测系统状态' }}</p>
            </div>
            <template v-else>
              <div
                v-if="displayGroups.length"
                class="zf-admin-diagnostic__columns"
                aria-hidden="true"
              >
                <span>状态</span><span>检测项</span><span>检测结论</span
                ><span class="text-right">耗时</span><span />
              </div>
              <section
                v-for="group in displayGroups"
                :key="group.category"
                :aria-label="group.category"
              >
                <div class="zf-admin-diagnostic__section-label">
                  <h3>
                    <span class="mr-2 font-mono font-normal text-secondary">{{
                      group.ordinal
                    }}</span
                    >{{ group.category }}
                  </h3>
                  <span>{{ groupSummaryText(group.items) }}</span>
                </div>
                <SystemDiagnosticItem
                  v-for="item in group.items"
                  :key="item.key"
                  :item="item"
                  :expanded="expandedKeys.has(item.key)"
                  :retry-disabled="running || retrying"
                  @toggle="toggleDetail"
                  @copy="copyItem"
                  @retry="retryItem"
                  @navigate="navigateToAction"
                />
              </section>
              <ZEmptyState
                v-if="!displayGroups.length"
                illustration="filter"
                label="当前筛选暂无匹配结果"
                compact
              >
                <el-button class="zf-admin-diagnostic__button" @click="clearFilters">
                  清除筛选
                </el-button>
              </ZEmptyState>
              <p class="zf-admin-diagnostic__note">
                反向访问通过预览服务实际回连 ZFile 验证。kkFileView
                未观察到回连时标记为待确认，不代表一定不可用。
              </p>
            </template>
          </div>
        </div>
      </div>
      <footer class="zf-admin-diagnostic__footer">
        <el-button
          v-if="canCopyReport"
          class="zf-admin-diagnostic__button"
          data-testid="admin-diagnostic-copy-report"
          @click="copyReport"
        >
          <i-heroicons-document-duplicate aria-hidden="true" />复制诊断报告
        </el-button>
        <div class="zf-admin-diagnostic__actions">
          <el-button
            v-if="running"
            class="zf-admin-diagnostic__button"
            :disabled="stopping"
            @click="stop"
          >
            <i-heroicons-stop aria-hidden="true" />停止诊断
          </el-button>
          <el-button
            v-if="problemKeys.length"
            class="zf-admin-diagnostic__button"
            data-testid="admin-diagnostic-retry-problems"
            :disabled="running || retrying"
            @click="retryAllProblems"
          >
            重试未通过项（{{ problemKeys.length }}）
          </el-button>
          <el-button
            type="primary"
            class="zf-admin-diagnostic__button zf-admin-diagnostic__button--primary"
            :disabled="starting || running || retrying"
            @click="runDiagnostic"
          >
            <i-heroicons-arrow-path aria-hidden="true" />{{
              starting || running || retrying ? '检测中' : result || error ? '重新诊断' : '开始诊断'
            }}
          </el-button>
        </div>
      </footer>
    </div>
  </ZDialog>
</template>

<script setup lang="ts">
import SystemDiagnosticItem from '~/components/admin/diagnostic/SystemDiagnosticItem.vue'
import SystemDiagnosticSummary from '~/components/admin/diagnostic/SystemDiagnosticSummary.vue'
import {
  buildItemReport,
  buildMarkdownReport,
  isProblemStatus,
  STATUS_META,
  type DiagnosticAction,
  type DiagnosticFilter,
} from '~/components/admin/diagnostic/diagnostic-view'
import type { DiagnosticItemResult, DiagnosticStatus } from '~/api/admin/admin-diagnostic'
import useSystemDiagnostic from '~/composables/admin/useSystemDiagnostic'
import { copyToClipboard } from '~/utils'
import ZEmptyState from '~/components/ZEmptyState.vue'

const props = defineProps<{
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [_value: boolean]
  'status-change': [_status: DiagnosticStatus, _issueCount: number]
}>()

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const {
  result,
  error,
  starting,
  stopping,
  retrying,
  elapsedMs,
  running,
  start,
  stop,
  retry,
  pause,
  resume,
} = useSystemDiagnostic()

const filter = ref<DiagnosticFilter>('ALL')
const activeCategory = ref('')
const expandedKeys = ref(new Set<string>())

const phaseLabel = computed(() => {
  if (error.value) return '诊断失败'
  if (starting.value || retrying.value || running.value) return '检测中'
  if (!result.value) return '等待开始'
  return result.value.taskStatus === 'CANCELLED' ? '已停止' : '检测完成'
})

const categoryNav = computed(() => {
  const items = result.value?.items || []
  const categories = ['', ...new Set(items.map((item) => item.category))]
  const priorities = ['FAILED', 'WARNING', 'RUNNING', 'HEALTHY', 'SKIPPED'] as const
  const colors = {
    FAILED: 'var(--el-color-danger)',
    WARNING: 'var(--el-color-warning)',
    RUNNING: 'var(--zfile-primary)',
    HEALTHY: 'var(--el-color-success)',
    SKIPPED: 'var(--el-text-color-secondary)',
  }
  return categories.map((category) => {
    const group = category ? items.filter((item) => item.category === category) : items
    const status = priorities.find((value) =>
      group.some((item) => (item.state === 'FINISHED' ? item.status : 'RUNNING') === value)
    )
    return {
      category,
      label: category || '全部',
      count: group.length,
      color: status ? colors[status] : 'var(--el-text-color-placeholder)',
    }
  })
})

const categoryItems = computed(() => {
  const items = result.value?.items || []
  return activeCategory.value
    ? items.filter((item) => item.category === activeCategory.value)
    : items
})

const displayGroups = computed(() => {
  const visibleItems =
    filter.value === 'ALL'
      ? categoryItems.value
      : categoryItems.value.filter(
          (item) => item.state === 'FINISHED' && item.status === filter.value
        )
  const groups = new Map<string, DiagnosticItemResult[]>()
  for (const item of visibleItems) {
    const group = groups.get(item.category) || []
    group.push(item)
    groups.set(item.category, group)
  }
  return Array.from(groups, ([category, items]) => ({
    category,
    items,
    ordinal: String(categoryNav.value.findIndex((entry) => entry.category === category)).padStart(
      2,
      '0'
    ),
  }))
})

const groupSummaryText = (items: DiagnosticItemResult[]) => {
  if (filter.value !== 'ALL') return `${items.length} 项${STATUS_META[filter.value].label}`
  const finished = items.filter((item) => item.state === 'FINISHED')
  const problemCount = finished.filter((item) => isProblemStatus(item.status)).length
  if (!finished.length) return `${items.length} 项等待检测`
  if (finished.length < items.length) return `${finished.length} / ${items.length} 项完成`
  if (problemCount > 0) return `${problemCount} 项需关注`

  const healthyCount = finished.filter((item) => item.status === 'HEALTHY').length
  const skippedCount = finished.filter((item) => item.status === 'SKIPPED').length
  return (
    [healthyCount ? `${healthyCount} 项正常` : '', skippedCount ? `${skippedCount} 项跳过` : '']
      .filter(Boolean)
      .join(' · ') || `${items.length} 项完成`
  )
}

// 只有跑完整轮才回传状态：中途停止时聚合状态只覆盖已完成项，据此点亮入口角标会误导
watch(
  () => result.value?.taskStatus,
  (taskStatus) => {
    if (taskStatus === 'COMPLETED' && result.value) {
      const { status, failedCount, warningCount } = result.value
      emit('status-change', status, status === 'FAILED' ? failedCount : warningCount)
    }
  }
)

const clearFilters = () => {
  filter.value = 'ALL'
  activeCategory.value = ''
}

const runDiagnostic = () => {
  expandedKeys.value = new Set()
  clearFilters()
  start()
}

const ensureDiagnostic = () => {
  if (starting.value) return
  if (running.value) {
    if (!resume()) runDiagnostic()
    return
  }
  if (!result.value && !error.value) runDiagnostic()
}

const toggleDetail = (key: string) => {
  if (expandedKeys.value.has(key)) {
    expandedKeys.value.delete(key)
  } else {
    expandedKeys.value.add(key)
  }
}

const copyItem = (item: DiagnosticItemResult) =>
  copyToClipboard(buildItemReport(item), '该项诊断结果已复制')

const router = useRouter()
const navigateToAction = (action: DiagnosticAction) => {
  visible.value = false
  router.push(action.to)
}

const problemKeys = computed(() =>
  (result.value?.items || [])
    .filter((item) => item.state === 'FINISHED' && isProblemStatus(item.status))
    .map((item) => item.key)
)

const retryKeys = (keys: string[]) => {
  if (!keys.length) return
  retry(keys)
}

const retryItem = (item: DiagnosticItemResult) => retryKeys([item.key])

const retryAllProblems = () => retryKeys(problemKeys.value)

const canCopyReport = computed(
  () => result.value?.taskStatus === 'COMPLETED' && !starting.value && !retrying.value
)

const copyReport = () => {
  if (!canCopyReport.value || !result.value) return
  copyToClipboard(buildMarkdownReport(result.value), '脱敏诊断报告已复制')
}

watch(visible, (opened) => {
  if (opened) return
  pause()
  clearFilters()
})
</script>

<style scoped>
.zf-admin-diagnostic {
  --zf-diagnostic-columns: 68px minmax(150px, 1fr) minmax(0, 1.6fr) 60px 16px;
  @apply flex min-w-0 flex-col;
  max-height: calc(100dvh - 110px);
  overflow: hidden;
  overflow-wrap: anywhere;
  word-break: normal;
  text-align: left;
  color: var(--el-text-color-primary);
  font:
    14px/1.6 -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    'PingFang SC',
    'Microsoft YaHei',
    sans-serif;
}
.zf-admin-diagnostic :deep(.font-mono) {
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', monospace;
  font-variant-numeric: tabular-nums;
}
.zf-admin-diagnostic :deep(button) {
  -webkit-tap-highlight-color: transparent;
}
.zf-admin-diagnostic :deep(:is(button, summary):focus-visible) {
  outline: 2px solid var(--zfile-primary);
  outline-offset: 3px;
}
.zf-admin-diagnostic :deep(button:active) {
  transform: scale(0.98);
}
.zf-admin-diagnostic__header {
  @apply flex shrink-0 items-center;
  gap: 10px;
  padding: 18px 24px 12px;
}
.zf-admin-diagnostic__header h2 {
  font-size: 18px;
  line-height: 1.4;
  font-weight: 600;
}
.zf-admin-diagnostic__phase {
  @apply inline-flex items-center gap-1.5 whitespace-nowrap text-secondary;
  font-size: 12px;
}
.zf-admin-diagnostic__dot {
  @apply h-1.5 w-1.5 rounded-full;
  background: var(--el-text-color-secondary);
}
.zf-admin-diagnostic__dot--running {
  background: var(--zfile-primary);
}
.zf-admin-diagnostic__close {
  @apply inline-flex items-center justify-center;
  width: 34px;
  min-height: 34px;
  margin-right: -6px;
  padding: 6px;
  border-radius: var(--zf-radius-md);
  color: var(--el-text-color-secondary);
}
.zf-admin-diagnostic__close svg {
  width: 18px;
  height: 18px;
}
.zf-admin-diagnostic__workspace {
  @apply flex min-h-0 flex-1;
  border-top: 1px solid var(--el-border-color-lighter);
}
.zf-admin-diagnostic__body {
  @apply min-h-0 min-w-0 flex-1;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
.zf-admin-diagnostic__content {
  padding: 8px 24px 24px;
}
.zf-admin-diagnostic__sidebar {
  @apply flex w-44 shrink-0 flex-col gap-0.5 p-2.5;
  border-right: 1px solid var(--el-border-color-lighter);
  background: var(--zf-tile-bg);
  overflow-y: auto;
  scrollbar-width: thin;
}
.zf-admin-diagnostic__sidebar button {
  @apply flex shrink-0 items-center gap-2 rounded-zf-md px-2.5 py-1.5 text-left text-secondary transition-colors duration-200 motion-reduce:transition-none;
  font-size: 12px;
}
.zf-admin-diagnostic__sidebar button:hover {
  color: var(--el-text-color-primary);
  background: var(--zf-hover-bg);
}
.zf-admin-diagnostic__sidebar button[aria-pressed='true'] {
  @apply font-semibold;
  color: var(--zfile-primary);
  background: color-mix(in srgb, var(--zfile-primary) 14%, rgb(var(--zf-surface-rgb)));
}
.zf-admin-diagnostic__sidebar button[aria-pressed='true'] .zf-admin-diagnostic__category-count {
  color: inherit;
}
.zf-admin-diagnostic__category-count {
  @apply shrink-0 text-placeholder;
}
.zf-admin-diagnostic__columns {
  @apply grid items-center gap-x-3;
  grid-template-columns: var(--zf-diagnostic-columns);
  padding: 10px 0 4px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.zf-admin-diagnostic__section-label {
  @apply flex items-center justify-between;
  padding: 18px 0 9px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.zf-admin-diagnostic__section-label h3 {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.zf-admin-diagnostic__note {
  margin-top: 12px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--el-text-color-secondary);
}
.zf-admin-diagnostic__empty {
  @apply flex flex-col items-center justify-center gap-3;
  padding: 36px 16px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}
.zf-admin-diagnostic__empty > svg {
  width: 32px;
  height: 32px;
}
.zf-admin-diagnostic__footer {
  @apply flex shrink-0 items-center justify-between;
  gap: 12px;
  padding: 16px 24px;
  border-top: 1px solid var(--el-border-color-lighter);
}
.zf-admin-diagnostic__actions {
  @apply ml-auto flex flex-wrap items-center gap-2;
}
.zf-admin-diagnostic__button {
  margin-left: 0;
}
.zf-admin-diagnostic__button svg {
  width: 14px;
  height: 14px;
  margin-right: 6px;
  flex-shrink: 0;
}
@media (max-width: 768px) {
  .zf-admin-diagnostic__header {
    flex-wrap: wrap;
    padding: 16px;
  }
  .zf-admin-diagnostic__close {
    min-height: 44px;
    width: 44px;
  }
  .zf-admin-diagnostic__sidebar {
    @apply w-full flex-row overflow-x-auto border-b border-r-0 p-2;
  }
  .zf-admin-diagnostic__workspace {
    @apply flex-col;
  }
  .zf-admin-diagnostic__sidebar button {
    min-height: 44px;
    padding: 8px;
    white-space: nowrap;
  }
  .zf-admin-diagnostic__category-count {
    display: none;
  }
  .zf-admin-diagnostic__button {
    height: 44px;
  }
  .zf-admin-diagnostic__content {
    padding: 4px 16px 18px;
  }
  .zf-admin-diagnostic__columns {
    display: none;
  }
  .zf-admin-diagnostic__section-label {
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 4px 12px;
  }
  .zf-admin-diagnostic__footer {
    flex-wrap: wrap;
    padding: 12px 16px;
  }
  .zf-admin-diagnostic__footer > button,
  .zf-admin-diagnostic__actions,
  .zf-admin-diagnostic__actions button {
    flex: 1 1 auto;
  }
}
@media (max-height: 600px) {
  .zf-admin-diagnostic {
    display: block;
    max-height: 90dvh;
    overflow-y: auto;
    scrollbar-width: thin;
  }
  .zf-admin-diagnostic__body,
  .zf-admin-diagnostic__sidebar {
    overflow: visible;
  }
  .zf-admin-diagnostic__footer {
    position: sticky;
    bottom: 0;
    z-index: 1;
    background: rgb(var(--zf-surface-rgb));
    padding-bottom: max(12px, env(safe-area-inset-bottom));
  }
}
@media (prefers-reduced-motion: reduce) {
  .zf-admin-diagnostic__button {
    transition: none;
  }
}

:global(.zf-admin-diagnostic-dialog.zf-dialog--fullscreen .zf-admin-diagnostic) {
  @apply flex min-h-0 flex-1 flex-col;
  max-height: none;
  overflow: hidden;
}

:global(.zf-admin-diagnostic-dialog.zf-dialog--fullscreen .zf-admin-diagnostic__body) {
  overflow-y: auto;
}
</style>
