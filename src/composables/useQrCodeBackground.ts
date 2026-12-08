import { computed } from 'vue'
import { useStorage } from '@vueuse/core'
import { fileToBase64 } from '~/utils'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'
interface QrCodeBackgroundCache {
  imageDataUrl: string
  selectedStyle: string
}

const STORAGE_KEY = 'zfile-generate-link-qrcode-bg'
const MAX_FILE_SIZE = 2 * 1024 * 1024

const qrCodeBackgroundCache = useStorage<QrCodeBackgroundCache>(STORAGE_KEY, {
  imageDataUrl: '',
  selectedStyle: 'a1',
})

const hasBackground = computed(() => !!qrCodeBackgroundCache.value.imageDataUrl)
const backgroundImage = computed(() => qrCodeBackgroundCache.value.imageDataUrl)
const selectedStyle = computed({
  get: () => qrCodeBackgroundCache.value.selectedStyle || 'a1',
  set: (style: string) => {
    qrCodeBackgroundCache.value.selectedStyle = style
  },
})
registerUserPreference({ key: 'zfile-generate-link-qrcode-style', ref: selectedStyle })

export default function useQrCodeBackground() {
  const toast = useToast()
  const setBackgroundFromFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.warning('请选择图片文件作为二维码背景图')
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      toast.warning('背景图请控制在 2MB 以内')
      return
    }

    try {
      const imageDataUrl = String((await fileToBase64(file)) || '')
      qrCodeBackgroundCache.value = {
        imageDataUrl,
        selectedStyle: qrCodeBackgroundCache.value.selectedStyle || 'a1',
      }
    } catch (error) {
      console.warn('[QrCode] 背景图读取失败', error)
      toast.error('背景图读取失败，请重试')
    }
  }

  const clearBackground = () => {
    qrCodeBackgroundCache.value = {
      imageDataUrl: '',
      selectedStyle: qrCodeBackgroundCache.value.selectedStyle || 'a1',
    }
  }

  const setSelectedStyle = (style: string) => {
    qrCodeBackgroundCache.value = {
      ...qrCodeBackgroundCache.value,
      selectedStyle: style,
    }
  }

  return {
    backgroundImage,
    hasBackground,
    selectedStyle,
    setBackgroundFromFile,
    clearBackground,
    setSelectedStyle,
  }
}
