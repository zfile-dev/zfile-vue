<template>
  <div
    class="zf-storage-edit__footer pb-safe-3 relative z-20 flex shrink-0 flex-col gap-3 border-t border-border bg-surface px-4 pt-3 sm:px-6 sm:py-4 lg:px-8"
  >
    <div
      v-if="showConnectionTest && connectionTestState === 'failed' && connectionTestResult"
      class="storage-edit-footer__result"
    >
      <ExclamationTriangleIcon class="storage-edit-footer__result-icon" />
      <div class="storage-edit-footer__result-msg">{{ connectionTestResult.message }}</div>
      <button
        type="button"
        class="storage-edit-footer__result-close"
        title="关闭"
        aria-label="关闭"
        @click="emit('clearConnectionTest')"
      >
        <XMarkIcon class="h-4 w-4" aria-hidden="true" />
      </button>
    </div>

    <div class="storage-edit-footer__actions zf-btn-row">
      <div
        v-if="errorCount"
        class="mr-auto flex items-center gap-3 text-sm max-sm:basis-full"
        data-testid="storage-edit-errors"
      >
        <span class="inline-flex items-center gap-1.5 text-danger" role="status">
          <ExclamationCircleIcon class="h-4 w-4" aria-hidden="true" />
          有 {{ errorCount }} 项需要修改
        </span>
        <button
          type="button"
          class="inline-flex items-center gap-1 border-l border-border pl-3 text-zp hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
          @click="emit('locateError')"
        >
          {{ errorCount > 1 ? '下一处错误' : '定位错误' }}
          <ArrowDownIcon class="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div v-if="showConnectionTest" class="storage-edit-footer__test">
        <el-button
          class="text-regular"
          :icon="BeakerIcon"
          :loading="connectionTestLoading"
          :disabled="loading || webdavCopyProbeLoading"
          @click="emit('testConnection')"
        >
          {{ connectionTestState === 'idle' ? '测试连接' : '重新测试' }}
        </el-button>

        <span
          v-if="connectionTestState === 'success' && connectionTestResult"
          class="storage-edit-footer__badge storage-edit-footer__badge--ok"
        >
          <CheckCircleIcon class="h-4 w-4" />
          连接成功 · {{ connectionTestResult.costMs }}ms
        </span>
        <span
          v-else-if="connectionTestState === 'failed' && connectionTestResult"
          class="storage-edit-footer__badge storage-edit-footer__badge--err"
        >
          <XCircleIcon class="h-4 w-4" />
          连接失败 · {{ connectionTestResult.costMs }}ms
        </span>
        <span
          v-else-if="connectionTestState === 'changed'"
          class="text-sm text-secondary"
          role="status"
          >配置已变更，请重新测试</span
        >
      </div>

      <el-button
        :icon="ChevronLeftIcon"
        :disabled="loading || webdavCopyProbeLoading || isFirstStep"
        @click="emit('prev')"
      >
        上一步
      </el-button>
      <el-button
        :type="!isEditMode && !isLastStep ? 'primary' : 'default'"
        :disabled="loading || webdavCopyProbeLoading || isLastStep"
        @click="emit('next')"
      >
        下一步
        <el-icon class="el-icon--right"><ChevronRightIcon /></el-icon>
      </el-button>
      <el-button
        :type="isEditMode || isLastStep ? 'primary' : 'default'"
        :icon="CheckBadgeIcon"
        :loading="loading"
        :disabled="saveDisabled || webdavCopyProbeLoading || !(isLastStep || isEditMode)"
        @click="emit('submit')"
      >
        保存设置
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import ArrowDownIcon from '~icons/heroicons/arrow-down'
import ExclamationCircleIcon from '~icons/heroicons/exclamation-circle'
import BeakerIcon from '~icons/heroicons/beaker'
import CheckBadgeIcon from '~icons/heroicons/check-badge-solid'
import CheckCircleIcon from '~icons/heroicons/check-circle'
import ChevronLeftIcon from '~icons/heroicons/chevron-left-20-solid'
import ChevronRightIcon from '~icons/heroicons/chevron-right-20-solid'
import ExclamationTriangleIcon from '~icons/heroicons/exclamation-triangle'
import XCircleIcon from '~icons/heroicons/x-circle'
import XMarkIcon from '~icons/heroicons/x-mark'
import type {
  ConnectionTestResult,
  ConnectionTestState,
} from '../composables/useStorageTestConnection'

defineProps<{
  errorCount: number
  loading: boolean
  isFirstStep: boolean
  isLastStep: boolean
  isEditMode: boolean
  showConnectionTest: boolean
  connectionTestLoading: boolean
  connectionTestState: ConnectionTestState
  connectionTestResult: ConnectionTestResult | null
  webdavCopyProbeLoading: boolean
  saveDisabled?: boolean
}>()

const emit = defineEmits([
  'locateError',
  'prev',
  'next',
  'submit',
  'testConnection',
  'clearConnectionTest',
])
</script>

<style scoped>
.zf-storage-edit__footer {
  box-shadow: 0 -4px 12px rgb(0 0 0 / 4%);
}

.storage-edit-footer__actions {
  @apply flex flex-wrap items-center justify-end gap-2 sm:gap-3;

  > .el-button {
    @apply max-sm:flex-1 max-sm:px-2;
  }
}

.storage-edit-footer__test {
  @apply flex flex-wrap items-center gap-3 max-sm:basis-full sm:mr-auto;
}

.storage-edit-footer__badge {
  @apply inline-flex items-center gap-1 text-sm font-medium;
}

.storage-edit-footer__badge--ok {
  @apply text-success;
}

.storage-edit-footer__badge--err {
  @apply text-danger;
}

.storage-edit-footer__result {
  @apply flex items-start gap-2 rounded-zf-md bg-danger-soft p-3 text-sm text-danger;
}

.storage-edit-footer__result-icon {
  @apply mt-0.5 h-4 w-4 shrink-0;
}

.storage-edit-footer__result-msg {
  @apply min-w-0 flex-1 break-words;
}

.storage-edit-footer__result-close {
  @apply shrink-0 rounded-zf-sm p-0.5 text-danger opacity-70 transition-opacity hover:opacity-100;
}
</style>
