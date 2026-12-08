import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

// 避让计算固定扣除 40px，实际页脚可隐藏或换行，因此该值与实际占用可能不同。
const FILE_LAYOUT_FOOTER_HEIGHT = 40

const useUiLayoutStore = defineStore('uiLayout', () => {
  const audioDockHeight = ref(0)
  const audioMainOffset = computed(() =>
    Math.max(0, audioDockHeight.value - FILE_LAYOUT_FOOTER_HEIGHT)
  )

  // 悬浮选中操作条顶端距视口底部的高度（含其底部间距与安全区），0 表示操作条未显示
  const selectionBarOverlayHeight = ref(0)
  const selectionBarNeedsSpace = ref(false)
  const selectionBarMainOffset = computed(() =>
    selectionBarNeedsSpace.value
      ? Math.max(0, selectionBarOverlayHeight.value - FILE_LAYOUT_FOOTER_HEIGHT)
      : 0
  )

  function setSelectionBarOverlayHeight(height: number, needsSpace: boolean) {
    const safeHeight = Math.max(0, Math.round(height))
    selectionBarOverlayHeight.value = safeHeight
    selectionBarNeedsSpace.value = needsSpace
  }

  function resetSelectionBarOverlay() {
    selectionBarOverlayHeight.value = 0
    selectionBarNeedsSpace.value = false
  }

  function setAudioDockHeight(height: number) {
    const safeDockHeight = Math.max(0, Math.round(height))
    if (safeDockHeight === audioDockHeight.value) return
    audioDockHeight.value = safeDockHeight
  }

  function resetAudioDock() {
    if (audioDockHeight.value === 0) return
    audioDockHeight.value = 0
  }

  watch(
    audioMainOffset,
    (mainOffset) => {
      document.documentElement.style.setProperty('--audio-main-offset', `${mainOffset}px`)
    },
    { immediate: true }
  )

  watch(
    audioDockHeight,
    (h) => {
      document.documentElement.style.setProperty('--audio-dock-height', `${h}px`)
    },
    { immediate: true }
  )

  watch(
    selectionBarMainOffset,
    (offset) => {
      document.documentElement.style.setProperty('--selection-bar-offset', `${offset}px`)
    },
    { immediate: true }
  )

  return {
    audioDockHeight,
    audioMainOffset,
    setAudioDockHeight,
    resetAudioDock,
    selectionBarOverlayHeight,
    setSelectionBarOverlayHeight,
    resetSelectionBarOverlay,
  }
})

export default useUiLayoutStore
