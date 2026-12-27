<template>
  <ZDialog
    v-model="internalVisible"
    class="zf-dialog-max-w-95"
    dialog-class="zf-upload-conflict-dialog zf-dialog-max-h-80 zf-dialog-content-flex-col"
    size="md"
    :title="dialogTitle"
    :subtitle="dialogSubtitle"
    :icon="ExclamationTriangleIcon"
    icon-tone="warning"
    close-on-back
    :show-footer="false"
    @close="handleCancel"
  >
    <div class="flex min-h-0 flex-1 flex-col gap-4">
      <div class="zf-upload-conflict-dialog__toolbar">
        <div>
          <strong>批量应用</strong>
        </div>
        <div class="flex shrink-0 flex-wrap gap-2">
          <el-button
            v-if="isActionAvailable('overwrite')"
            size="small"
            @click="applyAll('overwrite')"
          >
            全部覆盖
          </el-button>
          <el-button v-if="isActionAvailable('rename')" size="small" @click="applyAll('rename')">
            全部重命名
          </el-button>
          <el-button v-if="isActionAvailable('skip')" size="small" @click="applyAll('skip')">
            全部跳过
          </el-button>
        </div>
      </div>

      <div class="zf-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto pr-1" data-dialog-scroll>
        <div
          v-for="item in conflicts"
          :key="item.id"
          class="zf-upload-conflict-dialog__item"
          :class="{ 'opacity-70': item.writable === false }"
        >
          <div class="flex items-start gap-3">
            <div class="mt-0.5 shrink-0">
              <SiteFileIcon
                :file-name="item.name"
                :name="
                  'file-type-' + getFileIconName({ type: item.type || 'FILE', name: item.name })
                "
                class="h-6 w-6"
              />
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <span class="truncate text-sm font-medium text-primary" :title="item.name">
                  {{ item.name }}
                </span>
                <ZStatusBadge type="warning" size="sm" class="shrink-0">
                  {{ conflictBadge(item) }}
                </ZStatusBadge>
              </div>
              <div class="mt-1 flex items-center gap-3 text-xs text-secondary">
                <span v-if="item.size">{{ fileSizeFormat(item.size || 0) }}</span>
                <span class="truncate" :title="formatPathForDisplay(item.path)">
                  {{ formatPathForDisplay(item.path) }}
                </span>
              </div>
              <div v-if="item.writable === false" class="mt-1 text-xs text-danger">
                {{ item.message || '无权限，无法上传到该目录' }}
              </div>
            </div>
          </div>

          <div
            v-if="item.writable !== false"
            class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 pl-9"
          >
            <el-radio-group
              v-model="decisions[item.id].action"
              size="small"
              class="zf-upload-conflict-dialog__action-group"
              :class="{
                'zf-upload-conflict-dialog__action-group--renaming':
                  decisions[item.id].action === 'rename',
              }"
            >
              <el-radio
                v-if="isActionAvailable('overwrite')"
                value="overwrite"
                :disabled="item.directoryConflict || item.batchConflict"
                >覆盖</el-radio
              >
              <el-radio
                v-if="isActionAvailable('rename')"
                value="rename"
                class="zf-upload-conflict-dialog__rename-option"
                >重命名</el-radio
              >
              <el-input
                v-if="decisions[item.id].action === 'rename'"
                v-model="decisions[item.id].finalName"
                size="small"
                class="zf-upload-conflict-dialog__rename-input w-52"
                :class="{
                  'zf-upload-conflict-dialog__rename-input--invalid': renameErrors[item.id],
                }"
                placeholder="新文件名"
                aria-label="新文件名"
              />
              <el-radio v-if="isActionAvailable('skip')" value="skip">跳过</el-radio>
            </el-radio-group>

            <span v-if="item.directoryConflict" class="text-xs text-placeholder">
              同名文件夹不可覆盖
            </span>
            <span v-else-if="item.batchConflict" class="text-xs text-placeholder">
              本批次内有重名，建议重命名
            </span>
            <div v-if="renameErrors[item.id]" class="w-full text-xs text-danger">
              {{ renameErrors[item.id] }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-3">
        <el-button class="min-w-24" @click="handleCancel">{{ cancelText }}</el-button>
        <el-button
          type="primary"
          class="min-w-24"
          :disabled="hasRenameErrors"
          @click="handleConfirm"
        >
          {{ confirmText }}
        </el-button>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import ExclamationTriangleIcon from '~icons/heroicons/exclamation-triangle'
import { fileSizeFormat, formatPathForDisplay, getFileIconName } from '~/utils'
import type { UploadConflictCheckResult, UploadConflictResolution } from '~/services/upload/types'

type RowAction = UploadConflictResolution['action']

const props = defineProps<{
  visible: boolean
  conflicts: UploadConflictCheckResult[]
  dialogTitle?: string
  dialogDescription?: string
  availableActions?: RowAction[]
  cancelText?: string
  confirmText?: string
  strictRename?: boolean
  unavailableNames?: string[]
  inlineRenameValidation?: boolean
}>()

const dialogTitle = computed(() => props.dialogTitle || '上传冲突处理')
const dialogDescription = computed(() => props.dialogDescription || '')
const dialogSubtitle = computed(
  () => dialogDescription.value || `检测到 ${props.conflicts.length} 个冲突，确认每个项目的处理方式`
)
const availableActions = computed<RowAction[]>(() =>
  props.availableActions?.length ? props.availableActions : ['overwrite', 'rename', 'skip']
)
const cancelText = computed(() => props.cancelText || '取消上传')
const confirmText = computed(() => props.confirmText || '按所选方式继续')
const unavailableNameSet = computed(() => new Set(props.unavailableNames || []))
const toast = useToast()

const emit = defineEmits<{
  (_e: 'update:visible', _val: boolean): void
  (_e: 'confirm', _resolutions: UploadConflictResolution[]): void
  (_e: 'cancel'): void
}>()

const internalVisible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val),
})

const decisions = reactive<Record<string, { action: RowAction; finalName: string }>>({})

const isActionAvailable = (action: RowAction) => availableActions.value.includes(action)

watch(
  () => props.conflicts,
  (list) => {
    Object.keys(decisions).forEach((key) => delete decisions[key])
    for (const item of list) {
      const defaultAction = isActionAvailable('rename') ? 'rename' : availableActions.value[0]
      if (!defaultAction) {
        continue
      }
      decisions[item.id] = {
        action: defaultAction,
        finalName: item.suggestedName || item.name,
      }
    }
  },
  { immediate: true }
)

const renameErrors = computed<Record<string, string>>(() => {
  const errors: Record<string, string> = {}
  if (!props.inlineRenameValidation) {
    return errors
  }
  const nameCount = new Map<string, number>()
  const renamed: { id: string; name: string }[] = []
  for (const item of props.conflicts) {
    const decision = decisions[item.id]
    if (item.writable === false || !decision || decision.action !== 'rename') {
      continue
    }
    const name = decision.finalName?.trim() || ''
    renamed.push({ id: item.id, name })
    nameCount.set(name, (nameCount.get(name) || 0) + 1)
  }
  for (const { id, name } of renamed) {
    if (!name) {
      errors[id] = '请输入新文件名'
    } else if (/[/\\]/.test(name)) {
      errors[id] = '文件名不能包含 / 或 \\'
    } else if (unavailableNameSet.value.has(name)) {
      errors[id] = `「${name}」已存在，请更换名称`
    } else if ((nameCount.get(name) || 0) > 1) {
      errors[id] = '与本批次其他文件重名，请分别命名'
    }
  }
  return errors
})

const hasRenameErrors = computed(() => Object.keys(renameErrors.value).length > 0)

const conflictBadge = (item: UploadConflictCheckResult) => {
  if (item.batchConflict) {
    return '本批次重名'
  }
  if (item.directoryConflict) {
    return '已存在同名文件夹'
  }
  return '已存在'
}

const applyAll = (action: RowAction) => {
  props.conflicts.forEach((item) => {
    if (item.writable === false) {
      return
    }
    if (action === 'overwrite' && (item.directoryConflict || item.batchConflict)) {
      return
    }
    if (decisions[item.id]) {
      decisions[item.id].action = action
    }
  })
}

const handleConfirm = () => {
  if (hasRenameErrors.value) {
    return
  }
  const resolutions: UploadConflictResolution[] = []
  const finalNameSet = new Set<string>()
  for (const item of props.conflicts) {
    if (item.writable === false) {
      continue
    }
    const decision = decisions[item.id]
    if (!decision) {
      continue
    }
    let finalName: string | undefined
    if (decision.action === 'rename') {
      const trimmed = decision.finalName?.trim()
      if (props.strictRename) {
        if (!trimmed || /[/\\]/.test(trimmed)) {
          toast.warning(`请为「${item.name}」输入有效的新名称`)
          return
        }
        if (unavailableNameSet.value.has(trimmed)) {
          toast.warning(`「${trimmed}」已存在，请更换名称`)
          return
        }
        if (finalNameSet.has(trimmed)) {
          toast.warning(`新名称「${trimmed}」重复，请分别命名`)
          return
        }
        finalNameSet.add(trimmed)
        finalName = trimmed
      } else {
        finalName = trimmed && !/[/\\]/.test(trimmed) ? trimmed : item.suggestedName || item.name
      }
    }
    resolutions.push({ id: item.id, action: decision.action, finalName })
  }
  emit('confirm', resolutions)
  internalVisible.value = false
}

const handleCancel = () => {
  emit('cancel')
  internalVisible.value = false
}
</script>

<style scoped lang="scss">
:global(
  .zf-upload-conflict-dialog.zf-dialog-max-h-80:not(.zf-dialog--fullscreen) .el-dialog__body
) {
  display: flex;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
}

:global(
  .zf-upload-conflict-dialog.zf-dialog-max-h-80:not(.zf-dialog--fullscreen) .zf-dialog__content
) {
  height: auto;
  min-height: 0;
  flex: 1;
}

.zf-upload-conflict-dialog__toolbar {
  @apply flex flex-col gap-3 border-b border-border-light pb-4 sm:flex-row sm:items-center sm:justify-between;

  strong {
    @apply text-sm font-semibold text-primary;
  }

  p {
    @apply mt-1 text-xs leading-5 text-secondary;
  }
}

.zf-upload-conflict-dialog__item {
  @apply rounded-zf-lg border border-border-light bg-surface p-4 transition-colors duration-300 hover:border-border;
}

.zf-upload-conflict-dialog__rename-input--invalid {
  --el-input-border-color: var(--el-color-danger);
  --el-input-hover-border-color: var(--el-color-danger);
  --el-input-focus-border-color: var(--el-color-danger);
}

.zf-upload-conflict-dialog__action-group {
  &--renaming {
    :deep(.zf-upload-conflict-dialog__rename-option) {
      margin-right: 8px;
    }

    :deep(.zf-upload-conflict-dialog__rename-input) {
      margin-right: 12px;
    }
  }
}
</style>
