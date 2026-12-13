import { isNotMobile } from '~/utils'

export function useTableLayout(cardBelow: () => number | undefined) {
  const { width } = useElementSize(useParentElement())
  const showTable = computed(() => {
    const threshold = cardBelow()
    return (
      threshold === undefined || (isNotMobile.value && (!width.value || width.value >= threshold))
    )
  })
  return { showTable }
}
