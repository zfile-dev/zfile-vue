<template>
  <div class="zf-create-share-dialog__result-layout">
    <section class="zf-create-share-dialog__result-link-block">
      <div class="zf-link-share-result__label">分享链接</div>
      <LinkResultField label="分享链接" :value="result.shareUrl" />
    </section>

    <div class="zf-create-share-dialog__result-grid">
      <section class="zf-create-share-dialog__result-column">
        <div class="zf-create-share-dialog__result-block">
          <div class="zf-link-share-result__label">有效期至</div>
          <div class="zf-link-share-result__field">
            <span>{{ expirationChipText }}</span>
            <i-heroicons-calendar-days class="h-4 w-4 text-placeholder" aria-hidden="true" />
          </div>
        </div>

        <div class="zf-create-share-dialog__result-block">
          <div class="zf-link-share-result__label">访问密码（可选）</div>
          <div class="zf-link-share-result__field">
            <span :class="result.password ? 'font-mono' : 'text-placeholder'">
              {{ result.password ? (showPassword ? result.password : maskedPassword) : '无密码' }}
            </span>
            <span v-if="result.password" class="flex items-center gap-1">
              <button
                type="button"
                class="zf-icon-btn zf-icon-btn--md hover:text-zp"
                :aria-label="showPassword ? '隐藏密码' : '显示密码'"
                @click="emit('togglePasswordVisibility')"
              >
                <i-heroicons-eye-slash v-if="showPassword" class="h-4 w-4" />
                <i-heroicons-eye v-else class="h-4 w-4" />
              </button>
              <ZCopyButton :text="result.password" label="访问密码" size="md" />
            </span>
          </div>
        </div>

        <div class="zf-create-share-dialog__result-block">
          <div class="zf-link-share-result__label">分享码</div>
          <LinkResultField label="分享码" :value="result.shareKey" />
        </div>
      </section>

      <section class="zf-create-share-dialog__qr-column">
        <div class="zf-link-share-result__qr-head">
          <div class="zf-link-share-result__qr-title">
            <i-mdi-qrcode class="h-4 w-4 text-zp" aria-hidden="true" />
            <span>二维码</span>
          </div>
          <ZFilterSegment
            v-if="result.password"
            :model-value="qrIncludePassword ? 'include' : 'exclude'"
            :responsive="false"
            aria-label="二维码密码选项"
            :options="[
              { value: 'exclude', label: '不带密码' },
              { value: 'include', label: '带密码' },
            ]"
            @change="qrIncludePassword = $event === 'include'"
          />
        </div>

        <QrCodeDisplay
          :qr-code-data="qrCodeData"
          :ready="qrCodeReady"
          :alt="resultSummary"
          :filename="qrCodeFilename"
          :preview-size="196"
          show-controls
          class="w-full"
        />
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import LinkResultField from '~/components/file/LinkResultField.vue'
import ZCopyButton from '~/components/ZCopyButton.vue'
import QrCodeDisplay from '~/components/common/QrCodeDisplay.vue'

interface ShareResult {
  shareUrl: string
  shareKey: string
  password?: string
}

defineProps<{
  result: ShareResult
  expirationChipText: string | null
  showPassword: boolean
  maskedPassword: string
  qrCodeData: Record<string, string> | null
  qrCodeReady: boolean
  resultSummary: string
  qrCodeFilename: string
}>()

const emit = defineEmits<{
  togglePasswordVisibility: []
}>()

const qrIncludePassword = defineModel<boolean>('qrIncludePassword', { required: true })
</script>

<style scoped lang="scss">
@use '../link-share-result.scss';

.zf-create-share-dialog__result-layout {
  padding-bottom: 20px;
}

.zf-create-share-dialog__result-link-block {
  margin-bottom: 20px;
}

.zf-create-share-dialog__result-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.zf-create-share-dialog__result-column {
  min-width: 0;
  padding-right: 28px;
  border-right: 1px solid var(--el-border-color-lighter);
}

.zf-create-share-dialog__result-block + .zf-create-share-dialog__result-block {
  margin-top: 20px;
}

.zf-create-share-dialog__qr-column {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  padding-left: 24px;
}

@media (max-width: 820px) {
  .zf-create-share-dialog__result-grid {
    display: block;
  }

  .zf-create-share-dialog__result-column {
    padding-right: 0;
    padding-bottom: 30px;
    border-right: 0;
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  .zf-create-share-dialog__qr-column {
    padding-top: 30px;
    padding-left: 0;
  }
}
</style>
