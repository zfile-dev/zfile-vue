<template>
  <div ref="rootRef" class="zf-header-action-bar">
    <HeaderActionButton v-for="item in primaryActions" :key="item.key" :action="item" />
    <el-popover
      v-if="showMore"
      v-model:visible="morePopoverVisible"
      placement="bottom-end"
      :width="232"
      trigger="click"
      :show-arrow="false"
      :offset="9"
      :popper-style="{
        padding: '6px',
        borderRadius: '10px',
        background: 'var(--el-bg-color)',
        borderColor: 'var(--el-border-color-light)',
        boxShadow: 'var(--el-box-shadow-light)',
      }"
      popper-class="zf-header-action-bar__more-popover"
    >
      <template #reference>
        <button
          ref="moreRef"
          type="button"
          class="zf-btn-action zf-header-action-bar__icon"
          aria-label="更多操作"
          :aria-expanded="morePopoverVisible"
          data-testid="header-action-more"
        >
          <i-lucide-ellipsis class="h-5 w-5" aria-hidden="true" />
        </button>
      </template>
      <div class="flex flex-col" @keydown.esc.stop.prevent="closeMore">
        <template v-if="overflowActions.length">
          <span class="px-2.5 py-1 text-xs text-secondary">操作栏</span>
          <button
            v-for="item in overflowActions"
            :key="item.key"
            type="button"
            class="zf-header-action-bar__more-row"
            :data-testid="
              item.key === HEADER_CUSTOMIZE_ACTION_KEY ? 'header-action-customize' : undefined
            "
            @click="onMoreItemClick(item)"
          >
            <component :is="item.icon" class="zf-header-action-bar__menu-icon" aria-hidden="true" />
            <span>{{ item.label }}</span>
            <el-badge v-if="item.badge" :value="item.badge" :max="99" class="ml-auto" />
          </button>
          <div v-if="moreActions.length" class="mx-2 my-1 border-t border-border-light" />
        </template>
        <button
          v-for="item in moreActions"
          :key="item.key"
          type="button"
          class="zf-header-action-bar__more-row"
          :data-testid="
            item.key === HEADER_CUSTOMIZE_ACTION_KEY ? 'header-action-customize' : undefined
          "
          @click="onMoreItemClick(item)"
        >
          <component :is="item.icon" class="zf-header-action-bar__menu-icon" aria-hidden="true" />
          <span>{{ item.label }}</span>
          <el-badge v-if="item.badge" :value="item.badge" :max="99" class="ml-auto" />
        </button>
      </div>
    </el-popover>
    <div ref="measureRef" class="zf-header-action-bar__measure" aria-hidden="true">
      <span
        v-for="item in visibleActions"
        :key="item.key"
        :data-header-action-measure="item.key"
        class="inline-flex shrink-0"
      >
        <HeaderActionButton :action="item" measuring />
      </span>
      <span ref="moreMeasureRef" class="zf-header-action-bar__icon">
        <i-lucide-ellipsis class="h-5 w-5" />
      </span>
    </div>
    <HeaderActionCustomizeDialog
      v-if="customizeVisible"
      v-model="customizeVisible"
      :catalog="catalog"
      :storage-name="storageName"
      :header-layout="headerLayout"
      :show-search="showSearch"
      :show-account="showAccount"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref, watch } from 'vue'
import { useResizeObserver } from '@vueuse/core'
import HeaderActionButton from '~/components/layout/header/HeaderActionButton.vue'
import useHeaderActionLayout from '~/composables/header/useHeaderActionLayout'
import type { HeaderAction, HeaderLayout } from '~/types/header-action'
import { HEADER_CUSTOMIZE_ACTION_KEY } from '~/utils/header-actions'
import CustomizeIcon from '~icons/lucide/sliders-horizontal'

const HeaderActionCustomizeDialog = defineAsyncComponent(
  () => import('~/components/layout/header/HeaderActionCustomizeDialog.vue')
)
const props = withDefaults(
  defineProps<{
    actions: HeaderAction[]
    headerLayout: HeaderLayout
    storageName?: string
    showSearch: boolean
    showAccount: boolean
    allowCustomize?: boolean
  }>(),
  {
    storageName: undefined,
    allowCustomize: true,
  }
)
const rootRef = ref<HTMLElement>()
const measureRef = ref<HTMLElement>()
const moreRef = ref<HTMLElement>()
const moreMeasureRef = ref<HTMLElement>()
const availableWidth = ref(0)
const widths = ref(new Map<string, number>())
const moreWidth = ref(0)
const gap = ref(0)
const morePopoverVisible = ref(false)
const customizeVisible = ref(false)
const openCustomize = () => {
  morePopoverVisible.value = false
  customizeVisible.value = true
}
const actions = computed<HeaderAction[]>(() =>
  props.allowCustomize
    ? [
        ...props.actions,
        {
          key: HEADER_CUSTOMIZE_ACTION_KEY,
          label: '自定义操作栏',
          icon: CustomizeIcon,
          group: 'global',
          order: 5,
          onClick: openCustomize,
        },
      ]
    : [...props.actions]
)
const { catalog, visibleActions, primaryActions, overflowActions, moreActions, showMore } =
  useHeaderActionLayout(actions, availableWidth, widths, moreWidth, gap)
const measure = () => {
  if (!rootRef.value || !measureRef.value || !moreMeasureRef.value) return
  availableWidth.value = rootRef.value.clientWidth
  moreWidth.value = moreMeasureRef.value.getBoundingClientRect().width
  const columnGap = getComputedStyle(rootRef.value).columnGap
  gap.value = columnGap === 'normal' ? 0 : Number.parseFloat(columnGap)
  const measured = new Map<string, number>()
  measureRef.value
    .querySelectorAll<HTMLElement>('[data-header-action-measure]')
    .forEach((element) => {
      const key = element.dataset.headerActionMeasure
      if (key) measured.set(key, element.getBoundingClientRect().width)
    })
  widths.value = measured
}
useResizeObserver(rootRef, measure)
useResizeObserver(measureRef, measure)
useResizeObserver(moreMeasureRef, measure)
watch(showMore, (value) => {
  if (!value) morePopoverVisible.value = false
})
// 点击行为变更不影响宽度。仅在影响测量的内容变化后读取布局。
watch(
  () =>
    JSON.stringify(
      visibleActions.value.map(({ key, label, presentation, badge }) => [
        key,
        label,
        presentation,
        badge,
      ])
    ),
  measure,
  { flush: 'post' }
)
onMounted(() => {
  measure()
  document.fonts?.ready.then(measure)
})
const closeMore = () => {
  morePopoverVisible.value = false
  moreRef.value?.focus()
}
const onMoreItemClick = (item: HeaderAction) => {
  morePopoverVisible.value = false
  item.onClick()
}
</script>

<style scoped>
.zf-header-action-bar {
  @apply relative flex min-w-0 items-center justify-end gap-2;
}
.zf-header-action-bar__icon {
  @apply flex h-10 w-10 shrink-0 items-center justify-center rounded-zf-md border-0 bg-transparent p-0 text-secondary transition-colors hover:bg-zf-hover hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zp md:h-8;
}
.zf-header-action-bar__more-row {
  @apply zf-menu-option;
}
.zf-header-action-bar__menu-icon {
  @apply shrink-0 text-secondary;
  width: 17px;
  height: 17px;
}
.zf-header-action-bar__measure {
  @apply pointer-events-none invisible fixed top-0 flex w-max items-center gap-2;
  left: -10000px;
}
</style>
