<template>
  <ZDialog
    v-model="visible"
    :auto-full-screen="false"
    :title="title"
    close-on-click-modal
    class="share-qrcode-dialog"
    size="xs"
    dialog-class="share-qrcode-dialog__body zf-dialog-max-w-95 zf-dialog-max-h-90"
    :destroy-on-close="true"
    :show-footer="false"
    @close="handleClose"
  >
    <template #header>
      <ZDialogHeader :title="title" :icon="QrCodeIcon">
        <template v-if="subtitle" #subtitle>
          <span class="block select-all truncate" :title="subtitle">{{ subtitle }}</span>
        </template>
      </ZDialogHeader>
    </template>

    <div class="flex flex-col gap-5">
      <LinkInputItem
        label="分享链接"
        dot-color="bg-zp"
        :link="shareUrl"
        :ready="!!shareUrl"
        :copy-handler="handleCopy"
        hint="未生成链接"
      />

      <QrCodeDisplay
        :qr-code-data="qrCodeData"
        :ready="qrReady"
        :alt="title"
        :filename="qrFilename"
        size="md"
      />
    </div>
  </ZDialog>
</template>

<script setup lang="ts">
import QrCodeIcon from '~icons/heroicons/qr-code'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import ZDialogHeader from '~/components/common/dialog/ZDialogHeader.vue'
import LinkInputItem from '~/components/file/generate-link/components/LinkInputItem.vue'
import QrCodeDisplay from '~/components/common/QrCodeDisplay.vue'
import useQrCodeBackground from '~/composables/useQrCodeBackground'
import { copyToClipboard } from '~/utils'
import { buildAllQrCodeStyles } from '~/utils/qrCodeStyleRenderer'

interface OpenOptions {
  url: string
  title?: string
  subtitle?: string
  filename?: string
}

const visible = ref(false)
const shareUrl = ref('')
const title = ref('分享二维码')
const subtitle = ref('')
const qrFilename = ref('share-qrcode.png')
const qrCodeData = ref<Record<string, string> | null>(null)
const qrReady = ref(false)

const { backgroundImage, hasBackground } = useQrCodeBackground()

const buildQr = async () => {
  qrReady.value = false
  qrCodeData.value = null
  if (!shareUrl.value) return
  const opts = { text: shareUrl.value, correctLevel: 2, isSpace: false }
  const data = await buildAllQrCodeStyles(opts, hasBackground.value ? backgroundImage.value : '')
  qrCodeData.value = data
  qrReady.value = true
}

const openDialog = async (options: OpenOptions) => {
  shareUrl.value = options.url || ''
  title.value = options.title || '分享二维码'
  subtitle.value = options.subtitle || ''
  qrFilename.value = options.filename || 'share-qrcode.png'
  visible.value = true
  await nextTick()
  await buildQr()
}

const handleClose = () => {
  visible.value = false
  qrCodeData.value = null
  qrReady.value = false
}

const handleCopy = async (link: string) => {
  return copyToClipboard(link, '分享链接已复制')
}

watch(backgroundImage, async () => {
  if (!visible.value) return
  try {
    await buildQr()
  } catch (error) {
    console.error('[ShareQrCodeDialog] 二维码背景图样式重建失败', error)
  }
})

defineExpose({
  openDialog,
})
</script>
