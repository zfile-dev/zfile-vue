<template>
  <section class="zf-download-failures" :aria-label="title">
    <header class="sticky top-0 z-10 mb-1 flex items-center justify-between gap-2 bg-surface">
      <h2 class="text-xs font-medium text-primary">{{ title }}（{{ items.length }}）</h2>
      <button
        type="button"
        class="inline-flex min-h-7 items-center gap-1 rounded-zf-sm px-1 text-xs text-zp hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp disabled:cursor-wait"
        :disabled="copying"
        @click="copyFailures"
      >
        <i-heroicons-check v-if="copied" class="h-3.5 w-3.5" />
        <i-heroicons-document-duplicate v-else class="h-3.5 w-3.5" />
        <span aria-live="polite">{{
          copied ? '清单已复制' : copying ? '复制中' : '复制清单'
        }}</span>
      </button>
    </header>
    <ul
      class="zf-download-failures__list divide-y divide-border-light"
      :aria-label="`${title}清单`"
    >
      <li
        v-for="(file, index) in files"
        :key="`${file.item.kind}:${file.fullPath}:${index}`"
        class="space-y-1 py-2 text-xs last:pb-0"
        :data-file-name="file.name"
        :data-path="file.path"
      >
        <p class="break-words font-medium text-primary">{{ file.name }}</p>
        <p class="break-words text-secondary">{{ formatPathForDisplay(file.path) }}</p>
        <p class="whitespace-pre-wrap break-words font-mono text-regular">{{ file.reason }}</p>
        <div
          v-if="file.item.diagnostics && showDownloadDiagnostics(file.item.diagnostics)"
          class="flex flex-wrap items-center gap-x-1 tabular-nums text-secondary"
          data-download-diagnostics
        >
          <span
            :title="
              file.item.kind === 'folder' ? '从开始读取目录到捕获失败' : DOWNLOAD_DURATION_HELP
            "
          >
            耗时 {{ formatDownloadDuration(file.item.diagnostics.durationMs) }}
          </span>
          <span aria-hidden="true">·</span>
          <time
            :datetime="file.item.diagnostics.failedAt"
            :title="'失败于 ' + formatDownloadFailureTime(file.item.diagnostics.failedAt, true)"
            >{{ formatDownloadFailureTime(file.item.diagnostics.failedAt) }}</time
          >
        </div>
        <p v-if="file.hint" class="break-words text-regular" data-download-timeout-hint>
          {{ file.hint }}
        </p>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import type { FailedFileItem } from '~/stores/download-task'
import {
  concatPath,
  copyToClipboard,
  formatPathForDisplay,
  getParentPath,
  getPathBaseName,
} from '~/utils'
import {
  DOWNLOAD_DURATION_HELP,
  formatDownloadDuration,
  formatDownloadFailureTime,
  getDownloadFailureReason,
  getDownloadTimeoutHint,
  showDownloadDiagnostics,
} from '~/utils/download-task'

const props = defineProps<{ items: FailedFileItem[]; title: string; packageName: string }>()
const copied = ref(false)
const copying = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | undefined
let copyVersion = 0
const files = computed(() =>
  props.items.map((item) => {
    const name = getPathBaseName(item.name)
    return {
      item,
      name,
      path: item.path ?? getParentPath(item.name),
      fullPath: item.path === undefined ? item.name : concatPath(item.path, name),
      reason: getDownloadFailureReason(item),
      hint: getDownloadTimeoutHint(item.diagnostics),
    }
  })
)
const failureText = computed(() =>
  [
    'ZFile 打包下载失败清单',
    ...(props.packageName ? [`压缩包：${props.packageName}`] : []),
    `未包含的内容：${props.items.length} 项`,
    ...files.value.map(({ item, fullPath, reason, hint }) => {
      const diagnostics = item.diagnostics
      const lines = [
        `${item.kind === 'folder' ? '文件夹' : '文件'}：${fullPath}`,
        `原始信息：${reason}`,
      ]
      if (diagnostics) {
        lines.push(
          `HTTP status：${diagnostics.httpStatus ?? '未获取到响应'}`,
          `HTTP statusText：${diagnostics.statusText === null ? '未获取到响应' : JSON.stringify(diagnostics.statusText)}`,
          `失败时间：${formatDownloadFailureTime(diagnostics.failedAt, true)}`,
          `处理耗时：${diagnostics.durationMs} ms`,
          `失败阶段：${{ request: '等待 GET 响应', 'read-zip': '读取响应流 / 写入 ZIP', folder: '读取文件夹' }[diagnostics.stage]}`
        )
      }
      if (hint) lines.push(`辅助线索：${hint}`)
      return lines.join('\n')
    }),
  ].join('\n\n')
)

watch(
  () => props.items,
  () => {
    clearTimeout(copyTimer)
    copied.value = false
    copying.value = false
    copyVersion++
  }
)

async function copyFailures() {
  const version = copyVersion
  copying.value = true
  try {
    const success = await copyToClipboard(failureText.value, false)
    if (version !== copyVersion || !success) return
    copied.value = true
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => (copied.value = false), 2500)
  } finally {
    if (version === copyVersion) copying.value = false
  }
}

onBeforeUnmount(() => {
  clearTimeout(copyTimer)
  copyVersion++
})
</script>
