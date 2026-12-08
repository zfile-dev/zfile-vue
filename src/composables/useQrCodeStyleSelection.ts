import { computed, ref, toValue, watch, type MaybeRefOrGetter } from 'vue'
import useQrCodeBackground from '~/composables/useQrCodeBackground'
import { qrCodeStyleOrder, type QrCodeStyleKey } from '~/utils/qrCodeStyleRenderer'

export default function useQrCodeStyleSelection(
  qrCodeData: MaybeRefOrGetter<Record<string, string> | null | undefined>
) {
  const { selectedStyle, setSelectedStyle } = useQrCodeBackground()
  const currentType = ref<QrCodeStyleKey>(selectedStyle.value as QrCodeStyleKey)

  const availableTypes = computed(() => {
    const data = toValue(qrCodeData)
    if (!data) return []
    return qrCodeStyleOrder.filter((type) => !!data[type])
  })

  const currentImg = computed(() => {
    const activeType = availableTypes.value.includes(currentType.value)
      ? currentType.value
      : availableTypes.value[0]
    return activeType ? toValue(qrCodeData)?.[activeType] || '' : ''
  })

  const switchStyle = (type: QrCodeStyleKey) => {
    currentType.value = type
    setSelectedStyle(type)
  }

  watch(
    availableTypes,
    (types) => {
      const preferredType = selectedStyle.value as QrCodeStyleKey
      currentType.value = types.includes(preferredType) ? preferredType : (types[0] ?? 'a1')
    },
    { immediate: true }
  )

  return { currentType, availableTypes, currentImg, switchStyle }
}
