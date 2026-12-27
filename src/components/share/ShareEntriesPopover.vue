<template>
  <DefineEntriesTrigger>
    <button
      ref="triggerRef"
      type="button"
      :aria-expanded="visible"
      :aria-haspopup="useSheet ? 'dialog' : undefined"
      class="zf-share-entries__trigger"
      :aria-label="`查看包含的 ${entries.length} 项`"
      @click="openSheet"
    >
      <Square2StackIcon class="h-3 w-3" aria-hidden="true" />
      {{ entries.length }} 项
    </button>
  </DefineEntriesTrigger>
  <DefineEntriesList>
    <ul class="zf-share-entries__list" :class="{ 'zf-share-entries__list--sheet': useSheet }">
      <li
        v-for="entry in sortedEntries"
        :key="`${entry.type}-${entry.name}`"
        class="zf-share-entries__item"
      >
        <SiteFileIcon
          :file-name="entry.name"
          :name="iconOf(entry)"
          class="h-4 w-4 shrink-0"
          aria-hidden="true"
        />
        <span class="truncate" :title="entry.name">{{ entry.name }}</span>
      </li>
    </ul>
  </DefineEntriesList>
  <el-popover
    v-if="!useSheet"
    v-model:visible="visible"
    :trigger="isMobile ? 'click' : 'hover'"
    placement="bottom-start"
    :popper-options="{ modifiers: [{ name: 'preventOverflow', options: { padding: 12 } }] }"
    :width="320"
    :show-after="isMobile ? 0 : 150"
    :persistent="false"
    popper-style="--el-popover-padding: 0px; max-width: calc(100vw - 24px)"
  >
    <template #reference><EntriesTrigger /></template>

    <div class="zf-share-entries__head">
      <div class="font-semibold text-primary">包含 {{ entries.length }} 项</div>
      <div class="truncate text-xs text-secondary" :title="location">{{ location }}</div>
    </div>
    <EntriesList />
  </el-popover>
  <template v-else>
    <EntriesTrigger />
    <ZDrawer
      v-model="visible"
      :title="`包含 ${entries.length} 项`"
      variant="sheet"
      close-on-click-modal
      append-to-body
      destroy-on-close
    >
      <p class="mb-3 break-words text-sm text-secondary">{{ location }}</p>
      <EntriesList />
    </ZDrawer>
  </template>
</template>

<script setup lang="ts">
import { createReusableTemplate } from '@vueuse/core'
import { useDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import { useModalLayerRegistration } from '~/composables/useModalLayer'
import ZDrawer from '~/components/common/dialog/ZDrawer.vue'
import { isMobile } from '~/utils/models/window'
import SiteFileIcon from '~/components/SiteFileIcon.vue'
import { formatPathForDisplay, getFileIconName } from '~/utils'
import type { ShareEntry } from '~/types/share'
import Square2StackIcon from '~icons/heroicons/square-2-stack'

const props = defineProps<{
  previewShortListOnMobile?: boolean
  entries: ShareEntry[]
  sharePath?: string | null
  storageName?: string | null
}>()

const MOBILE_PREVIEW_LIMIT = 6
const useSheet = computed(
  () =>
    isMobile.value &&
    (!props.previewShortListOnMobile || props.entries.length > MOBILE_PREVIEW_LIMIT)
)
const triggerRef = ref<HTMLButtonElement>()
const visible = ref(false)
const mobilePreviewOpen = computed(() => isMobile.value && !useSheet.value && visible.value)
const closePreview = () => {
  visible.value = false
  triggerRef.value?.focus({ preventScroll: true })
}
useDialogBackClose({ visible: () => mobilePreviewOpen.value, close: closePreview })
useModalLayerRegistration(mobilePreviewOpen, { source: 'share-entries', onEscape: closePreview })
const [DefineEntriesTrigger, EntriesTrigger] = createReusableTemplate()
const [DefineEntriesList, EntriesList] = createReusableTemplate()
const openSheet = () => {
  if (useSheet.value) visible.value = true
}

const sortedEntries = computed(() =>
  [...props.entries].sort((a, b) => (a.type === b.type ? 0 : a.type === 'FOLDER' ? -1 : 1))
)

const location = computed(() =>
  [props.storageName, formatPathForDisplay((props.sharePath || '').replace(/\/+$/, '') || '/')]
    .filter(Boolean)
    .join(' · ')
)

const iconOf = (entry: ShareEntry) => `file-type-${getFileIconName(entry)}`
</script>

<style scoped>
.zf-share-entries__trigger {
  @apply inline-flex cursor-pointer items-center gap-1 rounded-zf-sm border border-solid border-border-light bg-zf-tile px-1.5 text-xs leading-4 text-secondary transition-colors hover:border-zp/40 hover:bg-zp/10 hover:text-zp focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

.zf-share-entries__head {
  @apply flex flex-col gap-0.5 border-b border-border-extra-light px-3.5 pb-2.5 pt-3 text-sm;
}

.zf-share-entries__list {
  @apply m-0 max-h-72 list-none overflow-y-auto p-1.5;
}

.zf-share-entries__item {
  @apply flex h-8 min-w-0 items-center gap-2 rounded-zf-md px-2 text-sm text-primary hover:bg-zf-hover;
}
@media (max-width: 767px) {
  .zf-share-entries__list {
    max-height: min(18rem, 35dvh);
    @apply overscroll-contain;
  }

  .zf-share-entries__list--sheet {
    @apply max-h-none overflow-visible p-0;
  }

  .zf-share-entries__item {
    @apply h-auto min-h-11 py-2;
  }

  .zf-share-entries__item > span {
    @apply whitespace-normal break-words;
  }
}
</style>
