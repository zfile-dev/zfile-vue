<template>
  <div class="zf-upload-overview">
    <div class="zf-upload-overview__top">
      <div class="zf-upload-overview__head">
        <div class="zf-upload-overview__headline" :class="headlineClass">
          <i-heroicons-check v-if="phase === 'done'" class="h-6 w-6" />
          <i-heroicons-signal-slash v-else-if="phase === 'offline'" class="h-6 w-6" />
          <span>{{ headline }}</span>
        </div>
        <ZStatusBadge
          v-if="counts.attention && phase !== 'attention'"
          type="danger"
          dot
          clickable
          @click="emit('jumpAttention')"
        >
          {{ counts.attention }} 项需要处理
        </ZStatusBadge>
      </div>

      <div class="zf-upload-overview__btns zf-btn-row">
        <template v-if="phase === 'done'">
          <el-button @click="clearFinishedInDialog">清除记录</el-button>
          <el-button type="primary" @click="emit('close')">完成</el-button>
        </template>
        <template v-else-if="phase !== 'preparing'">
          <el-button
            v-if="runningCount + counts.paused > 0"
            text
            class="zf-upload-overview__cancel"
            @click="cancelAllInDialog"
          >
            取消全部
          </el-button>
          <el-button v-if="runningCount > 0 && phase !== 'offline'" @click="pauseAllInDialog">
            <i-heroicons-pause class="mr-1 h-3.5 w-3.5" />全部暂停
          </el-button>
          <el-button v-else-if="counts.paused" type="primary" @click="resumeAllInDialog">
            <i-heroicons-play class="mr-1 h-3.5 w-3.5" />全部继续
          </el-button>
          <el-button
            v-else-if="counts.error && !counts.conflict"
            type="primary"
            @click="retryAllErrorUploads"
          >
            <i-heroicons-arrow-path class="mr-1 h-3.5 w-3.5" />全部重试
          </el-button>
        </template>
        <template v-if="phase !== 'preparing'">
          <el-dropdown v-if="canUploadFile && canUploadFolder" trigger="click">
            <el-button>
              <i-heroicons-plus class="mr-1 h-3.5 w-3.5" />添加
              <i-heroicons-chevron-down class="ml-1 h-3 w-3" />
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="emit('pickFile')">
                  <i-heroicons-document class="mr-2 h-4 w-4" />选择文件
                </el-dropdown-item>
                <el-dropdown-item :disabled="!folderPickerSupported" @click="emit('pickFolder')">
                  <i-heroicons-folder class="mr-2 h-4 w-4" />选择文件夹
                </el-dropdown-item>
                <div class="zf-upload-overview__menu-tip">
                  {{
                    folderPickerSupported
                      ? `也可以直接拖入，或按 ${pasteShortcut} 粘贴`
                      : '当前浏览器不支持选择文件夹，可直接拖入'
                  }}
                </div>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-button
            v-else-if="canUploadFile"
            :title="`也可以直接拖入，或按 ${pasteShortcut} 粘贴`"
            @click="emit('pickFile')"
          >
            <i-heroicons-plus class="mr-1 h-3.5 w-3.5" />添加文件
          </el-button>
          <el-button
            v-else-if="canUploadFolder"
            :disabled="!folderPickerSupported"
            :title="
              folderPickerSupported
                ? '也可以直接拖入文件夹'
                : '当前浏览器不支持选择文件夹，可直接拖入'
            "
            @click="emit('pickFolder')"
          >
            <i-heroicons-plus class="mr-1 h-3.5 w-3.5" />添加文件夹
          </el-button>
        </template>
        <el-dropdown v-if="isDev" trigger="click">
          <button
            type="button"
            class="zf-icon-btn zf-icon-btn--md"
            aria-label="开发调试操作"
            title="开发调试操作"
          >
            <i-heroicons-ellipsis-horizontal class="h-4 w-4" />
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item @click="loadMockInDialog">生成样例</el-dropdown-item>
              <el-dropdown-item :disabled="!uploadMockMode" @click="clearMockInDialog">
                清空样例
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>

    <div
      class="zf-upload-overview__bar"
      :class="[`zf-upload-overview__bar--${barMode}`]"
      role="progressbar"
      aria-label="总进度"
      :aria-valuenow="barMode === 'indeterminate' ? undefined : overallPercent"
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <i :style="barMode === 'indeterminate' ? undefined : { width: `${overallPercent}%` }" />
    </div>

    <div class="zf-upload-overview__sub">
      <template v-if="phase === 'preparing'">
        <span v-if="uploadPreparing?.found">
          已发现 <b class="tabular-nums">{{ formatCount(uploadPreparing.found) }}</b> 个文件
        </span>
        <span v-else>文件读取完成后会自动开始上传</span>
        <template v-if="uploadPreparing?.phase === 'check'">
          <span class="zf-upload-overview__sep">·</span>
          <span>检查完成后自动开始上传</span>
        </template>
      </template>
      <template v-else>
        <span>
          已传 <b class="tabular-nums">{{ loadedSizeText }}</b> / {{ totalSizeText }}
        </span>
        <template v-if="totalSpeedText && phase === 'uploading'">
          <span class="zf-upload-overview__sep">·</span>
          <span class="tabular-nums">{{ totalSpeedText }}</span>
        </template>
        <span class="zf-upload-overview__sep">·</span>
        <span>
          <span class="tabular-nums"
            >{{ formatCount(counts.finished) }}/{{ formatCount(counts.total) }}</span
          >
          完成
        </span>
        <template v-if="counts.skipped">
          <span class="zf-upload-overview__sep">·</span>
          <span>{{ counts.skipped }} 项已跳过</span>
        </template>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatCount } from '~/composables/file/upload/formatCount'
import useFileUpload from '~/composables/file/upload/useFileUpload'
import useUploadDialogActions from '~/composables/file/upload/useUploadDialogActions'
import useUploadPresentation from '~/composables/file/upload/useUploadPresentation'
import useGlobalConfigStore from '~/stores/global-config'

defineProps<{
  canUploadFile: boolean
  canUploadFolder: boolean
  folderPickerSupported: boolean
}>()

const emit = defineEmits<{
  close: []
  jumpAttention: []
  pickFile: []
  pickFolder: []
}>()

const pasteShortcut =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘V' : 'Ctrl+V'

const { uploadPreparing, retryAllErrorUploads } = useFileUpload()
const {
  phase,
  counts,
  overallPercent,
  totalSpeedText,
  totalEtaText,
  totalSizeText,
  loadedSizeText,
} = useUploadPresentation()
const {
  uploadMockMode,
  clearFinishedInDialog,
  loadMockInDialog,
  clearMockInDialog,
  pauseAllInDialog,
  resumeAllInDialog,
  cancelAllInDialog,
} = useUploadDialogActions()

const globalConfigStore = useGlobalConfigStore()
const isDev = computed(() => globalConfigStore.zfileConfig?.env === 'dev')

const runningCount = computed(
  () => counts.value.uploading - counts.value.relay + counts.value.queued
)

const headline = computed(() => {
  const c = counts.value
  switch (phase.value) {
    case 'preparing':
      if (uploadPreparing.value?.phase === 'folder') {
        return '正在创建文件夹…'
      }
      return uploadPreparing.value?.phase === 'check' ? '正在检查同名文件…' : '正在读取文件…'
    case 'done':
      return '全部上传完成'
    case 'relay':
      return `等待服务器确认 · ${formatCount(c.relay)} 项`
    case 'paused':
      return `已暂停，还有 ${formatCount(c.paused)} 项`
    case 'offline':
      return '网络已断开，恢复后自动继续'
    case 'attention':
      return c.conflict ? `${c.attention} 项需要处理` : `上传结束，${c.error} 项失败`
    default:
      return totalEtaText.value ? `还剩 ${totalEtaText.value}` : '正在计算剩余时间…'
  }
})

const headlineClass = computed(() => {
  if (phase.value === 'done') {
    return 'text-success'
  }
  if (phase.value === 'paused' || phase.value === 'offline') {
    return 'text-warning'
  }
  if (phase.value === 'preparing') {
    return 'zf-upload-overview__headline--small'
  }
  return ''
})

const barMode = computed(() => {
  if (phase.value === 'preparing' || phase.value === 'relay') {
    return 'indeterminate'
  }
  if (phase.value === 'done') {
    return 'done'
  }
  if (phase.value === 'paused' || phase.value === 'offline') {
    return 'paused'
  }
  return 'active'
})
</script>

<style scoped>
.zf-upload-overview {
  @apply border-b border-border-light px-5 py-3.5;
}

.zf-upload-overview__top {
  @apply flex items-center gap-3;
}

.zf-upload-overview__head {
  @apply flex min-w-0 flex-1 flex-wrap items-center gap-2.5;
}

.zf-upload-overview__headline {
  @apply inline-flex items-center gap-2 text-2xl font-semibold leading-8 text-primary;
}

.zf-upload-overview__headline--small {
  @apply text-xl;
}

.zf-upload-overview__btns {
  @apply flex shrink-0 items-center gap-1.5;
}

.zf-upload-overview__cancel:hover {
  @apply text-danger;
}

.zf-upload-overview__menu-tip {
  @apply mt-1 border-t border-border-lighter px-4 pb-1 pt-2 text-xs text-secondary;
}

.zf-upload-overview__bar {
  @apply relative mt-3 h-1 overflow-hidden rounded-full bg-border-light;
}

.zf-upload-overview__bar > i {
  @apply block h-full rounded-full bg-zp;
  transition:
    width 0.3s linear,
    background-color 0.2s;
}

.zf-upload-overview__bar--paused > i {
  @apply bg-warning;
}

.zf-upload-overview__bar--done > i {
  @apply bg-success;
}

.zf-upload-overview__bar--indeterminate > i {
  @apply zf-progress-indeterminate;
}

.zf-upload-overview__sub {
  @apply mt-2 flex flex-wrap gap-1.5 text-[13px] text-secondary;
}

.zf-upload-overview__sub b {
  @apply font-medium text-regular;
}

.zf-upload-overview__sep {
  @apply text-placeholder;
}

@media (max-width: 767px) {
  .zf-upload-overview {
    @apply px-4 py-3;
  }

  .zf-upload-overview__top {
    @apply flex-wrap gap-y-2.5;
  }

  .zf-upload-overview__headline {
    @apply text-xl leading-7;
  }

  .zf-upload-overview__btns {
    @apply order-3 w-full;
  }

  .zf-upload-overview__btns .el-button {
    @apply h-9 flex-1;
  }

  .zf-upload-overview__btns .zf-upload-overview__cancel {
    @apply flex-none px-3;
  }
}
</style>
