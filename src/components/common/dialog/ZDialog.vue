<template>
  <div class="zf-dialog">
    <el-dialog
      v-bind="attrs"
      :width="dialogWidth"
      :model-value="modelValue"
      :class="[dialogStateClass, dialogClass]"
      :draggable="draggable"
      :show-close="false"
      :destroy-on-close="destroyOnClose"
      :fullscreen="isDialogFullscreen"
      :before-close="handleNativeClose"
      :close-on-click-modal="closeOnClickModal"
      :close-on-press-escape="closeOnPressEscape"
    >
      <template v-if="hasHeader" #header="{ titleId, titleClass: elDialogTitleClass }">
        <div :id="titleId" class="zf-dialog__title" :class="[elDialogTitleClass, titleClass]">
          <template v-if="slots.header">
            <slot name="header"></slot>
          </template>
          <ZDialogHeader
            v-else-if="icon || subtitle"
            :title="title"
            :subtitle="subtitle"
            :icon="icon"
            :tone="iconTone"
          />
          <span v-else class="zf-dialog__title-text">{{ title }}</span>
        </div>
        <div class="zf-dialog__title-btns">
          <button
            v-if="showMinimizeBtn"
            type="button"
            class="zf-dialog__header-btn zf-icon-btn zf-icon-btn--md"
            aria-label="最小化"
            @mousedown.stop
            @click.stop="handleMinimize"
          >
            <el-icon size="18">
              <MinimizeIcon />
            </el-icon>
          </button>
          <button
            v-if="isFullScreenBtn"
            type="button"
            class="zf-dialog__header-btn zf-icon-btn zf-icon-btn--md"
            :aria-label="isDialogFullscreen ? '退出全屏' : '切换全屏'"
            @mousedown.stop
            @click.stop="handleFullscreen"
          >
            <el-icon size="18">
              <FullscreenExitIcon v-if="isDialogFullscreen" />
              <FullscreenIcon v-else />
            </el-icon>
          </button>
          <button
            v-if="!hiddenCloseBtn"
            type="button"
            class="zf-dialog__header-btn zf-icon-btn zf-icon-btn--md"
            aria-label="关闭弹窗"
            @mousedown.stop
            @click.stop="requestClose('close')"
          >
            <el-icon size="18">
              <XMarkIcon />
            </el-icon>
          </button>
        </div>
      </template>

      <div ref="contentRef" v-loading="loading" class="zf-dialog__content">
        <slot
          :fullscreen="isDialogFullscreen"
          :toggle-fullscreen="handleFullscreen"
          :can-toggle-fullscreen="isFullScreenBtn"
        ></slot>
      </div>

      <template v-if="hasFooter" #footer>
        <span v-if="!slots.footer && showFooter" class="zf-dialog__footer">
          <el-button @click="requestClose('cancel')">{{ cancelText }}</el-button>
          <el-button type="primary" @click="handleConfirm">{{ confirmText }}</el-button>
        </span>
        <slot v-else name="footer" :close="() => requestClose('cancel')"></slot>
      </template>
    </el-dialog>
  </div>
</template>
<script setup lang="ts">
import { computed, ref, toRef, useAttrs, useSlots } from 'vue'
import { ElDialog, ElIcon, ElButton } from 'element-plus'
import type { DialogCloseType, DialogSize, PropsType } from './types'
import ZDialogHeader from './ZDialogHeader.vue'
import { useDialogFullscreen } from './dialogFullscreenMemory'
import { useDialogBackClose } from './useDialogBackClose'
import { useDialogFormGuard } from './useDialogFormGuard'
import { useDialogScrollDivider } from './useDialogScrollDivider'
import { useModalLayerRegistration } from '~/composables/useModalLayer'
import { isMobile } from '~/utils/models/window'
import FullscreenExitIcon from '~icons/material-symbols/fullscreen-exit-rounded'
import FullscreenIcon from '~icons/material-symbols/fullscreen-rounded'
import MinimizeIcon from '~icons/heroicons/minus'
import XMarkIcon from '~icons/heroicons/x-mark'

const attrs = useAttrs()
const slots = useSlots()

const props = withDefaults(defineProps<PropsType>(), {
  title: '',
  modelValue: false,
  dialogClass: '',
  titleClass: '',
  showFullBtn: false,
  hiddenCloseBtn: false,
  showMinimizeBtn: false,
  loading: false,
  confirmText: '确定',
  cancelText: '取消',
  destroyOnClose: false,
  draggable: false,
  autoFullScreen: true,
  showFooter: true,
  showHeader: true,
  layout: 'default',
  closeOnBack: true,
  closeOnClickModal: false,
  closeOnPressEscape: true,
  formLoading: false,
  allowFileUpload: false,
  size: undefined,
  icon: undefined,
  subtitle: '',
  iconTone: 'primary',
})

const DIALOG_SIZE_WIDTH: Record<DialogSize, string> = {
  xs: '420px',
  sm: '520px',
  md: '640px',
  lg: '820px',
  xl: '960px',
  xxl: '1200px',
}

const dialogWidth = computed(
  () =>
    (attrs.width as string | number | undefined) ?? (props.size && DIALOG_SIZE_WIDTH[props.size])
)

const emits = defineEmits<{
  (_e: 'update:modelValue', _value: boolean): void
  (_e: 'confirm'): void
  (_e: 'close', _type: DialogCloseType): void
  (_e: 'minimize'): void
}>()

const contentRef = ref<HTMLElement>()
const { scrolled: isContentScrolled, moreBelow: hasContentBelow } = useDialogScrollDivider({
  visible: () => props.modelValue && props.layout === 'default',
  content: contentRef,
})

const fullscreenPreference = useDialogFullscreen()
const isDialogFullscreen = computed(() => {
  if (attrs.fullscreen !== undefined) return attrs.fullscreen as boolean
  if (isMobile.value) return props.autoFullScreen
  return props.showFullBtn && fullscreenPreference.value
})
const hasFooter = computed(() => props.showFooter || !!slots.footer)
const hasHeader = computed(() => props.showHeader || !!slots.header)
const dialogStateClass = computed(() => ({
  'zf-dialog__panel': true,
  [`zf-dialog--${props.layout}`]: true,
  'zf-dialog--scrolled': isContentScrolled.value,
  'zf-dialog--more-below': hasContentBelow.value,
  'zf-dialog--fullscreen': isDialogFullscreen.value,
  'zf-dialog--with-footer': hasFooter.value,
  'zf-dialog--without-footer': !hasFooter.value,
  'zf-dialog--with-header': hasHeader.value,
  'zf-dialog--without-header': !hasHeader.value,
  'zf-dialog--sized': !attrs.width && !!props.size,
}))
const isFullScreenBtn = computed(
  () => attrs.fullscreen === undefined && !isMobile.value && props.showFullBtn
)

const handleFullscreen = () => {
  if (isFullScreenBtn.value) fullscreenPreference.value = !isDialogFullscreen.value
}

const handleNativeClose = () => {
  requestClose('close')
}

const { guardClose: guardFormClose, resetFormSnapshot } = useDialogFormGuard({
  visible: () => props.modelValue,
  formData: () => props.formData,
  loading: () => props.formLoading,
})

const completeClose = (type: DialogCloseType) => {
  emits('close', type)
  emits('update:modelValue', false)
}

const requestClose = (type: DialogCloseType) => {
  let completed = false
  const done = () => {
    if (completed) return
    completed = true
    completeClose(type)
  }
  guardFormClose(() => {
    if (props.beforeClose) props.beforeClose(done, type)
    else done()
  })
}

const handleMinimize = () => {
  emits('minimize')
}

useDialogBackClose({
  visible: () => props.modelValue,
  enabled: () => props.closeOnBack && isMobile.value,
  close: () => requestClose('close'),
})

useModalLayerRegistration(() => props.modelValue, {
  source: props.title || 'z-dialog',
  blocksUpload: !props.allowFileUpload,
})

const handleConfirm = () => {
  emits('confirm')
}

defineExpose({
  isVisible: toRef(props, 'modelValue'),
  requestClose: () => requestClose('close'),
  resetFormSnapshot,
  scrollToTop: () => contentRef.value?.parentElement?.scrollTo({ top: 0, behavior: 'instant' }),
})
</script>

<style>
.el-dialog.zf-dialog__panel {
  --zf-dialog-padding-x: 28px;
  --zf-dialog-radius: var(--zf-radius-xl);
  padding: 0;
}

.el-dialog.zf-dialog__panel:not(.zf-dialog--fullscreen) {
  border-radius: var(--zf-dialog-radius);
  --el-dialog-box-shadow: var(--zf-shadow-modal);
}

@media (max-width: 820px) {
  .el-dialog.zf-dialog__panel {
    --zf-dialog-radius: var(--zf-radius-xl);
  }
}

@media (max-width: 640px) {
  .el-dialog.zf-dialog__panel {
    --zf-dialog-padding-x: 20px;
  }
}

@media screen and (max-width: 500px) {
  .el-dialog.zf-dialog__panel {
    min-width: 90%;
  }
}

.el-dialog.zf-dialog__panel > .el-dialog__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-right: 0;
  padding: 24px 0;
  border-bottom: 1px solid transparent;
  transition: border-color 0.2s ease;
}

.el-dialog.zf-dialog--scrolled > .el-dialog__header {
  border-bottom-color: var(--el-border-color-light);
}

.el-dialog.zf-dialog--default > .el-dialog__header {
  min-height: 80px;
  flex-shrink: 0;
  padding: 12px 0;
}

.zf-dialog__title {
  min-width: 0;
  flex: 1;
  min-height: 32px;
  display: flex;
  align-items: center;
  padding-left: var(--zf-dialog-padding-x, 28px);
  padding-right: 16px;
  line-height: 24px;
  font-size: 18px;
  color: var(--el-text-color-primary);
  text-align: left;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}

.zf-dialog__title-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}

.zf-dialog__title-btns {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: 4px;
  padding-right: var(--zf-dialog-padding-x, 28px);
}

.el-dialog.zf-dialog-centered-title {
  --zf-dialog-padding-x: 0px;
  --zf-dialog-action-inset: 18px;
  min-width: 0;
  max-width: calc(100% - 20px);
}

.zf-dialog-centered-title .zf-dialog__title {
  justify-content: center;
  padding-right: 0;
  text-align: center;
  white-space: normal;
}

.zf-dialog-centered-title .zf-dialog__title-btns {
  position: absolute;
  top: var(--zf-dialog-action-inset);
  right: var(--zf-dialog-action-inset);
  padding-right: 0;
}

@media (max-width: 767px) {
  .el-dialog.zf-dialog-centered-title {
    --zf-dialog-action-inset: 12px;
  }
}

.zf-dialog__title.zf-dialog__title--large {
  overflow: visible;
  white-space: normal;
}

.zf-dialog__title--large .zf-dialog__title-text {
  font-weight: inherit;
  white-space: inherit;
}

.zf-dialog__header-btn .el-icon {
  line-height: 1;
}

@media (pointer: coarse) {
  .zf-dialog__header-btn {
    position: relative;
  }

  .zf-dialog__header-btn::after {
    content: '';
    position: absolute;
    inset: -6px -2px;
  }
}

.zf-dialog__content {
  height: 100%;
  padding: 4px var(--zf-dialog-padding-x, 28px) 0;
}

.el-dialog.zf-dialog--default > .el-dialog__body {
  /* 让正文内的绝对定位元素随正文滚动，避免撑出第二层滚动范围。 */
  position: relative;
}

.el-dialog.zf-dialog--without-header > .el-dialog__body > .zf-dialog__content {
  padding-top: 28px;
}

.el-dialog.zf-dialog--without-footer > .el-dialog__body > .zf-dialog__content {
  padding-bottom: 28px;
}

.el-dialog.zf-dialog--flush,
.el-dialog.zf-dialog--canvas {
  overflow: hidden;
}

.el-dialog.zf-dialog--flush {
  --zf-dialog-padding-x: 20px;
}

.el-dialog.zf-dialog--flush > .el-dialog__body > .zf-dialog__content,
.el-dialog.zf-dialog--canvas > .el-dialog__body > .zf-dialog__content {
  padding: 0;
}

.el-dialog.zf-dialog--flush > .el-dialog__header,
.el-dialog.zf-dialog--canvas > .el-dialog__header {
  border-bottom-color: var(--el-border-color-light);
}

.el-dialog.zf-dialog--flush > .el-dialog__header {
  padding: 16px 0;
}

.el-dialog.zf-dialog--canvas > .el-dialog__header {
  padding: 8px 0;
}

.el-dialog.zf-dialog--canvas > .el-dialog__header > .zf-dialog__title {
  padding-left: 16px;
  font-size: 16px;
}

.el-dialog.zf-dialog--canvas > .el-dialog__header > .zf-dialog__title-btns {
  padding-right: 8px;
}

.el-dialog.zf-dialog__panel > .el-dialog__footer {
  padding: 22px var(--zf-dialog-padding-x, 28px) 28px;
  border-top: 1px solid transparent;
  transition: border-color 0.2s ease;
}

.el-dialog.zf-dialog--more-below > .el-dialog__footer {
  border-top-color: var(--el-border-color-light);
}

.el-dialog.zf-dialog__panel.zf-dialog--fullscreen > .el-dialog__footer {
  padding-bottom: calc(28px + env(safe-area-inset-bottom, 0px));
}

.el-dialog.zf-dialog--default.zf-dialog--fullscreen.zf-dialog--without-footer
  > .el-dialog__body
  > .zf-dialog__content {
  padding-bottom: calc(28px + env(safe-area-inset-bottom, 0px));
}

.el-dialog.zf-dialog--default.zf-dialog--fullscreen > .el-dialog__header {
  min-height: calc(80px + env(safe-area-inset-top, 0px));
  padding-top: calc(12px + env(safe-area-inset-top, 0px));
}

.el-dialog.zf-dialog--flush.zf-dialog--fullscreen > .el-dialog__header {
  padding-top: calc(16px + env(safe-area-inset-top, 0px));
}

.el-dialog.zf-dialog--canvas.zf-dialog--fullscreen > .el-dialog__header {
  padding-top: calc(8px + env(safe-area-inset-top, 0px));
}

.el-dialog.zf-dialog--fullscreen.zf-dialog--without-header {
  padding-top: env(safe-area-inset-top, 0px);
}

.el-dialog:where(.zf-dialog--default, .zf-dialog--flush) {
  --el-dialog-margin-top: 5vh;
  margin-bottom: 0;
}

.el-dialog:is(.zf-dialog--default, .zf-dialog-max-h-80, .zf-dialog-max-h-90):not(
    .zf-dialog--fullscreen,
    .zf-dialog-fill,
    .zf-dialog-content-h80
  ) {
  display: flex;
  flex-direction: column;
  max-height: min(90vh, calc(100vh - 2 * var(--el-dialog-margin-top)));
  max-height: min(90dvh, calc(100dvh - 2 * var(--el-dialog-margin-top)));
}

.el-dialog:is(.zf-dialog--default, .zf-dialog-max-h-80, .zf-dialog-max-h-90):not(
    .zf-dialog--fullscreen,
    .zf-dialog-fill,
    .zf-dialog-content-h80
  )
  > .el-dialog__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.el-dialog.zf-dialog-max-h-80:not(.zf-dialog--fullscreen) {
  max-height: min(80vh, calc(100vh - 2 * var(--el-dialog-margin-top)));
  max-height: min(80dvh, calc(100dvh - 2 * var(--el-dialog-margin-top)));
}

.el-dialog.zf-dialog-body-scroll > .el-dialog__body {
  overflow-x: hidden;
  overflow-y: auto;
}

.zf-dialog--mobile-90 {
  @apply max-w-[90%];
}

.el-dialog.zf-dialog--sized:not(.zf-dialog--fullscreen) {
  max-width: calc(100vw - 32px);
}

.el-dialog.zf-dialog-content-h80:not(.zf-dialog--fullscreen) {
  height: 80vh;
  height: 80dvh;
  display: flex;
  flex-direction: column;
}

.el-dialog.zf-dialog-content-h80 > .el-dialog__body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.el-dialog.zf-dialog-content-h80 > .el-dialog__body > .zf-dialog__content {
  flex: 1;
  min-height: 0;
  height: auto;
}

.el-dialog.zf-dialog-fill {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.el-dialog.zf-dialog-fill:not(.zf-dialog--fullscreen) {
  height: min(820px, 90dvh);
  margin-bottom: 0;
}

.el-dialog.zf-dialog-fill > .el-dialog__header,
.el-dialog.zf-dialog-fill > .el-dialog__footer {
  flex-shrink: 0;
}

.el-dialog.zf-dialog-fill > .el-dialog__body,
.el-dialog.zf-dialog-fill > .el-dialog__body > .zf-dialog__content {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.el-dialog.zf-dialog-content-flex-col > .el-dialog__body > .zf-dialog__content {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.el-dialog.zf-dialog-max-w-95 {
  max-width: 95%;
}

.el-dialog.zf-dialog--fullscreen {
  max-width: 100% !important;
  width: 100% !important;
  height: 100%;
  height: 100dvh;
  margin: 0 !important;
  border-radius: 0 !important;
  display: flex;
  flex-direction: column;
}

.el-dialog.zf-dialog--fullscreen > .el-dialog__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.el-dialog.zf-dialog--fullscreen > .el-dialog__body > .zf-dialog__content {
  flex: 1;
  min-height: 0;
}

.el-dialog.zf-dialog--default.zf-dialog--fullscreen:not(.zf-dialog-content-flex-col):not(
    .zf-dialog-content-h80
  ):not(.zf-dialog-fill)
  > .el-dialog__body
  > .zf-dialog__content {
  flex: 1 0 auto;
  height: auto;
  min-height: auto;
}

.el-dialog.zf-dialog--without-header > .el-dialog__header {
  display: none;
}
</style>
