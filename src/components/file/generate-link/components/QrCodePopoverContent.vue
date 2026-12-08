<template>
  <div class="flex flex-col items-center">
    <ZStatusBadge :type="props.linkType === 'pathLink' ? 'primary' : 'success'" dot class="mb-3">
      {{ linkTypeLabel }}二维码
    </ZStatusBadge>

    <QrCodePreview
      v-if="currentImg"
      class="h-48 w-48 rounded-zf-md border border-border-light bg-surface p-2"
      :src="currentImg"
      :filename="`${filename || 'link'}-${downloadNameSuffix}-qrcode.png`"
    />
    <div
      v-else
      class="flex h-48 w-48 items-center justify-center rounded-zf-md border border-dashed border-border bg-surface text-placeholder"
    >
      <div class="text-center">
        <ZIllustration name="qr-placeholder" compact class="mx-auto" />
        <span class="text-xs">{{ qrCodeLoading ? '二维码生成中…' : '二维码暂不可用' }}</span>
      </div>
    </div>
    <p class="mt-2 max-w-full truncate text-center text-xs text-secondary" :title="filename">
      {{ filename }}
    </p>

    <div class="mt-3 flex min-h-8 flex-wrap justify-center gap-1.5">
      <QrTypeSwatch
        v-for="(type, typeIndex) in availableTypes"
        :key="type"
        :src="qrCodeCache[type]"
        :active="currentType === type"
        :label="`二维码样式 ${typeIndex + 1}`"
        size="sm"
        @click="switchStyle(type)"
      />
    </div>

    <QrCodeBackgroundControl />
  </div>
</template>

<script setup lang="ts">
import ZIllustration from '~/components/ZIllustration.vue'
import QrCodePreview from '~/components/common/QrCodePreview.vue'
import QrCodeBackgroundControl from '~/components/common/QrCodeBackgroundControl.vue'
import QrTypeSwatch from '~/components/common/QrTypeSwatch.vue'
import useQrCodeBackground from '~/composables/useQrCodeBackground'
import useQrCodeStyleSelection from '~/composables/useQrCodeStyleSelection'
import { buildAllQrCodeStyles } from '~/utils/qrCodeStyleRenderer'
import type { LinkType } from '~/types/generate-link'

const props = defineProps<{
  link: string
  linkType: LinkType
  filename: string
  active?: boolean
}>()

const { backgroundImage, hasBackground } = useQrCodeBackground()
const qrCodeCache = ref<Record<string, string>>({})
const { currentType, availableTypes, currentImg, switchStyle } =
  useQrCodeStyleSelection(qrCodeCache)
const qrCodeLoading = ref(false)

const linkTypeLabel = computed(() => (props.linkType === 'pathLink' ? '直链' : '短链'))
const downloadNameSuffix = computed(() =>
  props.linkType === 'pathLink' ? 'path-link' : 'short-link'
)

const generateStyles = async (link: string): Promise<Record<string, string>> => {
  if (!link) return {}
  const opts = { text: link, correctLevel: 2, isSpace: false }
  return buildAllQrCodeStyles(opts, hasBackground.value ? backgroundImage.value : '')
}

watch(
  [() => props.active, () => props.link, backgroundImage],
  async ([active, link]) => {
    if (active !== true || !link) {
      qrCodeLoading.value = false
      qrCodeCache.value = {}
      return
    }

    qrCodeLoading.value = true
    try {
      qrCodeCache.value = await generateStyles(link)
    } catch (error) {
      console.error(`[GenerateLink] ${linkTypeLabel.value}二维码背景图样式生成失败`, error)
      qrCodeCache.value = {}
    } finally {
      qrCodeLoading.value = false
    }
  },
  { immediate: true }
)
</script>
