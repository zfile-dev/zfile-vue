<template>
  <span class="zf-share-permission-summary" aria-live="polite">
    <template v-if="browseOnly"><b>仅浏览</b>，只能查看文件列表</template>
    <template v-else>
      访问者可以 <b>{{ labels }}</b>
    </template>
  </span>
</template>

<script setup lang="ts">
import type { SharePermission } from '~/types/share'
import { SHARE_PERMISSION_OPTIONS, isBrowseOnlySharePermission } from '~/utils/share-permission'

const props = defineProps<{
  permission: SharePermission
}>()

const browseOnly = computed(() => isBrowseOnlySharePermission(props.permission))
const labels = computed(() =>
  SHARE_PERMISSION_OPTIONS.filter((option) => props.permission[option.key])
    .map((option) => option.label)
    .join('、')
)
</script>

<style scoped lang="scss">
.zf-share-permission-summary {
  @apply text-[13px] font-normal text-secondary;

  b {
    @apply font-semibold text-zp;
  }
}
</style>
