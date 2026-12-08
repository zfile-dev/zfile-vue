<template>
  <div
    class="zf-admin-save-bar flex w-full items-center justify-between"
    :class="
      variant === 'card'
        ? 'flex-wrap gap-3 rounded-zf-2xl border border-zf-edge bg-surface px-4 py-4 shadow-zf-card transition-colors sm:px-6'
        : 'flex-wrap gap-4'
    "
    :aria-busy="saving"
  >
    <div class="flex min-w-0 items-center gap-2 text-xs" role="status" aria-live="polite">
      <template v-if="errorCount > 0">
        <span class="h-2 w-2 shrink-0 rounded-full bg-danger" aria-hidden="true" />
        <button
          type="button"
          class="font-medium text-danger underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-danger"
          data-testid="admin-save-errors"
          @click="(locateError ?? focusFirstSettingError)()"
        >
          有 {{ errorCount }} 项需要修正
        </button>
      </template>
      <template v-else-if="dirty !== undefined">
        <span
          class="h-2 w-2 shrink-0 rounded-full"
          :class="dirty ? 'animate-pulse bg-warning motion-reduce:animate-none' : 'bg-success'"
          aria-hidden="true"
        />
        <span :class="dirty ? 'font-medium text-warning' : 'text-secondary'">
          {{ dirty ? '有未保存的更改' : '所有更改已保存' }}
        </span>
      </template>
    </div>
    <div class="zf-btn-row flex max-w-full flex-wrap items-center justify-end gap-2 max-sm:w-full">
      <el-popconfirm
        v-if="showReset && dirty"
        title="放弃所有未保存的修改，恢复为保存前？"
        width="240"
        confirm-button-text="恢复"
        confirm-button-type="danger"
        cancel-button-text="取消"
        @confirm="handleReset"
      >
        <template #reference>
          <el-button
            :icon="ArrowUturnLeftIcon"
            :disabled="saving"
            :size="variant === 'plain' ? 'large' : 'default'"
            data-testid="admin-save-reset"
          >
            恢复为保存前
          </el-button>
        </template>
      </el-popconfirm>
      <el-button
        type="primary"
        :icon="CheckBadgeIcon"
        :loading="saving"
        :disabled="isSaveDisabled"
        :size="variant === 'plain' ? 'large' : 'default'"
        :class="{ 'px-8': variant === 'plain' }"
        data-testid="admin-save-submit"
        @click="handleSave"
      >
        {{ saveButtonText }}
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ArrowUturnLeftIcon from '~icons/heroicons/arrow-uturn-left'
import CheckBadgeIcon from '~icons/heroicons/check-badge'
import { focusFirstSettingError } from '~/composables/admin/useSaveValidation'

const props = withDefaults(
  defineProps<{
    dirty?: boolean
    saving?: boolean
    saveDisabled?: boolean
    saveButtonText?: string
    showReset?: boolean
    errorCount?: number
    variant?: 'card' | 'plain'
    locateError?: () => void
  }>(),
  {
    dirty: undefined,
    saving: false,
    saveDisabled: false,
    saveButtonText: '保存更改',
    showReset: false,
    errorCount: 0,
    variant: 'card',
    locateError: undefined,
  }
)

const emit = defineEmits<{
  save: []
  reset: []
}>()

const isSaveDisabled = computed(() => props.saving || props.saveDisabled || props.dirty === false)

const handleSave = () => {
  if (!isSaveDisabled.value) emit('save')
}

const handleReset = () => {
  if (props.dirty && !props.saving) emit('reset')
}
</script>
