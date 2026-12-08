<template>
  <ElFocusTrap :trapped="visible" :focus-trap-el="dialogRef" loop @focus-after-trapped.prevent>
    <Transition name="zf-message-box-anim">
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
        <div class="zf-scrim fixed inset-0" aria-hidden="true" />

        <div
          class="zf-message-box__positioner fixed inset-0 z-10 overflow-y-auto"
          :class="`zf-${variant}-dialog__positioner`"
        >
          <div
            class="flex min-h-full items-end justify-center sm:items-center sm:p-4"
            @click.self="emit('action', 'clickModal')"
          >
            <div
              class="relative w-full max-w-md rounded-t-zf-xl bg-surface px-6 pt-6 shadow-xl ring-1 ring-border/60 sm:rounded-zf-xl sm:pt-8 sm:shadow-lg"
              :class="`zf-${variant}-dialog__panel`"
              :style="{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }"
            >
              <button
                v-show="showCloseButton"
                type="button"
                class="zf-icon-btn zf-icon-btn--md absolute right-3 top-3 text-placeholder"
                aria-label="关闭"
                @click="emit('action', 'close')"
              >
                <i-heroicons-x-mark class="h-5 w-5" aria-hidden="true" />
              </button>
              <div
                v-if="meta"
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
              <h3 class="mt-4 text-center text-lg font-semibold leading-7 text-primary">
                {{ title }}
              </h3>
              <p
                v-if="dangerouslyUseHTMLString"
                class="mt-1.5 text-center text-sm leading-6 text-secondary"
                v-html="sanitizedMessage"
              ></p>
              <p v-else class="mt-1.5 text-center text-sm leading-6 text-secondary">
                {{ message }}
              </p>
              <slot />
              <div class="mt-6 flex flex-col gap-2.5">
                <el-button
                  ref="confirmButtonRef"
                  :type="danger ? 'danger' : 'primary'"
                  class="zf-message-box__button"
                  @click="emit('action', 'confirm')"
                >
                  {{ confirmButtonText }}
                </el-button>
                <el-button
                  v-if="secondaryButtonText"
                  type="danger"
                  text
                  class="zf-message-box__button"
                  @click="emit('action', 'secondary')"
                >
                  {{ secondaryButtonText }}
                </el-button>
                <el-button
                  v-show="showCancelButton"
                  ref="cancelButtonRef"
                  text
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
