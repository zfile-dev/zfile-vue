<template>
  <div
    class="zf-admin-log-workbench relative flex h-[calc(100dvh_-_3.5rem)] flex-col overflow-hidden bg-surface sm:h-[calc(100vh_-_8rem)] sm:rounded-zf-lg sm:border sm:border-zf-edge sm:shadow-zf-frame"
  >
    <div
      class="flex h-14 shrink-0 items-center gap-1 border-b border-border-light px-2 sm:gap-2 sm:px-3"
    >
      <el-dropdown
        trigger="click"
        class="min-w-0 max-sm:flex-1 sm:max-w-xs sm:shrink-0"
        :disabled="logFiles.length === 0"
        @command="selectFile"
      >
        <button
          type="button"
          class="flex h-9 w-full min-w-0 items-center gap-2 rounded-zf-md border border-border px-2.5 text-left transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp disabled:cursor-not-allowed"
          :disabled="logFiles.length === 0"
          aria-label="切换日志文件"
        >
          <i-heroicons-document-text class="h-4 w-4 shrink-0 text-secondary" />
          <span class="truncate font-mono text-sm font-semibold text-primary">
            {{ activeLogFile?.fileName || (logFilesLoading ? '加载中…' : '暂无日志文件') }}
          </span>
          <span v-if="activeLogFile" class="shrink-0 text-xs text-secondary">
            {{ formatSize(activeLogFile.sizeBytes) }}
          </span>
          <i-heroicons-chevron-down class="ml-auto h-4 w-4 shrink-0 text-secondary" />
        </button>
        <template #dropdown>
          <el-dropdown-menu class="zf-log-file-menu">
            <el-dropdown-item
              v-for="file in logFiles"
              :key="file.fileKey"
              :command="file.fileKey"
              :class="{ 'is-current': file.fileKey === activeFile }"
            >
              <span class="min-w-0 flex-1 truncate font-mono text-sm" :title="file.fileName">
                {{ file.fileName }}
              </span>
              <span class="ml-4 shrink-0 text-xs text-secondary">
                {{ formatSize(file.sizeBytes) }}
              </span>
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>

      <span
        class="hidden shrink-0 items-center gap-1.5 whitespace-nowrap px-1.5 text-xs font-medium sm:flex"
        :class="connectionTextClass"
      >
        <span class="h-1.5 w-1.5 rounded-full" :class="connectionDotClass"></span>
        {{ connectionStatus }}
      </span>

      <el-input
        v-model="filterKeyword"
        class="!hidden sm:ml-auto sm:!flex sm:min-w-0 sm:max-w-72 sm:flex-1"
        placeholder="搜索日志内容"
        aria-label="搜索日志内容"
        clearable
      >
        <template #prefix>
          <i-heroicons-magnifying-glass class="h-4 w-4" />
        </template>
        <template v-if="keyword" #suffix>
          <span class="text-xs tabular-nums text-secondary">{{ filteredEntries.length }} 条</span>
        </template>
      </el-input>

      <el-button class="!hidden sm:!inline-flex" @click="showLevelDrawer = true">
        <i-heroicons-adjustments-horizontal class="mr-1.5 h-4 w-4" />
        日志级别
      </el-button>

      <el-tooltip content="下载当前日志">
        <button
          type="button"
          class="zf-icon-btn zf-icon-btn--md !hidden sm:!inline-flex"
          aria-label="下载当前日志"
          @click="downloadCurrentLog"
        >
          <i-heroicons-arrow-down-tray class="h-4 w-4" />
        </button>
      </el-tooltip>

      <button
        type="button"
        class="zf-icon-btn zf-icon-btn--lg sm:!hidden"
        :class="{ 'text-zp': showMobileSearch || keyword }"
        aria-label="搜索日志内容"
        @click="showMobileSearch = !showMobileSearch"
      >
        <i-heroicons-magnifying-glass class="h-5 w-5" />
      </button>

      <el-dropdown trigger="click" @command="handleCommand">
        <button
          type="button"
          class="zf-icon-btn zf-icon-btn--lg sm:zf-icon-btn--md"
          aria-label="更多操作"
        >
          <i-heroicons-ellipsis-vertical class="h-5 w-5 sm:h-4 sm:w-4" />
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="levels" class="sm:!hidden">
              <i-heroicons-adjustments-horizontal class="mr-2 h-4 w-4" />
              日志级别
            </el-dropdown-item>
            <el-dropdown-item command="downloadCurrent" class="sm:!hidden">
              <i-heroicons-arrow-down-tray class="mr-2 h-4 w-4" />
              下载当前日志
            </el-dropdown-item>
            <el-dropdown-item command="downloadSystem">
              <i-heroicons-archive-box-arrow-down class="mr-2 h-4 w-4" />
              打包下载系统日志
            </el-dropdown-item>
            <el-dropdown-item command="clear" divided class="!text-danger">
              <i-heroicons-trash class="mr-2 h-4 w-4" />
              清空屏幕
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>

    <div
      v-if="showMobileSearch"
      class="flex shrink-0 items-center gap-2 border-b border-border-light px-2 py-2 sm:hidden"
    >
      <el-input
        ref="mobileSearchInput"
        v-model="filterKeyword"
        class="flex-1"
        placeholder="搜索日志内容"
        aria-label="搜索日志内容"
        clearable
      >
        <template #prefix>
          <i-heroicons-magnifying-glass class="h-4 w-4" />
        </template>
        <template v-if="keyword" #suffix>
          <span class="text-xs tabular-nums text-secondary">{{ filteredEntries.length }} 条</span>
        </template>
      </el-input>
      <el-button text @click="closeMobileSearch">取消</el-button>
    </div>

    <div
      class="zf-log-filters flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-border-light px-2 py-2 sm:px-3"
      role="group"
      aria-label="按级别筛选"
    >
      <button
        type="button"
        class="zf-log-chip"
        :class="{ 'zf-log-chip--on': activeLevels.length === 0 }"
        :aria-pressed="activeLevels.length === 0"
        @click="toggleLevel(null)"
      >
        全部 <span class="zf-log-chip__count">{{ entries.length }}</span>
      </button>
      <button
        v-for="level in LOG_FILTER_LEVELS"
        :key="level"
        type="button"
        class="zf-log-chip"
        :class="[
          `zf-log-chip--${level.toLowerCase()}`,
          { 'zf-log-chip--on': activeLevels.includes(level) },
        ]"
        :aria-pressed="activeLevels.includes(level)"
        @click="toggleLevel(level)"
      >
        {{ level }} <span class="zf-log-chip__count">{{ levelCounts[level] }}</span>
      </button>
      <span class="ml-auto hidden shrink-0 whitespace-nowrap pl-3 text-xs text-secondary sm:block">
        仅保留最近 {{ MAX_ENTRIES.toLocaleString() }} 条
      </span>
    </div>

    <div class="relative flex min-h-0 flex-1 flex-col">
      <div
        ref="logContainerRef"
        class="zf-log-console zf-scrollbar"
        role="log"
        aria-label="日志内容"
        @scroll="handleScroll"
      >
        <template v-if="filteredEntries.length > 0">
          <div
            v-for="entry in filteredEntries"
            :key="entry.id"
            :data-log-entry-id="entry.id"
            class="zf-log-line"
            :class="{
              'zf-log-line--error': entry.level === 'ERROR',
              'zf-log-line--warn': entry.level === 'WARN',
              'zf-log-line--raw': !entry.level,
            }"
          >
            <template v-if="entry.level">
              <span class="zf-log-line__time" :title="entryMeta(entry)">{{ entry.time }}</span>
              <span
                class="zf-log-line__level"
                :class="`zf-log-level--${entry.level.toLowerCase()}`"
              >
                {{ entry.level }}
              </span>
              <span class="zf-log-line__logger" :title="entry.logger">
                {{ shortenLoggerName(entry.logger) }}
              </span>
            </template>
            <span class="zf-log-line__message">
              <template v-for="(part, i) in highlight(entry.message)" :key="i">
                <mark v-if="part.match">{{ part.text }}</mark>
                <template v-else>{{ part.text }}</template>
              </template>
            </span>
            <div v-if="entry.stack.length" class="zf-log-line__stack">
              <div
                :class="{
                  'zf-log-line__exception': entry.level === 'ERROR' || entry.level === 'WARN',
                }"
              >
                <template v-for="(part, i) in highlight(entry.stack[0])" :key="i">
                  <mark v-if="part.match">{{ part.text }}</mark>
                  <template v-else>{{ part.text }}</template>
                </template>
              </div>
              <template v-if="expandedStacks.has(entry.id)">
                <div
                  v-for="(frame, frameIndex) in entry.stack.slice(1)"
                  :key="frameIndex"
                  class="zf-log-line__frame"
                  :class="{ 'zf-log-line__frame--app': isAppFrame(frame) }"
                >
                  <template v-for="(part, i) in highlight(frame)" :key="i">
                    <mark v-if="part.match">{{ part.text }}</mark>
                    <template v-else>{{ part.text }}</template>
                  </template>
                </div>
              </template>
              <button
                v-if="entry.stack.length > 1"
                type="button"
                class="zf-log-line__toggle"
                :aria-expanded="expandedStacks.has(entry.id)"
                @click="toggleStack(entry.id)"
              >
                {{
                  expandedStacks.has(entry.id)
                    ? '收起堆栈'
                    : `展开 ${entry.stack.length - 1} 行堆栈`
                }}
              </button>
            </div>
          </div>
        </template>
        <div v-else class="zf-log-console__empty">
          <ZIllustration :name="entries.length > 0 ? 'filter' : 'log'" compact />
          <p>{{ emptyText }}</p>
          <el-button
            v-if="entries.length > 0"
            class="zf-log-console__empty-action"
            @click="resetFilters"
          >
            清除筛选
          </el-button>
        </div>
      </div>

      <button
        v-if="!following && unseenCount > 0"
        type="button"
        class="zf-btn-action zf-btn-action--solid absolute bottom-4 right-5 z-10 flex h-8 items-center gap-1.5 rounded-full bg-zp-dark px-3.5 text-xs font-medium text-on-zp shadow-lg transition-colors hover:bg-zp"
        @click="setFollowing(true)"
      >
        <i-heroicons-arrow-down class="h-3.5 w-3.5" />
        {{ unseenCount }} 条新日志
      </button>
    </div>

    <div class="zf-log-statusbar">
      <button
        type="button"
        class="zf-btn-action zf-log-statusbar__follow"
        :class="{ 'zf-log-statusbar__follow--off': !following }"
        :aria-pressed="following"
        @click="setFollowing(!following)"
      >
        <span class="zf-log-statusbar__dot"></span>
        {{ following ? '跟随最新' : '已暂停跟随' }}
      </button>
      <span class="hidden tabular-nums sm:inline">
        显示 {{ filteredEntries.length }} 条 · 共 {{ entries.length }} 条
      </span>
      <span class="flex items-center gap-1.5 sm:hidden">
        <span class="h-1.5 w-1.5 rounded-full" :class="connectionDotClass"></span>
        {{ connectionStatus }}
      </span>
      <span class="flex-1"></span>
      <button
        type="button"
        class="zf-btn-action zf-log-statusbar__action"
        :disabled="errorEntryIds.length === 0"
        @click="jumpToNextError"
      >
        <i-heroicons-arrow-down class="h-3.5 w-3.5" />
        下一个错误
      </button>
    </div>

    <ZDrawer
      v-model="showLevelDrawer"
      title="日志级别"
      subtitle="修改后立即生效"
      size="sm"
      append-to-body
      close-on-click-modal
    >
      <el-skeleton v-if="levelsLoading" animated :rows="5" />
      <div v-else-if="loggers.length > 0">
        <div class="mb-2 flex items-center justify-between gap-2 rounded-zf-md bg-zf-tile p-3">
          <span class="text-sm text-primary">本次调整有效期</span>
          <el-select v-model="durationMinutes" aria-label="日志级别有效期" class="!w-36">
            <el-option label="直到服务重启" :value="0" />
            <el-option v-for="n in [5, 15, 30, 60]" :key="n" :label="`${n} 分钟`" :value="n" />
          </el-select>
        </div>
        <div
          v-for="logger in loggers"
          :key="logger.name"
          class="flex items-center gap-3 border-b border-border-light py-3 last:border-b-0"
        >
          <div class="min-w-0 flex-1">
            <code class="break-all font-mono text-sm text-primary">{{ logger.name }}</code>
            <p v-if="logger.expiresAt" class="mt-1 text-xs text-secondary">
              {{ formatLocalDateTime(logger.expiresAt) }} 恢复为 {{ logger.restoreLevel || '继承' }}
            </p>
          </div>
          <el-select
            :model-value="logger.level"
            :disabled="changingLevel"
            class="!w-28 shrink-0"
            :aria-label="`${logger.name} 日志级别`"
            @change="(val: string) => handleLevelChange(logger.name, val)"
          >
            <el-option
              v-for="level in availableLevels"
              :key="level"
              :label="level"
              :value="level"
            />
          </el-select>
        </div>
      </div>
      <ZEmptyState v-else illustration="log" label="暂无可配置的记录器" />
    </ZDrawer>
  </div>
</template>

<script setup lang="ts">
import { formatLocalDateTime } from '~/utils/models/time'
import useLogMonitor, { LOG_FILTER_LEVELS, MAX_ENTRIES } from '~/composables/admin/useLogMonitor'
import ZEmptyState from '~/components/ZEmptyState.vue'
import ZIllustration from '~/components/ZIllustration.vue'
import ZDrawer from '~/components/common/dialog/ZDrawer.vue'
import { shortenLoggerName, splitByKeyword } from '~/utils/log-entry'
import type { LogEntry } from '~/types/admin/log'

const {
  logFiles,
  logFilesLoading,
  loggers,
  levelsLoading,
  availableLevels,
  durationMinutes,
  activeFile,
  activeLogFile,
  showLevelDrawer,
  showMobileSearch,
  mobileSearchInput,
  entries,
  filteredEntries,
  levelCounts,
  activeLevels,
  expandedStacks,
  errorEntryIds,
  following,
  unseenCount,
  filterKeyword,
  keyword,
  logContainerRef,
  connectionStatus,
  connectionTone,
  changingLevel,
  handleLevelChange,
  selectFile,
  toggleLevel,
  resetFilters,
  toggleStack,
  setFollowing,
  jumpToNextError,
  clearLogs,
  downloadCurrentLog,
  downloadSystemLogs,
  handleScroll,
  formatSize,
} = useLogMonitor()

const CONNECTION_TEXT_CLASS = {
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  neutral: 'text-secondary',
} as const
const CONNECTION_DOT_CLASS = {
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  neutral: 'bg-border-dark',
} as const

const connectionTextClass = computed(() => CONNECTION_TEXT_CLASS[connectionTone.value])
const connectionDotClass = computed(() => CONNECTION_DOT_CLASS[connectionTone.value])

const emptyText = computed(() => {
  if (logFilesLoading.value) return '正在加载日志文件…'
  if (!activeFile.value) return logFiles.value.length ? '请选择日志文件' : '暂无日志文件'
  if (entries.value.length === 0) return '等待日志输出…'
  return '没有匹配的日志'
})

const highlight = (text: string) => splitByKeyword(text, keyword.value)

const isAppFrame = (frame: string) => /im\.zhaojun|^Caused by/.test(frame)

const entryMeta = (entry: LogEntry) =>
  [
    entry.thread && `线程 ${entry.thread}`,
    entry.user && `用户 ${entry.user}`,
    entry.ip && `IP ${entry.ip}`,
    entry.traceId && `Trace ${entry.traceId}`,
  ]
    .filter(Boolean)
    .join(' · ')

const closeMobileSearch = () => {
  showMobileSearch.value = false
  filterKeyword.value = ''
}

const handleCommand = (command: string) => {
  if (command === 'levels') showLevelDrawer.value = true
  else if (command === 'downloadCurrent') downloadCurrentLog()
  else if (command === 'downloadSystem') downloadSystemLogs()
  else if (command === 'clear') clearLogs()
}
</script>

<style scoped>
.zf-admin-log-workbench {
  container: zf-log / inline-size;
}

.zf-log-filters {
  @apply zf-scrollbar-none;
}

.zf-log-chip {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.375rem;
  height: 1.75rem;
  padding: 0 0.625rem;
  border: 1px solid rgb(var(--zf-border-rgb));
  border-radius: 9999px;
  font-size: 0.75rem;
  line-height: 1;
  white-space: nowrap;
  color: var(--el-text-color-regular);
  transition:
    background-color 0.15s,
    border-color 0.15s,
    color 0.15s;
}

.zf-log-chip:hover {
  background: var(--zf-hover-bg);
}

.zf-log-chip:focus-visible {
  outline: 2px solid var(--zfile-primary);
  outline-offset: 2px;
}

.zf-log-chip__count {
  font-variant-numeric: tabular-nums;
  color: var(--el-text-color-secondary);
}

.zf-log-chip--error {
  color: rgb(var(--zf-text-danger-rgb));
}

.zf-log-chip--warn {
  color: rgb(var(--zf-text-warning-rgb));
}

.zf-log-chip--on {
  border-color: rgb(var(--zfile-primary-rgb) / 0.45);
  background: rgb(var(--zfile-primary-rgb) / 0.1);
  color: rgb(var(--zf-text-zp-rgb));
}

.zf-log-chip--on .zf-log-chip__count {
  color: inherit;
}

.zf-log-chip--error.zf-log-chip--on {
  border-color: var(--el-color-danger-light-5);
  background: var(--el-color-danger-light-9);
  color: rgb(var(--zf-text-danger-rgb));
}

.zf-log-chip--warn.zf-log-chip--on {
  border-color: var(--el-color-warning-light-5);
  background: var(--el-color-warning-light-9);
  color: rgb(var(--zf-text-warning-rgb));
}

.zf-log-console {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 0.5rem 0;
  background: var(--zf-code-bg);
  color: var(--el-text-color-primary);
  font-family:
    var(--el-font-family-mono, ui-monospace), ui-monospace, SFMono-Regular, Menlo, Consolas,
    monospace;
  font-size: 13px;
  line-height: 20px;
}

.zf-log-line {
  display: grid;
  grid-template-columns: 6.5rem 3rem minmax(0, 13rem) minmax(0, 1fr);
  column-gap: 0.75rem;
  padding: 1px 1rem;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.zf-log-line:hover {
  background: rgb(var(--zf-border-rgb) / 0.35);
}

.zf-log-line--error {
  background: rgba(var(--el-color-danger-rgb), 0.08);
}

.zf-log-line--warn {
  background: rgba(var(--el-color-warning-rgb), 0.08);
}

.zf-log-line--raw .zf-log-line__message {
  grid-column: 1 / -1;
}

.zf-log-line__time,
.zf-log-line__logger {
  color: var(--el-text-color-secondary);
}

.zf-log-line__time {
  font-variant-numeric: tabular-nums;
}

.zf-log-line__level {
  font-weight: 700;
}

.zf-log-level--error,
.zf-log-line--error .zf-log-line__message,
.zf-log-line__exception {
  color: rgb(var(--zf-text-danger-rgb));
}

.zf-log-level--warn {
  color: rgb(var(--zf-text-warning-rgb));
}

.zf-log-level--info {
  color: rgb(var(--zf-text-zp-rgb));
}

.zf-log-level--debug,
.zf-log-level--trace {
  color: var(--el-text-color-secondary);
}

.zf-log-line__logger {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.zf-log-line__stack {
  grid-column: 4 / 5;
  margin-top: 2px;
}

.zf-log-line__frame {
  padding-left: 2ch;
  word-break: break-all;
  color: var(--el-text-color-secondary);
}

.zf-log-line__frame--app {
  color: var(--el-text-color-primary);
}

.zf-log-line__toggle {
  margin: 2px 0;
  border-radius: 4px;
  font-family: var(--el-font-family);
  font-size: 12px;
  color: rgb(var(--zf-text-zp-rgb));
}

.zf-log-line__toggle:hover {
  text-decoration: underline;
}

.zf-log-line__toggle:focus-visible,
.zf-log-statusbar__follow:focus-visible,
.zf-log-statusbar__action:focus-visible {
  outline: 2px solid var(--zfile-primary);
  outline-offset: 2px;
}

.zf-log-line mark {
  border-radius: 2px;
  padding: 0 1px;
  background: var(--el-color-warning-light-5);
  color: var(--el-text-color-primary);
}

.zf-log-console__empty {
  display: flex;
  height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  padding: 1.5rem;
  font-family: var(--el-font-family);
  font-size: 14px;
  color: var(--el-text-color-secondary);
  user-select: none;
}

.zf-log-statusbar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.875rem;
  height: 2.25rem;
  padding: 0 0.75rem;
  border-top: 1px solid var(--el-border-color-lighter);
  background: var(--el-bg-color);
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.zf-log-statusbar__follow,
.zf-log-statusbar__action {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  border-radius: 4px;
  white-space: nowrap;
}

.zf-log-statusbar__follow {
  color: rgb(var(--zf-text-success-rgb));
}

.zf-log-statusbar__dot {
  width: 7px;
  height: 7px;
  border-radius: 9999px;
  background: var(--el-color-success);
}

.zf-log-statusbar__follow--off {
  color: rgb(var(--zf-text-warning-rgb));
}

.zf-log-statusbar__follow--off .zf-log-statusbar__dot {
  background: var(--el-color-warning);
}

.zf-log-statusbar__action {
  color: var(--el-text-color-regular);
}

.zf-log-statusbar__action:hover:not(:disabled) {
  color: rgb(var(--zf-text-zp-rgb));
}

.zf-log-statusbar__action:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

@container zf-log (max-width: 860px) {
  .zf-log-line {
    grid-template-columns: 6.5rem 3rem minmax(0, 1fr);
  }

  .zf-log-line__logger {
    display: none;
  }

  .zf-log-line__stack {
    grid-column: 3 / 4;
  }
}

@container zf-log (max-width: 600px) {
  .zf-log-console {
    padding: 0;
  }

  .zf-log-line {
    display: block;
    padding: 0.375rem 0.75rem;
    border-bottom: 1px solid rgb(var(--zf-border-rgb) / 0.6);
  }

  .zf-log-line__time,
  .zf-log-line__level {
    margin-right: 0.5rem;
    font-size: 12px;
  }

  .zf-log-line__message {
    display: block;
    margin-top: 2px;
  }

  .zf-log-line__stack {
    margin-top: 0.25rem;
  }
}

@media (max-width: 639px) {
  .zf-log-statusbar {
    height: 2.75rem;
    gap: 0.625rem;
  }
}
</style>

<style>
.zf-log-file-menu .el-dropdown-menu__item {
  min-width: 16rem;
}

.zf-log-file-menu .el-dropdown-menu__item.is-current {
  color: rgb(var(--zf-text-zp-rgb));
  font-weight: 600;
}
</style>

<route lang="yaml">
meta:
  layout: admin
  name: 日志监控
</route>
