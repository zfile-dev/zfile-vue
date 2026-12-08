<template>
  <ZDialog
    v-model="visible"
    title="自定义操作栏"
    subtitle="拖动调整顺序，点击操作设置位置和显示形式。"
    width="min(90%, 820px)"
    top="3vh"
    append-to-body
    destroy-on-close
    :form-data="draft"
    dialog-class="zf-dialog-max-h-90"
  >
    <div class="zf-header-customize__canvas">
      <HeaderActionCustomizeZone
        v-for="zone in zones"
        :key="zone.value"
        :zone="zone.value"
        :header-layout="headerLayout"
        :label="zone.label"
        :description="zone.description"
        :empty-text="zone.emptyText"
        :items="itemsIn(zone.value)"
        :show-more="zone.value === 'primary' && draft.more.length > 0"
        :dragged-key="draggedKey"
        :drop-zone="dropZone"
        :drop-before-key="dropBeforeKey"
        @drag-start="startDrag"
        @drag-end="endDrag"
        @mark="markDrop"
        @drop="drop"
        @drop-marked="dropMarked"
        @move="moveTo"
        @reorder="moveBy"
        @presentation="setPresentation"
      >
        <template v-if="zone.value === 'primary'" #navigation>
          <div
            class="zf-header-customize__navigation"
            :class="{ 'zf-header-customize__navigation--single': headerLayout === 'single' }"
          >
            <div class="zf-header-customize__identity flex min-w-0 items-center gap-3">
              <HeaderLogo preview />
              <span v-if="storageName" class="zf-header-customize__storage" :title="storageName">
                <span class="min-w-0 truncate">{{ storageName }}</span>
                <i-lucide-chevron-down class="h-3 w-3 shrink-0" aria-hidden="true" />
              </span>
            </div>
            <span v-if="showSearch" class="zf-header-customize__search">
              <i-lucide-search class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span class="truncate">搜索文件</span>
            </span>
            <span class="zf-header-customize__account flex shrink-0 items-center gap-2.5">
              <i-lucide-sun v-if="colorMode === 'light'" class="h-4 w-4" aria-hidden="true" />
              <i-lucide-moon v-else-if="colorMode === 'dark'" class="h-4 w-4" aria-hidden="true" />
              <i-lucide-contrast v-else class="h-4 w-4" aria-hidden="true" />
              <i-lucide-circle-user-round v-if="showAccount" class="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
        </template>
      </HeaderActionCustomizeZone>
    </div>
    <span ref="dragPreview" class="zf-header-customize__drag-preview" aria-hidden="true" />
    <template #footer="{ close }">
      <div class="flex items-center justify-between gap-2">
        <el-button @click="restore"
          ><i-lucide-rotate-ccw class="mr-1.5 h-4 w-4" aria-hidden="true" />恢复默认</el-button
        >
        <div class="flex">
          <el-button class="sm:min-w-24" @click="close">取消</el-button>
          <el-button class="sm:min-w-24" type="primary" :disabled="!hasChanges" @click="save"
            >保存</el-button
          >
        </div>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import { toRef } from 'vue'
import type { ActionCatalogItem } from '~/types/action-bar'
import type { HeaderActionZone, HeaderLayout } from '~/types/header-action'
import HeaderLogo from '~/components/file/HeaderLogo.vue'
import HeaderActionCustomizeZone from '~/components/layout/header/HeaderActionCustomizeZone.vue'
import useHeaderActionCustomize from '~/composables/header/useHeaderActionCustomize'
import useHeaderActionEditor from '~/composables/header/useHeaderActionEditor'
import useDarks from '~/composables/useDarks'
import { defaultHeaderPartition } from '~/utils/header-actions'

const props = defineProps<{
  catalog: ActionCatalogItem[]
  headerLayout: HeaderLayout
  storageName?: string
  showSearch: boolean
  showAccount: boolean
}>()
const visible = defineModel<boolean>({ required: true })
const { colorMode } = useDarks()
const { saveHeaderActionConfig } = useHeaderActionCustomize()
const {
  draft,
  hasChanges,
  draggedKey,
  dropZone,
  dropBeforeKey,
  dragPreview,
  itemsIn,
  startDrag,
  endDrag,
  markDrop,
  moveTo,
  setPresentation,
  drop,
  dropMarked,
  moveBy,
} = useHeaderActionEditor(visible, toRef(props, 'catalog'))
const toast = useToast()
const zones: { value: HeaderActionZone; label: string; description: string; emptyText: string }[] =
  [
    { value: 'primary', label: '操作栏', description: '直接显示', emptyText: '拖入常用操作' },
    {
      value: 'more',
      label: '更多',
      description: '展开菜单后显示',
      emptyText: '将偶尔使用的操作拖到这里',
    },
    {
      value: 'hidden',
      label: '隐藏',
      description: '操作栏和更多菜单均不显示',
      emptyText: '将不需要的操作拖到这里',
    },
  ]
const restore = () => {
  draft.value = defaultHeaderPartition(props.catalog)
}
const save = () => {
  saveHeaderActionConfig(draft.value)
  visible.value = false
  toast.success('操作栏已更新')
}
</script>

<style scoped>
.zf-header-customize__canvas {
  @apply flex flex-col gap-5;
}
.zf-header-customize__navigation {
  @apply flex min-w-0 items-center justify-between gap-4 rounded-t-zf-md border-b border-border-light bg-zf-tile px-3 py-2 text-secondary;
  min-height: 46px;
}
.zf-header-customize__storage {
  @apply hidden min-w-0 max-w-32 items-center gap-1 border-l border-border-light pl-3 text-xs md:flex;
}
.zf-header-customize__search {
  @apply flex h-7 min-w-0 items-center gap-2 rounded-zf-sm border border-border-light bg-surface px-2 text-xs text-placeholder;
  width: 220px;
}
@media (min-width: 768px) {
  .zf-header-customize__navigation--single {
    display: contents;
  }
  .zf-header-customize__navigation--single .zf-header-customize__identity {
    grid-area: identity;
  }
  .zf-header-customize__navigation--single .zf-header-customize__account {
    grid-area: account;
  }
  .zf-header-customize__navigation--single .zf-header-customize__storage {
    @apply max-w-20;
  }
  .zf-header-customize__navigation--single .zf-header-customize__search {
    @apply w-auto border-0 bg-transparent p-0;
    grid-area: search;
  }
  .zf-header-customize__navigation--single .zf-header-customize__search span {
    display: none;
  }
}
@media (max-width: 767px) {
  .zf-header-customize__navigation {
    @apply gap-2 px-2;
  }
  .zf-header-customize__search {
    @apply w-auto flex-1;
  }
}

.zf-header-customize__drag-preview {
  position: fixed;
  top: -10000px;
  left: -10000px;
  @apply pointer-events-none whitespace-nowrap rounded-zf-sm border border-border bg-overlay px-3 py-1.5 text-sm text-primary shadow-lg;
}
</style>
