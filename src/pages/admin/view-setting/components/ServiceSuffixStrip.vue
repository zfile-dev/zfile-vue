<template>
  <div class="zf-service-suffix-strip" :data-testid="`admin-${service}-suffixes`">
    <span class="shrink-0 text-xs text-secondary">接管 {{ suffixes.length }} 种格式</span>
    <ul
      v-if="suffixes.length"
      class="order-last flex w-full min-w-0 flex-wrap items-center gap-1 sm:order-none sm:w-auto sm:flex-1"
    >
      <li v-for="suffix in shown" :key="suffix" class="zf-service-suffix-strip__tag">
        {{ suffix }}
      </li>
      <li v-if="hiddenCount > 0" class="text-xs text-secondary">+{{ hiddenCount }}</li>
    </ul>
    <span v-else class="min-w-0 flex-1 text-xs text-warning">未分配任何格式</span>
    <el-button link type="primary" class="ml-auto shrink-0" @click="goToPreviewTab">
      在预览器中调整
      <i-heroicons-arrow-right class="ml-1 h-3.5 w-3.5" aria-hidden="true" />
    </el-button>
  </div>
</template>

<script setup lang="ts">
import useViewSettingPreviewTab from '~/composables/admin/useViewSettingPreviewTab'
import { splitSuffixList } from '~/utils'

const SHOWN_LIMIT = 10

const props = defineProps<{
  service: 'onlyoffice' | 'kkfileview'
  value?: string | null
}>()

const { goToPreviewTab } = useViewSettingPreviewTab()

const suffixes = computed(() => splitSuffixList(props.value))
const shown = computed(() => suffixes.value.slice(0, SHOWN_LIMIT))
const hiddenCount = computed(() => suffixes.value.length - shown.value.length)
</script>

<style scoped>
.zf-service-suffix-strip {
  @apply flex flex-wrap items-center gap-x-3 gap-y-2 bg-zf-tile px-5 py-3 max-sm:px-4;
}

.zf-service-suffix-strip__tag {
  @apply rounded-zf-sm border border-border-light bg-surface px-1.5 font-mono text-xs leading-5 text-regular;
}
</style>
