import { useMediaQuery } from '@vueuse/core'

export const { width: currentPageWidth, height: currentPageHeight } = useWindowSize()

export const isMobile = computed(() => {
  return currentPageWidth.value < 768
})

export const isNotMobile = computed(() => {
  return currentPageWidth.value >= 768
})

// 双月日历带快捷栏宽约 756px，锚点居中时上下至少一侧要容得下完整面板。
export const preferPickerSheet = computed(
  () => currentPageWidth.value < 800 || currentPageHeight.value < 720
)
export const touchNavigation = useMediaQuery('(pointer: coarse), (hover: none)')
