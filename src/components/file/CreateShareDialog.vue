<template>
  <ZDialog
    v-model="dialogVisible"
    :form-data="currentStep === 1 ? shareForm : undefined"
    class="zf-create-share-dialog-host"
    :dialog-class="dialogClass"
    size="lg"
    title-class="zf-dialog__title--large"
    top="5vh"
    close-on-back
    :close-on-click-modal="currentStep === 2"
    @close="resetForm"
  >
    <template #header>
      <FileActionResultHeader
        class="zf-create-share-dialog__header-content"
        :title="currentStep === 1 ? '创建分享' : '分享创建成功'"
        :success="currentStep === 2"
        solid-success-icon
        @copy="handleCopyShareSummary"
      />
    </template>

    <Transition :name="transitionName" mode="out-in">
      <div
        v-if="currentStep === 1"
        key="share-config"
        class="zf-create-share-dialog__create-content"
      >
        <CreateShareSelectionSummary :files="shareFiles" />

        <CreateShareConfigForm
          ref="formRef"
          v-model="shareForm"
          :rules="rules"
          :password-visible="passwordVisible"
          :expiration-chip-text="expirationChipText"
          :expire-options="shareExpireOptionList"
          @regenerate-share-key="regenerateShareKey"
          @share-key-input="handleShareKeyInput"
          @regenerate-password="regeneratePassword"
          @password-input="handlePasswordInput"
          @toggle-password-visibility="togglePasswordInputVisibility"
          @expiration-change="handleExpirationChange"
          @open-expiration-settings="openExpirationSettings"
        />
      </div>

      <div v-else key="share-result">
        <section
          v-if="shareResult"
          class="mb-4 space-y-1 rounded-zf-lg border border-border p-3 text-sm"
        >
          <details v-if="shareResult.shareEntries.length > 1">
            <summary class="cursor-pointer break-all font-medium text-primary">
              {{ shareResult.shareEntries[0].name }} 等 {{ shareResult.shareEntries.length }} 项
            </summary>
            <ul class="mt-2 max-h-32 space-y-1 overflow-y-auto text-regular">
              <li v-for="(entry, index) in shareResult.shareEntries" :key="index" class="break-all">
                {{ entry.type === 'FOLDER' ? '文件夹' : '文件' }} · {{ entry.name }}
              </li>
            </ul>
          </details>
          <p v-else class="break-all font-medium text-primary">
            {{ shareResult.shareEntries[0].name }}
          </p>
          <SharePermissionSummary :permission="shareResult.permission" />
        </section>
        <CreateShareResultPanel
          v-if="shareResult"
          v-model:qr-include-password="qrIncludePassword"
          :result="shareResult"
          :expiration-chip-text="expirationChipText"
          :show-password="showPasswordInResult"
          :masked-password="maskedPassword"
          :qr-code-data="shareQrCodeData"
          :qr-code-ready="shareQrCodeReady"
          :result-summary="shareResultSummary"
          :qr-code-filename="shareQrCodeFilename"
          @toggle-password-visibility="togglePasswordVisibility"
        />
      </div>
    </Transition>

    <template #footer="{ close }">
      <span class="zf-link-share-dialog__footer-actions">
        <template v-if="currentStep === 1">
          <el-button class="zf-link-share-dialog__footer-button is-secondary" @click="close">
            取消
          </el-button>
          <el-button
            type="primary"
            class="zf-link-share-dialog__footer-button is-primary"
            :loading="creating"
            data-testid="share-dialog-submit"
            @click="createShare"
          >
            {{ creating ? '创建中…' : '创建分享' }}
          </el-button>
        </template>
        <template v-else>
          <el-button class="zf-link-share-dialog__footer-button is-secondary" @click="backToConfig">
            返回重建
          </el-button>
          <el-button
            type="primary"
            class="zf-link-share-dialog__footer-button is-primary"
            @click="close"
          >
            完成
          </el-button>
        </template>
      </span>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import FileActionResultHeader from '~/components/file/FileActionResultHeader.vue'
const CreateShareConfigForm = defineAsyncComponent(
  () => import('~/components/file/create-share/CreateShareConfigForm.vue')
)
const CreateShareResultPanel = defineAsyncComponent(
  () => import('~/components/file/create-share/CreateShareResultPanel.vue')
)
import SharePermissionSummary from '~/components/share/SharePermissionSummary.vue'
import CreateShareSelectionSummary from '~/components/file/create-share/CreateShareSelectionSummary.vue'
import { useCreateShareDialog } from '~/composables/share/useCreateShareDialog'

const {
  shareFiles,
  dialogVisible,
  creating,
  currentStep,
  formRef,
  shareForm,
  passwordVisible,
  shareResult,
  shareQrCodeData,
  shareQrCodeReady,
  showPasswordInResult,
  qrIncludePassword,
  transitionName,
  shareResultSummary,
  shareQrCodeFilename,
  maskedPassword,
  expirationChipText,
  regenerateShareKey,
  handleShareKeyInput,
  regeneratePassword,
  handlePasswordInput,
  togglePasswordInputVisibility,
  rules,
  togglePasswordVisibility,
  handleCopyShareSummary,
  handleExpirationChange,
  shareExpireOptionList,
  createShare,
  backToConfig,
  resetForm,
  openDialog,
} = useCreateShareDialog()

const dialogClass = computed(() =>
  [
    'zf-create-share-dialog zf-link-share-dialog zf-dialog-fill',
    currentStep.value === 2 && 'zf-create-share-dialog--success zf-link-share-dialog--success',
  ]
    .filter(Boolean)
    .join(' ')
)

const router = useRouter()
const openExpirationSettings = () => {
  router.push({
    path: '/admin/share-link',
    query: { dialog: 'expire-config' },
  })
}

defineExpose({ openDialog })
</script>

<style scoped lang="scss">
@use './link-share-dialog.scss';

.slide-step-forward-enter-active,
.slide-step-forward-leave-active,
.slide-step-backward-enter-active,
.slide-step-backward-leave-active {
  transition:
    opacity 0.25s cubic-bezier(0.4, 0, 0.2, 1),
    transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.slide-step-forward-enter-from,
.slide-step-backward-leave-to {
  opacity: 0;
  transform: translateX(24px);
}

.slide-step-forward-leave-to,
.slide-step-backward-enter-from {
  opacity: 0;
  transform: translateX(-24px);
}

@media (prefers-reduced-motion: reduce) {
  .slide-step-forward-enter-active,
  .slide-step-forward-leave-active,
  .slide-step-backward-enter-active,
  .slide-step-backward-leave-active {
    transition-duration: 0.01ms;
  }
}
</style>
