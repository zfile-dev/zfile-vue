export const { width: currentPageWidth, height: currentPageHeight } = useWindowSize()

export const isMobile = computed(() => {
  return currentPageWidth.value < 768
})

export const isNotMobile = computed(() => {
  return currentPageWidth.value >= 768
})
