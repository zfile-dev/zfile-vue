export default function useInlineHint(duration = 3000) {
  const hint = ref('')
  const { start, stop } = useTimeoutFn(
    () => {
      hint.value = ''
    },
    duration,
    { immediate: false }
  )

  const show = (text: string) => {
    stop()
    hint.value = text
    start()
  }

  return { hint, show }
}
