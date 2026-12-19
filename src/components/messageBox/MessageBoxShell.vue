<template>
  <ElFocusTrap :trapped="visible" :focus-trap-el="dialogRef" loop @focus-after-trapped.prevent>
    <Transition :name="compact ? 'zf-message-box-fade' : 'zf-message-box-anim'">
      <div
        v-if="visible"
        ref="dialogRef"
        tabindex="-1"
        class="zf-message-box"
        :class="`zf-${variant}-dialog`"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
      >
        <div
          class="fixed inset-0"
          :class="compact ? 'bg-black/35 backdrop-blur-[1px] dark:bg-black/60' : 'zf-scrim'"
          aria-hidden="true"
        />

        <div
          class="zf-message-box__positioner fixed inset-0 z-10 overflow-y-auto"
          :class="`zf-${variant}-dialog__positioner`"
        >
          <div
            class="flex min-h-full justify-center"
            :class="compact ? 'items-center p-3' : 'items-end sm:items-center sm:p-4'"
            @click.self="emit('action', 'clickModal')"
          >
            <div
              class="relative w-full bg-surface"
              :class="[
                `zf-${variant}-dialog__panel`,
                compact
                  ? 'zf-message-box__compact max-w-[26.5rem] rounded-zf-xl p-4 text-left shadow-zf-modal sm:p-6'
                  : 'max-w-md rounded-t-zf-xl px-6 pt-6 shadow-xl ring-1 ring-border/60 sm:rounded-zf-xl sm:pt-8 sm:shadow-lg',
              ]"
              :style="
                compact ? undefined : { paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }
              "
            >
              <button
                v-show="showCloseButton"
                :disabled="pending"
                type="button"
                class="zf-icon-btn zf-icon-btn--md absolute"
                :class="
                  compact ? 'right-2 top-2 sm:right-3 sm:top-3' : 'right-3 top-3 text-placeholder'
                "
                aria-label="关闭"
                @click="emit('action', 'close')"
              >
                <i-heroicons-x-mark class="h-5 w-5" aria-hidden="true" />
              </button>
              <div
                v-if="!compact && meta"
                class="mx-auto flex h-14 w-14 items-center justify-center rounded-full"
                :class="meta.softBgClass"
              >
                <component
                  :is="meta.icon"
                  class="h-7 w-7"
                  :class="meta.colorClass"
                  aria-hidden="true"
                />
              </div>
              <h3
                class="font-semibold text-primary"
                :class="[
                  compact
                    ? 'zf-message-box__heading flex gap-2'
                    : 'mt-4 text-center text-lg leading-7',
                  compact && showCloseButton && 'pr-8',
                ]"
              >
                <span v-if="compact && meta" class="zf-message-box__icon" aria-hidden="true">
                  <component
                    :is="meta.compactIcon"
                    class="h-5 w-5"
                    :class="danger ? 'text-danger' : type === 'info' ? 'text-zp' : meta.colorClass"
                  />
                </span>
                <span class="min-w-0">{{ title }}</span>
              </h3>
              <p
                v-if="dangerouslyUseHTMLString"
                :class="messageClass"
                v-html="sanitizedMessage"
              ></p>
              <p v-else :class="messageClass">
                {{ message }}
              </p>
              <slot />
              <div
                class="zf-btn-row mt-6 flex"
                :class="compact ? 'flex-wrap justify-end gap-2 sm:gap-2.5' : 'flex-col gap-2.5'"
              >
                <el-button
                  ref="confirmButtonRef"
                  :loading="pending"
                  :type="danger ? 'danger' : 'primary'"
                  :class="{ 'order-1': compact }"
                  class="zf-message-box__button"
                  @click="emit('action', 'confirm')"
                >
                  {{ confirmButtonText }}
                </el-button>
                <el-button
                  v-if="secondaryButtonText"
                  :type="compact ? 'default' : 'danger'"
                  :class="{ 'zf-message-box__secondary': compact }"
                  text
                  class="zf-message-box__button"
                  @click="emit('action', 'secondary')"
                >
                  {{ secondaryButtonText }}
                </el-button>
                <el-button
                  v-show="showCancelButton"
                  ref="cancelButtonRef"
                  :disabled="pending"
                  :text="!compact"
                  class="zf-message-box__button"
                  @click="emit('action', 'cancel')"
                >
                  {{ cancelButtonText }}
                </el-button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </ElFocusTrap>
</template>

<script setup lang="ts">
import DOMPurify from 'dompurify'
import type { ButtonInstance } from 'element-plus'
import { ElFocusTrap } from 'element-plus/es/components/focus-trap/index'
import type { MessageType } from './confirm/types'
import { router } from '~/modules/router'
import { MESSAGE_BOX_STATUS_META } from './statusMeta'

export type MessageBoxShellAction =
  | 'clickModal'
  | 'pressEscape'
  | 'cancel'
  | 'close'
  | 'confirm'
  | 'secondary'

const props = withDefaults(
  defineProps<{
    visible: boolean
    variant: 'confirm' | 'prompt'
    type?: MessageType
    danger?: boolean
    title: string
    message: string
    dangerouslyUseHTMLString?: boolean
    confirmButtonText: string
    cancelButtonText: string
    secondaryButtonText?: string
    showCancelButton?: boolean
    pending?: boolean
    showCloseButton?: boolean
  }>(),
  {
    type: 'info',
    danger: false,
    dangerouslyUseHTMLString: false,
    secondaryButtonText: '',
    showCancelButton: true,
    showCloseButton: true,
  }
)

const emit = defineEmits<{ action: [type: MessageBoxShellAction] }>()

// 命令式弹窗独立挂载，离开确认按打开时的布局显示。
const compact = router.currentRoute.value.meta.layout === 'admin'
const messageClass = [
  'mt-1.5 text-sm text-secondary',
  compact ? 'leading-[1.375rem]' : 'text-center leading-6',
]
const sanitizedMessage = computed(() => DOMPurify.sanitize(props.message))
const meta = computed(() => (props.type ? MESSAGE_BOX_STATUS_META[props.type] : null))

const dialogRef = ref<HTMLElement>()
const confirmButtonRef = ref<ButtonInstance>()
const cancelButtonRef = ref<ButtonInstance>()
const confirmBtnRef = computed(() => confirmButtonRef.value?.ref)
const cancelBtnRef = computed(() => cancelButtonRef.value?.ref)

defineExpose({ confirmBtnRef, cancelBtnRef })
</script>

<style scoped>
.zf-message-box__button {
  width: 100%;
  height: 44px;
  margin-left: 0;
}

.zf-message-box__compact {
  overflow-wrap: anywhere;
}

.zf-message-box__heading {
  --zf-heading-line: 1.625rem;
  font-size: 1.0625rem;
  line-height: var(--zf-heading-line);
}

.zf-message-box__icon {
  display: flex;
  flex: none;
  align-items: center;
  height: var(--zf-heading-line);
}

.zf-message-box__compact .zf-message-box__button {
  width: auto;
  max-width: 100%;
  height: auto;
  min-height: 36px;
  padding: 6px 14px;
  white-space: normal;
  line-height: 1.4;
}

.zf-message-box__compact .zf-message-box__secondary {
  margin-right: auto;
  padding-inline: 4px;
  color: var(--el-text-color-regular);
}

.zf-message-box__compact .zf-message-box__secondary:enabled:hover {
  color: rgb(var(--zf-text-danger-rgb));
  background: var(--el-color-danger-light-9);
}

@media (max-width: 440px) {
  .zf-message-box__compact .zf-message-box__button {
    padding-inline: 9px;
    font-size: 13px;
  }
}

@media (max-width: 365px) {
  .zf-message-box__compact .zf-message-box__secondary {
    order: 2;
    margin-right: 0;
    width: 100%;
  }
}

@media (pointer: coarse) {
  .zf-message-box__compact .zf-message-box__button {
    min-height: 44px;
  }

  .zf-message-box__compact .zf-icon-btn {
    width: 44px;
    height: 44px;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .zf-message-box-fade-enter-active,
  .zf-message-box-fade-leave-active {
    transition: opacity 0.15s ease;
  }

  .zf-message-box-fade-enter-from,
  .zf-message-box-fade-leave-to {
    opacity: 0;
  }
}

.zf-message-box {
  position: relative;
  z-index: 3000;
}

.zf-message-box-anim-enter-active,
.zf-message-box-anim-leave-active {
  transition: opacity 0.2s ease;
}

.zf-message-box-anim-enter-active {
  transition-duration: 0.3s;
}

.zf-message-box-anim-enter-from,
.zf-message-box-anim-leave-to {
  opacity: 0;
}

.zf-message-box-anim-enter-active .zf-message-box__positioner {
  transition: transform 0.38s cubic-bezier(0.32, 0.72, 0, 1);
}

.zf-message-box-anim-leave-active .zf-message-box__positioner {
  transition: transform 0.22s cubic-bezier(0.4, 0, 1, 1);
}

.zf-message-box-anim-enter-from .zf-message-box__positioner,
.zf-message-box-anim-leave-to .zf-message-box__positioner {
  transform: translateY(100%);
}

@media (min-width: 640px) {
  .zf-message-box-anim-enter-active .zf-message-box__positioner {
    transition:
      transform 0.34s cubic-bezier(0.34, 1.3, 0.64, 1),
      opacity 0.26s ease-out;
  }

  .zf-message-box-anim-leave-active .zf-message-box__positioner {
    transition:
      transform 0.16s ease-in,
      opacity 0.16s ease-in;
  }

  .zf-message-box-anim-enter-from .zf-message-box__positioner {
    transform: translateY(14px) scale(0.92);
    opacity: 0;
  }

  .zf-message-box-anim-leave-to .zf-message-box__positioner {
    transform: scale(0.95);
    opacity: 0;
  }
}
</style>
