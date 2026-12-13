<template>
  <div class="flex min-h-0 flex-1 flex-col" :aria-busy="saveLoading" :inert="saveLoading">
    <div v-if="plain" class="space-y-6 max-sm:space-y-3">
      <slot></slot>
    </div>
    <div v-else class="space-y-6 max-sm:px-4 max-sm:py-5">
      <slot></slot>
    </div>

    <div
      v-if="$slots.footer || showSaveButton"
      ref="footerRef"
      class="pb-safe-4 mt-6 flex items-center justify-between gap-4 sm:pb-0"
      :class="{ 'max-sm:px-4': footerInset }"
      :inert="showSaveDock || undefined"
    >
      <slot name="footer">
        <AdminSaveBar
          v-if="showSaveButton"
          :variant="saveDirty === undefined ? 'plain' : 'card'"
          :dirty="saveDirty"
          :saving="saveLoading"
          :save-disabled="saveDisabled"
          :save-button-text="saveButtonText"
          :show-reset="showResetButton"
          :error-count="saveErrorCount"
          :locate-error="locateError"
          @reset="$emit('reset')"
          @save="$emit('save')"
        />
      </slot>
    </div>

    <Teleport v-if="isMounted" to="#admin-float-layer">
      <Transition name="zf-admin-save-mask">
        <div
          v-if="showSaveFeedback"
          class="pointer-events-auto absolute -inset-8 z-30 bg-page/40 backdrop-blur-sm sm:-inset-x-8 sm:-inset-y-12 lg:-inset-x-10 lg:-inset-y-14"
          aria-hidden="true"
        ></div>
      </Transition>

      <Transition name="zf-admin-save-feedback">
        <div
          v-if="showSaveFeedback"
          class="pointer-events-none absolute left-1/2 top-0 z-40 -translate-x-1/2"
          role="status"
          aria-live="polite"
        >
          <div
            class="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-regular shadow-lg"
          >
            <span class="zf-spinner h-3.5 w-3.5" aria-hidden="true"></span>
            正在保存…
          </div>
        </div>
      </Transition>

      <Transition name="zf-admin-float-btn">
        <div
          v-if="showFloatButton && !showSaveDock"
          class="pointer-events-auto absolute bottom-16 right-4 z-20 xl:bottom-0 xl:right-16"
        >
          <slot name="floatButton">
            <el-button
              v-if="showSaveButton"
              type="primary"
              :icon="CheckBadgeIcon"
              :loading="saveLoading"
              :disabled="saveDisabled"
              size="large"
              class="rounded-full px-5 shadow-lg"
              @click="$emit('save')"
            >
              保存
            </el-button>
          </slot>
        </div>
      </Transition>
    </Teleport>
    <Teleport v-if="isMounted" to="#admin-save-layer">
      <Transition name="zf-admin-save-dock">
        <div
          v-if="showSaveDock"
          class="pb-safe-3 flex justify-center border-t border-zf-edge bg-surface px-3 pt-1"
        >
          <AdminSaveBar
            class="max-w-2xl"
            docked
            :dirty="saveDirty"
            :saving="saveLoading"
            :save-disabled="saveDisabled"
            :save-button-text="saveButtonText"
            :show-reset="showResetButton"
            :error-count="saveErrorCount"
            :locate-error="locateError"
            @reset="$emit('reset')"
            @save="$emit('save')"
          />
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import {
  type PropType,
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  useSlots,
  watch,
} from 'vue'
import CheckBadgeIcon from '~icons/heroicons/check-badge'
import AdminSaveBar from '~/components/admin/shared/AdminSaveBar.vue'

type AdminSettingLayoutSlots = {
  default?: () => any
  footer?: () => any
  floatButton?: () => any
}

defineSlots<AdminSettingLayoutSlots>()

const props = defineProps({
  plain: {
    type: Boolean,
    default: false,
  },
  footerInset: {
    type: Boolean,
    default: true,
  },
  showSaveButton: {
    type: Boolean,
    default: false,
  },
  saveLoading: {
    type: Boolean,
    default: false,
  },
  saveDisabled: {
    type: Boolean,
    default: false,
  },
  saveDirty: {
    type: Boolean,
    default: undefined,
  },
  showResetButton: {
    type: Boolean,
    default: false,
  },
  saveErrorCount: {
    type: Number,
    default: 0,
  },
  locateError: {
    type: Function as PropType<() => void>,
    default: undefined,
  },
  saveButtonText: {
    type: String,
    default: '保存更改',
  },
})

defineEmits<{
  save: []
  reset: []
}>()

const slots = useSlots()
const footerRef = ref<HTMLElement | null>(null)
const isFooterVisible = ref(true)
const isMounted = ref(false)
const showSaveFeedback = ref(false)

const showSaveDock = computed(
  () => props.showSaveButton && props.saveDirty === true && !isFooterVisible.value
)

const showFloatButton = computed(
  () =>
    !isFooterVisible.value &&
    (!!slots.floatButton || (props.showSaveButton && props.saveDirty === undefined))
)

let observer: IntersectionObserver | null = null
let saveFeedbackTimer: ReturnType<typeof setTimeout> | null = null

const clearSaveFeedbackTimer = () => {
  if (saveFeedbackTimer) {
    clearTimeout(saveFeedbackTimer)
    saveFeedbackTimer = null
  }
}

const disconnectFooterObserver = () => {
  if (observer) {
    observer.disconnect()
    observer = null
  }
}

const observeFooter = async () => {
  await nextTick()
  disconnectFooterObserver()

  if (!footerRef.value) {
    isFooterVisible.value = true
    return
  }

  observer = new IntersectionObserver(
    (entries) => {
      isFooterVisible.value = entries[0].intersectionRatio >= 0.95
    },
    { threshold: 0.95 }
  )
  observer.observe(footerRef.value)
}

onMounted(() => {
  isMounted.value = true
  observeFooter()
})

watch(
  () => props.showSaveButton,
  () => {
    observeFooter()
  }
)

watch(
  () => props.saveLoading,
  (loading) => {
    clearSaveFeedbackTimer()
    if (!loading) {
      showSaveFeedback.value = false
      return
    }
    saveFeedbackTimer = setTimeout(() => {
      showSaveFeedback.value = true
      saveFeedbackTimer = null
    }, 180)
  },
  { immediate: true }
)

onUnmounted(() => {
  disconnectFooterObserver()
  clearSaveFeedbackTimer()
})
</script>

<style scoped>
.zf-admin-float-btn-enter-active,
.zf-admin-float-btn-leave-active {
  transition: all 0.25s ease;
}

.zf-admin-float-btn-enter-from,
.zf-admin-float-btn-leave-to {
  opacity: 0;
  transform: scale(0.8) translateY(10px);
}

.zf-admin-save-dock-enter-active,
.zf-admin-save-dock-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.zf-admin-save-dock-enter-from,
.zf-admin-save-dock-leave-to {
  opacity: 0;
  transform: translateY(16px);
}

@media (prefers-reduced-motion: reduce) {
  .zf-admin-save-dock-enter-active,
  .zf-admin-save-dock-leave-active {
    transition: opacity 0.2s ease;
  }

  .zf-admin-save-dock-enter-from,
  .zf-admin-save-dock-leave-to {
    transform: none;
  }
}

.zf-admin-save-feedback-enter-active,
.zf-admin-save-feedback-leave-active {
  transition: all 0.2s ease;
}

.zf-admin-save-feedback-enter-from,
.zf-admin-save-feedback-leave-to {
  opacity: 0;
  transform: translate(-50%, -8px);
}

.zf-admin-save-mask-enter-active,
.zf-admin-save-mask-leave-active {
  transition:
    opacity 0.2s ease,
    backdrop-filter 0.2s ease;
}

.zf-admin-save-mask-enter-from,
.zf-admin-save-mask-leave-to {
  opacity: 0;
  backdrop-filter: blur(0);
}
</style>
