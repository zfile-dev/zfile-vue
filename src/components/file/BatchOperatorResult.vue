<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import ZDialogHeader from '~/components/common/dialog/ZDialogHeader.vue'
import XMarkIcon from '~icons/heroicons/x-mark'
import useBatchOperatorResult from '~/composables/file/useBatchOperatorResult'
import { formatPathForDisplay, getFileIconName } from '~/utils'

const { visible, operatorResultList, operationLabel } = useBatchOperatorResult()
const containAll = ref(false)

const failedResults = computed(() => operatorResultList.value.filter((item) => !item.success))
const successCount = computed(() => operatorResultList.value.length - failedResults.value.length)
const displayedResults = computed(() =>
  containAll.value ? operatorResultList.value : failedResults.value
)
const isSingleFailure = computed(
  () => operatorResultList.value.length === 1 && failedResults.value.length === 1
)
const dialogTitle = computed(() =>
  isSingleFailure.value ? `${operationLabel.value}失败` : `部分文件${operationLabel.value}失败`
)
const dialogSubtitle = computed(() => {
  if (isSingleFailure.value) {
    return `未能${operationLabel.value}所选项目，请查看失败原因`
  }
  return `已处理 ${operatorResultList.value.length} 项，${successCount.value} 项成功，${failedResults.value.length} 项失败`
})

watch(operatorResultList, () => {
  containAll.value = false
})
</script>

<template>
  <ZDialog
    v-model="visible"
    close-on-click-modal
    class="zf-batch-operator-result-dialog zf-dialog-max-w-95"
    dialog-class="zf-batch-operator-result-dialog__panel zf-dialog-max-h-80"
    size="md"
    close-on-back
    destroy-on-close
    :show-footer="false"
  >
    <template #header>
      <ZDialogHeader :subtitle="dialogSubtitle" :icon="XMarkIcon" tone="danger">
        <template #title>
          <span class="flex min-w-0 items-center gap-2">
            <span class="truncate">{{ dialogTitle }}</span>
            <ZStatusBadge type="danger" size="sm"> {{ failedResults.length }} 项失败 </ZStatusBadge>
          </span>
        </template>
      </ZDialogHeader>
    </template>

    <div class="space-y-4">
      <div v-if="!isSingleFailure" class="flex items-center justify-between gap-3">
        <div>
          <h3 class="text-sm font-semibold text-primary">结果明细</h3>
          <p class="mt-1 text-xs text-secondary">
            当前显示 {{ displayedResults.length }} / {{ operatorResultList.length }} 项
          </p>
        </div>
        <el-checkbox v-model="containAll">包含成功项目</el-checkbox>
      </div>

      <div class="space-y-2">
        <article
          v-for="item in displayedResults"
          :key="`${item.path}/${item.name}`"
          class="zf-batch-operator-result-dialog__item"
          :class="{ 'is-success': item.success }"
        >
          <SiteFileIcon
            :file-name="item.name"
            :name="`file-type-${getFileIconName(item)}`"
            class="mt-0.5 h-9 w-9 shrink-0"
          />

          <div class="min-w-0 flex-1">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <div class="truncate text-sm font-medium text-primary" :title="item.name">
                  {{ item.name }}
                </div>
                <div
                  class="mt-1 truncate text-xs text-placeholder"
                  :title="formatPathForDisplay(item.path)"
                >
                  {{ formatPathForDisplay(item.path) }}
                </div>
              </div>
              <ZStatusBadge
                :type="item.success ? 'success' : 'danger'"
                size="sm"
                class="shrink-0 whitespace-nowrap"
              >
                <template #icon>
                  <i-heroicons-check-circle v-if="item.success" class="h-3.5 w-3.5" />
                  <i-heroicons-x-circle v-else class="h-3.5 w-3.5" />
                </template>
                {{ item.success ? `已${operationLabel}` : `${operationLabel}失败` }}
              </ZStatusBadge>
            </div>

            <div
              v-if="!item.success && item.message"
              class="zf-batch-operator-result-dialog__message"
            >
              {{ item.message }}
            </div>
          </div>
        </article>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end">
        <el-button type="primary" class="min-w-24" @click="visible = false">知道了</el-button>
      </div>
    </template>
  </ZDialog>
</template>

<style scoped>
.zf-batch-operator-result-dialog__item {
  @apply flex gap-3 rounded-zf-lg border bg-surface p-4 transition-colors duration-300;
  border-color: var(--el-color-danger-light-5);
}

.zf-batch-operator-result-dialog__item.is-success {
  @apply border-border-light;
}

.zf-batch-operator-result-dialog__message {
  @apply mt-3 rounded-zf-sm bg-danger-soft px-3 py-2 text-xs leading-5 text-danger;
}
</style>
