<template>
  <div class="zf-setting-drawer__container">
    <ZDrawer
      v-model="visible"
      title="偏好设置"
      :subtitle="isMobile ? '手机端偏好' : '电脑端偏好'"
      close-test-id="preference-close"
      size="sm"
      layout="flush"
      close-on-click-modal
      destroy-on-close
      class="zf-setting-drawer"
    >
      <div class="flex h-full flex-col font-sans">
        <div
          class="mx-5 flex shrink-0 gap-6 border-b border-border"
          role="tablist"
          aria-label="偏好设置类别"
          @keydown="onTabKeydown"
        >
          <button
            v-for="tab in tabs"
            :id="`${id}-tab-${tab.key}`"
            :key="tab.key"
            ref="tabButtons"
            type="button"
            role="tab"
            :aria-selected="activeTab === tab.key"
            :aria-controls="`${id}-panel-${tab.key}`"
            :tabindex="activeTab === tab.key ? 0 : -1"
            class="-mb-px min-h-11 border-b-2 px-1 pb-3 pt-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zp motion-reduce:transition-none"
            :class="
              activeTab === tab.key
                ? 'border-zp text-zp'
                : 'border-transparent text-secondary hover:text-primary'
            "
            :data-testid="`preference-tab-${tab.key}`"
            @click="activeTab = tab.key"
          >
            {{ tab.name }}
          </button>
        </div>
        <div
          ref="contentRef"
          data-dialog-scroll
          class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-6"
        >
          <div
            v-show="activeTab === 'general'"
            :id="`${id}-panel-general`"
            role="tabpanel"
            :aria-labelledby="`${id}-tab-general`"
          >
            <GeneralTab />
          </div>
          <div
            v-show="activeTab === 'interaction'"
            :id="`${id}-panel-interaction`"
            role="tabpanel"
            :aria-labelledby="`${id}-tab-interaction`"
          >
            <InteractionTab />
          </div>
          <div
            v-show="activeTab === 'gallery'"
            :id="`${id}-panel-gallery`"
            role="tabpanel"
            :aria-labelledby="`${id}-tab-gallery`"
          >
            <FileGallerySettings presentation="preference" />
          </div>
        </div>
      </div>
      <template #footer>
        <p class="flex items-center gap-2 text-xs text-secondary">
          <i-heroicons-adjustments-horizontal class="h-4 w-4" aria-hidden="true" />
          <span>调整即生效</span>
        </p>
      </template>
    </ZDrawer>
  </div>
</template>

<script setup lang="ts">
import { nextTick, ref, useId, watch } from 'vue'
import ZDrawer from '~/components/common/dialog/ZDrawer.vue'
import GeneralTab from '~/components/file/setting/GeneralTab.vue'
import InteractionTab from '~/components/file/setting/InteractionTab.vue'
import FileGallerySettings from '~/components/file/preview/FileGallerySettings.vue'
import { isMobile } from '~/utils'
import useSetting from '~/composables/header/useSetting'
import useFileDataStore from '~/stores/file-data'

type PreferenceTab = 'general' | 'interaction' | 'gallery'
const id = useId()
const { visible } = useSetting()
const fileDataStore = useFileDataStore()
const activeTab = ref<PreferenceTab>('general')
const contentRef = ref<HTMLElement>()
const tabButtons = ref<HTMLButtonElement[]>([])
const tabs: { key: PreferenceTab; name: string }[] = [
  { key: 'general', name: '常规' },
  { key: 'interaction', name: '交互' },
  { key: 'gallery', name: '画廊' },
]
watch(visible, (isOpen) => {
  if (isOpen) activeTab.value = fileDataStore.imgMode ? 'gallery' : 'general'
})
watch(
  activeTab,
  () => {
    if (contentRef.value) contentRef.value.scrollTop = 0
  },
  { flush: 'post' }
)
const onTabKeydown = (event: KeyboardEvent) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const currentIndex = tabs.findIndex((tab) => tab.key === activeTab.value)
  const nextIndex =
    event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? tabs.length - 1
        : (currentIndex + (event.key === 'ArrowLeft' ? tabs.length - 1 : 1)) % tabs.length
  activeTab.value = tabs[nextIndex].key
  nextTick(() => tabButtons.value[nextIndex]?.focus())
}
</script>
