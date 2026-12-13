<template>
  <ElDrawer
    ref="drawerRef"
    v-bind="$attrs"
    v-model="visible"
    :title="title"
    :class="drawerClass"
    :direction="drawerDirection"
    :size="drawerSize"
    :with-header="showHeader"
    :show-close="false"
    header-class="zf-drawer__header"
    :body-class="bodyClass"
    footer-class="zf-drawer__footer"
    :close-on-click-modal="closeOnClickModal"
    :close-on-press-escape="closeOnPressEscape"
    :before-close="handleBeforeClose"
  >
    <template #header="{ titleId }">
      <button
        v-if="showBack"
        type="button"
        class="zf-icon-btn zf-icon-btn--md -ml-1.5"
        aria-label="返回上一级"
        @click="emit('back')"
      >
        <ChevronLeftIcon class="h-5 w-5" aria-hidden="true" />
      </button>
      <div class="zf-drawer__title">
        <slot name="header">
          <span :id="titleId" role="heading" aria-level="2" class="zf-drawer__title-text">
            {{ title }}
          </span>
          <span v-if="subtitle" class="zf-drawer__subtitle">{{ subtitle }}</span>
        </slot>
      </div>
      <button
        type="button"
        class="zf-icon-btn zf-icon-btn--md"
        :aria-label="title ? `关闭${title}` : '关闭'"
        :data-testid="closeTestId"
        @click="requestClose"
      >
        <XMarkIcon class="h-5 w-5" aria-hidden="true" />
      </button>
    </template>

    <div ref="contentRef" class="zf-drawer__content">
      <slot :close="requestClose" />
    </div>

    <template v-if="slots.footer" #footer>
      <slot name="footer" :close="requestClose" />
    </template>
  </ElDrawer>
</template>

<script setup lang="ts">
import { computed, ref, useAttrs, useSlots } from 'vue'
import { ElDrawer, type DrawerInstance, type DrawerProps } from 'element-plus'
import type { DrawerLayout, DrawerSize, DrawerVariant } from './types'
import { useDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import { useDialogFormGuard } from '~/components/common/dialog/useDialogFormGuard'
import { useDialogScrollDivider } from '~/components/common/dialog/useDialogScrollDivider'
import { useModalLayerRegistration } from '~/composables/useModalLayer'
import { isMobile, touchNavigation } from '~/utils/models/window'
import ChevronLeftIcon from '~icons/heroicons/chevron-left'
import XMarkIcon from '~icons/heroicons/x-mark'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    title?: string
    subtitle?: string
    size?: DrawerSize | string | number
    variant?: DrawerVariant
    layout?: DrawerLayout
    showHeader?: boolean
    showBack?: boolean
    closeTestId?: string
    closeOnBack?: boolean
    closeOnClickModal?: boolean
    closeOnPressEscape?: boolean
    formData?: unknown
    formLoading?: boolean
    beforeClose?: (_done: (_cancel?: boolean) => void) => void
  }>(),
  {
    title: '',
    subtitle: '',
    size: undefined,
    variant: 'panel',
    layout: 'default',
    showHeader: true,
    showBack: false,
    closeTestId: undefined,
    closeOnBack: true,
    closeOnClickModal: false,
    closeOnPressEscape: true,
    formLoading: false,
    formData: undefined,
    beforeClose: undefined,
  }
)

const emit = defineEmits<{ back: [] }>()

const DRAWER_SIZE_WIDTH: Record<DrawerSize, string> = {
  sm: '400px',
  md: '560px',
  lg: '760px',
}

const attrs = useAttrs()
const slots = useSlots()
const visible = defineModel<boolean>({ default: false })
const drawerRef = ref<DrawerInstance>()
const contentRef = ref<HTMLElement>()

const isSheet = computed(() => props.variant === 'sheet')
const drawerDirection = computed<DrawerProps['direction']>(() =>
  isSheet.value ? 'btt' : ((attrs.direction as DrawerProps['direction'] | undefined) ?? 'rtl')
)
const drawerSize = computed(() => {
  const { size } = props
  if (typeof size === 'string' && size in DRAWER_SIZE_WIDTH) {
    return `min(${DRAWER_SIZE_WIDTH[size as DrawerSize]}, 92vw)`
  }
  if (size !== undefined) return size
  return isSheet.value ? 'auto' : `min(${DRAWER_SIZE_WIDTH.md}, 92vw)`
})

const { scrolled, moreBelow } = useDialogScrollDivider({
  visible: () => visible.value,
  content: contentRef,
})

const drawerClass = computed(() => [
  'zf-drawer',
  `zf-drawer--${props.variant}`,
  `zf-drawer--${props.layout}`,
  {
    'zf-drawer--scrolled': scrolled.value,
    'zf-drawer--more-below': moreBelow.value,
    'zf-drawer--without-header': !props.showHeader,
    'zf-drawer--without-footer': !slots.footer,
  },
])
const bodyClass = computed(() =>
  ['zf-drawer__body', attrs.bodyClass as string | undefined].filter(Boolean).join(' ')
)

const { guardClose: guardFormClose, resetFormSnapshot } = useDialogFormGuard({
  visible: () => visible.value,
  formData: () => props.formData,
  loading: () => props.formLoading,
})
const handleBeforeClose = (done: (_cancel?: boolean) => void) => {
  guardFormClose(() => {
    if (props.beforeClose) props.beforeClose(done)
    else done()
  })
}
const requestClose = () => drawerRef.value?.handleClose()

useDialogBackClose({
  visible: () => visible.value,
  enabled: () => props.closeOnBack && (isMobile.value || (isSheet.value && touchNavigation.value)),
  close: requestClose,
})

useModalLayerRegistration(visible, { source: 'z-drawer' })
defineExpose({ requestClose, resetFormSnapshot })
</script>

<style>
.el-drawer.zf-drawer {
  --zf-drawer-padding-x: 20px;
}

.el-drawer.zf-drawer > .zf-drawer__header {
  gap: 12px;
  margin-bottom: 0;
  padding: 14px 12px 14px var(--zf-drawer-padding-x);
  border-bottom: 1px solid transparent;
  transition: border-color 0.2s ease;
}

.el-drawer.zf-drawer > .zf-drawer__header > * {
  flex: none;
}

.el-drawer.zf-drawer > .zf-drawer__header > .zf-drawer__title {
  flex: 1 1 auto;
}

.el-drawer.zf-drawer--scrolled > .zf-drawer__header {
  border-bottom-color: var(--el-border-color-light);
}

.zf-drawer__title {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 2px;
  color: var(--el-text-color-primary);
}

.zf-drawer__title-text {
  overflow: hidden;
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.zf-drawer__subtitle {
  font-size: 12px;
  line-height: 18px;
  color: var(--el-text-color-secondary);
}

.el-drawer.zf-drawer > .zf-drawer__body {
  min-height: 0;
  padding: 0;
}

.zf-drawer__content {
  box-sizing: border-box;
  min-height: 100%;
  padding: 4px var(--zf-drawer-padding-x) 20px;
}

.el-drawer.zf-drawer--without-header .zf-drawer__content {
  padding-top: 20px;
}

.el-drawer.zf-drawer--default.zf-drawer--without-footer .zf-drawer__content {
  padding-bottom: max(20px, env(safe-area-inset-bottom));
}

.el-drawer.zf-drawer--flush .zf-drawer__content {
  height: 100%;
  padding: 0;
}

.el-drawer.zf-drawer > .zf-drawer__footer {
  padding: 12px var(--zf-drawer-padding-x) max(12px, env(safe-area-inset-bottom));
  border-top: 1px solid transparent;
  transition: border-color 0.2s ease;
}

.el-drawer.zf-drawer--more-below > .zf-drawer__footer {
  border-top-color: var(--el-border-color-light);
}

.el-drawer.zf-drawer--sheet {
  --zf-drawer-padding-x: 16px;
  max-height: 85dvh;
  overflow: hidden;
  border-radius: var(--zf-radius-xl) var(--zf-radius-xl) 0 0;
}

.el-drawer.zf-drawer--sheet > .zf-drawer__header {
  padding: 12px 8px 8px var(--zf-drawer-padding-x);
}

.el-drawer.zf-drawer--sheet > .zf-drawer__header,
.el-drawer.zf-drawer--sheet > .zf-drawer__footer {
  flex-shrink: 0;
}

.el-drawer.zf-drawer--sheet.zf-drawer--without-header .zf-drawer__content {
  padding-top: 12px;
}

.el-drawer.zf-drawer--sheet.zf-drawer--flush .zf-drawer__content {
  padding: 0;
}
</style>
