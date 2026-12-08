<template>
  <section class="zf-generate-link-single__file-summary">
    <span class="zf-generate-link-single__file-icon">
      <FileTypeIcon :name="fileIconName" />
    </span>
    <div class="min-w-0 flex-1">
      <strong :title="fileInfo.name">{{ fileInfo.name }}</strong>
      <dl class="zf-generate-link-single__file-meta">
        <div>
          <dt>大小</dt>
          <dd>{{ fileInfo.size }}</dd>
        </div>
        <div>
          <dt>修改于</dt>
          <dd>{{ fileInfo.time }}</dd>
        </div>
      </dl>
      <p v-if="fileInfo.path" :title="fileInfo.path">{{ fileInfo.path }}</p>
    </div>
  </section>

  <Transition :name="transitionName" mode="out-in">
    <div v-if="step === 'config'" key="config" class="zf-generate-link-single__config">
      <slot name="config" />
    </div>

    <div v-else key="success" class="zf-generate-link-single__result-layout">
      <div class="zf-generate-link-single__result-grid">
        <section class="zf-generate-link-single__result-column">
          <div
            v-for="row in resultRows"
            :key="row.type"
            class="zf-generate-link-single__result-block"
          >
            <div class="zf-link-share-result__label">
              <span>{{ row.label }}</span>
              <small v-if="row.expireLabel" class="zf-generate-link-single__expiry-meta">
                <i-lucide-clock-3 class="h-3.5 w-3.5" aria-hidden="true" />
                有效期 {{ row.expireLabel }}
              </small>
            </div>
            <div class="zf-link-share-result__field">
              <button
                type="button"
                class="min-w-0 flex-1 truncate text-left font-mono transition-colors"
                :class="
                  row.ready ? 'text-regular hover:text-zp' : 'cursor-default text-placeholder'
                "
                :title="row.ready ? row.value : ''"
                :disabled="!row.ready"
                @click="copyResultLink(row)"
              >
                {{ row.ready ? row.value : row.loading ? '生成中…' : '生成失败' }}
              </button>
              <el-button
                type="primary"
                link
                class="zf-link-share-result__copy-action"
                :disabled="!row.ready"
                @click="copyResultLink(row)"
              >
                复制
              </el-button>
            </div>
          </div>
        </section>

        <section class="zf-generate-link-single__qr-column">
          <div class="zf-link-share-result__qr-head">
            <div class="zf-link-share-result__qr-title">
              <i-lucide-qr-code class="h-4 w-4 text-zp" aria-hidden="true" />
              <span>{{ activeQrLabel }}二维码</span>
            </div>
            <el-radio-group v-if="showPathLink && showShortLink" v-model="activeQrType">
              <el-radio-button value="pathLink">直链</el-radio-button>
              <el-radio-button value="shortLink">短链</el-radio-button>
            </el-radio-group>
          </div>

          <QrCodeDisplay
            :qr-code-data="activeQrCodeData"
            :ready="activeQrReady"
            :alt="`${fileInfo.name} 的${activeQrLabel}二维码`"
            :filename="qrFilename"
            :preview-size="196"
            show-controls
            class="w-full"
          />

          <p
            v-if="activeQrLoading"
            class="mt-2 flex items-center justify-center gap-1 text-xs text-placeholder"
          >
            <i-lucide-loader-circle class="h-3.5 w-3.5 animate-spin" />正在生成二维码
          </p>
        </section>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { formatPathForDisplay } from '~/utils'
import QrCodeDisplay from '~/components/common/QrCodeDisplay.vue'

type LinkType = 'pathLink' | 'shortLink'
type SingleStep = 'config' | 'success'

interface LinkData {
  name: string
  size: string
  time?: unknown
  path?: string
  icon?: string
  pathLink?: string
  shortLink?: string
  pathLinkQrCode?: Record<string, string> | null
  shortLinkQrCode?: Record<string, string> | null
}

interface ResultRow {
  type: LinkType
  label: string
  value: string
  ready: boolean
  loading: boolean
  expireLabel?: string
}

const props = defineProps<{
  data: LinkData | null
  step: SingleStep
  showPathLink: boolean
  showShortLink: boolean
  pathLinkReady: boolean
  shortLinkReady: boolean
  pathLinkLoading: boolean
  shortLinkLoading: boolean
  pathQrLoading: boolean
  shortQrLoading: boolean
  shortLinkExpireLabel?: string
}>()

const emit = defineEmits<{
  (_e: 'copy', _text: string): void
}>()

const fileInfo = computed(() => ({
  name: String(props.data?.name || ''),
  size: String(props.data?.size || ''),
  time: String(props.data?.time || ''),
  path: props.data?.path ? formatPathForDisplay(props.data.path) : '',
}))

const fileIconName = computed(() => {
  const icon = String(props.data?.icon || 'file')
  return icon.startsWith('file-type-') ? icon : `file-type-${icon}`
})

const resultRows = computed<ResultRow[]>(() => {
  const rows: ResultRow[] = []
  if (props.showPathLink) {
    const value = props.data?.pathLink || ''
    rows.push({
      type: 'pathLink',
      label: '直链地址',
      value,
      ready: props.pathLinkReady && !!value,
      loading: props.pathLinkLoading,
    })
  }
  if (props.showShortLink) {
    const value = props.data?.shortLink || ''
    rows.push({
      type: 'shortLink',
      label: '短链地址',
      value,
      ready: props.shortLinkReady && !!value,
      loading: props.shortLinkLoading,
      expireLabel: props.shortLinkExpireLabel,
    })
  }
  return rows
})

const transitionName = computed(() =>
  props.step === 'success' ? 'zf-link-step-forward' : 'zf-link-step-backward'
)

const activeQrType = ref<LinkType>(props.showPathLink ? 'pathLink' : 'shortLink')
const pathLinkQrCode = computed(() => props.data?.pathLinkQrCode || null)
const shortLinkQrCode = computed(() => props.data?.shortLinkQrCode || null)
const pathQrReady = computed(() => props.pathLinkReady && !!pathLinkQrCode.value)
const shortQrReady = computed(() => props.shortLinkReady && !!shortLinkQrCode.value)
const activeQrCodeData = computed(() =>
  activeQrType.value === 'pathLink' ? pathLinkQrCode.value : shortLinkQrCode.value
)
const activeQrReady = computed(() =>
  activeQrType.value === 'pathLink' ? pathQrReady.value : shortQrReady.value
)
const activeQrLoading = computed(() =>
  activeQrType.value === 'pathLink' ? props.pathQrLoading : props.shortQrLoading
)
const activeQrLabel = computed(() => (activeQrType.value === 'pathLink' ? '直链' : '短链'))
const qrFilename = computed(
  () => `${fileInfo.value.name || 'link'}-${activeQrType.value}-qrcode.png`
)

const copyResultLink = (row: ResultRow) => {
  if (!row.ready || !row.value) return
  emit('copy', row.value)
}

watch(
  [() => props.showPathLink, pathQrReady, shortQrReady],
  ([showPath, pathReady, shortReady]) => {
    if (!showPath || (!pathReady && shortReady)) {
      activeQrType.value = 'shortLink'
    } else if (pathReady || !shortReady) {
      activeQrType.value = 'pathLink'
    }
  },
  { immediate: true }
)
</script>

<style scoped lang="scss">
@use '../link-share-result.scss';

.zf-link-share-result__field {
  border-color: var(--el-border-color-dark);
}

.zf-generate-link-single__file-summary {
  display: flex;
  min-width: 0;
  align-items: flex-start;
  gap: 14px;
  margin-bottom: 14px;
  padding: 14px 18px;
  border: 1px solid var(--el-border-color-light);
  border-radius: var(--zf-radius-lg);

  strong {
    @apply line-clamp-2 break-words;
    font-size: 16px;
    font-weight: 650;
  }

  p {
    margin-top: 4px;
    overflow: hidden;
    color: var(--el-text-color-secondary);
    font-size: 13px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.zf-generate-link-single__file-icon {
  @apply flex size-8 shrink-0 items-center justify-center;

  :deep(svg) {
    @apply size-8;
  }
}

.zf-generate-link-single__file-meta {
  @apply mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm font-normal text-secondary;

  div {
    @apply flex flex-wrap gap-x-1.5;
  }

  dd {
    white-space: nowrap;
  }
}

.zf-generate-link-single__result-layout {
  padding-bottom: 6px;
}

.zf-generate-link-single__result-grid {
  display: flex;
  flex-direction: column;
}

.zf-generate-link-single__result-column {
  min-width: 0;
}

.zf-generate-link-single__result-block + .zf-generate-link-single__result-block {
  margin-top: 14px;
}

.zf-generate-link-single__expiry-meta {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.zf-generate-link-single__qr-column {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--el-border-color-lighter);
}

.zf-link-step-forward-enter-active,
.zf-link-step-forward-leave-active,
.zf-link-step-backward-enter-active,
.zf-link-step-backward-leave-active {
  transition:
    opacity 0.25s cubic-bezier(0.4, 0, 0.2, 1),
    transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.zf-link-step-forward-enter-from,
.zf-link-step-backward-leave-to {
  opacity: 0;
  transform: translateX(24px);
}

.zf-link-step-forward-leave-to,
.zf-link-step-backward-enter-from {
  opacity: 0;
  transform: translateX(-24px);
}

@media (prefers-reduced-motion: reduce) {
  .zf-link-step-forward-enter-active,
  .zf-link-step-forward-leave-active,
  .zf-link-step-backward-enter-active,
  .zf-link-step-backward-leave-active {
    transition-duration: 0.01ms;
  }
}
</style>
