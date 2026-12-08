<template>
  <div v-if="generateLinkResultDialogVisible" class="zf-generate-link-dialog__body">
    <ZDialog
      v-model="generateLinkResultDialogVisible"
      :show-full-btn="!isSingleFile"
      :form-data="singleStep === 'config' ? generateLinkFormData : undefined"
      :close-on-click-modal="singleStep === 'success'"
      :dialog-class="dialogClass"
      :size="isSingleFile ? 'lg' : 'xl'"
      :title-class="isSingleFile ? 'zf-dialog__title--large' : ''"
      :destroy-on-close="true"
      :show-footer="showDialogFooter"
      :top="dialogTop"
      close-on-back
      @close="handleClose"
    >
      <template #header>
        <FileActionResultHeader
          v-if="isSingleFile"
          class="zf-generate-link-dialog__header-content"
          :title="singleHeaderTitle"
          :success="singleResultReady"
          solid-success-icon
          @copy="copySingleLinkInfo"
        />
        <div v-else class="flex items-center gap-2">
          <i-mdi-link-variant class="h-5 w-5 text-zp" />
          <span class="font-semibold">{{ dialogTitle }}</span>
        </div>
      </template>

      <GenerateLinkSingle
        v-if="isSingleFile"
        :data="data"
        :step="singleStep"
        :show-path-link="showPathLink"
        :show-short-link="showShortLink"
        :path-link-ready="pathLinkReady"
        :short-link-ready="shortLinkReady"
        :path-link-loading="pathLinkLoading"
        :short-link-loading="shortLinkLoading"
        :path-qr-loading="pathQrLoading"
        :short-qr-loading="shortQrLoading"
        :short-link-expire-label="currentExpireTimeLabel"
        @copy="copyText"
      >
        <template #config>
          <LinkConfigForm
            ref="linkConfigFormRef"
            :expire-times="expireTimeOptions"
            :show-custom-key="!!storageConfigStore.permission.customShortLinkKey"
            :show-expire-settings="!!storageConfigStore.loginInfo.isAdmin"
            :disabled="shortLinkLoading"
            @manage-expire-options="openShortLinkExpirationSettings"
          />
        </template>
      </GenerateLinkSingle>

      <GenerateLinkMultiPanel
        v-else
        v-model:expire-time="generateLinkFormData.expireTime"
        :data-list="dataList"
        :loading="listLoading"
        :file-count="selectedLinkFileCount"
        :total-size-text="selectedFileTotalSizeText"
        :file-type-summary="selectedFileTypeSummary"
        :hint-text="multiFileHintText"
        :file-icons="multiFileHeaderIcons"
        :hidden-icon-count="multiFileHiddenIconCount"
        :need-short-link-config="needShortLinkConfig"
        :is-admin="!!storageConfigStore.loginInfo.isAdmin"
        :expire-time-options="expireTimeOptions"
        :format-expire-label="formatExpireLabel"
        :short-link-ready="shortLinkReady"
        :short-link-loading="shortLinkLoading"
        :has-any-ready="hasAnyReady"
        :show-path-link="showPathLink"
        :show-short-link="showShortLink"
        :path-link-ready="pathLinkReady"
        @manage-expire-options="openShortLinkExpirationSettings"
        @generate-short-link="handleGenerateShortLink"
        @batch-copy="batchCopyLinks"
        @export="exportExcel"
        @copy="copyText"
      />

      <template v-if="showDialogFooter" #footer="{ close }">
        <span v-if="isSingleFile" class="zf-link-share-dialog__footer-actions">
          <template v-if="singleStep === 'config'">
            <el-button class="zf-link-share-dialog__footer-button is-secondary" @click="close">
              取消
            </el-button>
            <el-button
              type="primary"
              class="zf-link-share-dialog__footer-button is-primary"
              :loading="shortLinkLoading"
              data-testid="generate-link-single-submit"
              @click="handleGenerateShortLink"
            >
              {{ shortLinkLoading ? '生成中…' : singleSubmitLabel }}
            </el-button>
          </template>
          <template v-else>
            <el-button
              v-if="needShortLinkConfig"
              class="zf-link-share-dialog__footer-button is-secondary"
              :disabled="singleResultLoading"
              @click="backToSingleConfig"
            >
              返回重建
            </el-button>
            <el-button
              type="primary"
              class="zf-link-share-dialog__footer-button is-primary"
              :loading="singleResultLoading"
              @click="close"
            >
              {{ singleResultLoading ? '生成中…' : '完成' }}
            </el-button>
          </template>
        </span>

        <template v-else>
          <div v-if="hasAnyReady" class="mb-4 flex w-full flex-col gap-2 md:hidden">
            <el-button
              v-if="showPathLink && pathLinkReady"
              class="!ml-0 w-full"
              type="primary"
              plain
              @click="batchCopyLinks('pathLink')"
            >
              复制所有直链
            </el-button>
            <el-button
              v-if="showShortLink && shortLinkReady"
              class="!ml-0 w-full"
              type="success"
              plain
              @click="batchCopyLinks('shortLink')"
            >
              复制所有短链
            </el-button>
          </div>

          <div class="flex items-center justify-between">
            <el-button v-if="hasAnyReady" class="md:hidden" plain @click="exportExcel">
              <i-heroicons-arrow-down-tray class="mr-1 h-4 w-4" />
              导出
            </el-button>
          </div>
        </template>
      </template>
    </ZDialog>
  </div>
</template>

<script setup lang="ts">
import FileActionResultHeader from '~/components/file/FileActionResultHeader.vue'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import useGenerateLinkDialog from '~/composables/file/useGenerateLinkDialog'
const GenerateLinkMultiPanel = defineAsyncComponent(() => import('./GenerateLinkMultiPanel.vue'))
const GenerateLinkSingle = defineAsyncComponent(() => import('./GenerateLinkSingle.vue'))
const LinkConfigForm = defineAsyncComponent(() => import('./components/LinkConfigForm.vue'))

const {
  backToSingleConfig,
  batchCopyLinks,
  copySingleLinkInfo,
  copyText,
  currentExpireTimeLabel,
  data,
  dataList,
  dialogClass,
  dialogTitle,
  dialogTop,
  expireTimeOptions,
  exportExcel,
  formatExpireLabel,
  generateLinkFormData,
  generateLinkResultDialogVisible,
  handleClose,
  handleGenerateShortLink,
  hasAnyReady,
  isSingleFile,
  linkConfigFormRef,
  listLoading,
  multiFileHeaderIcons,
  multiFileHiddenIconCount,
  multiFileHintText,
  needShortLinkConfig,
  openShortLinkExpirationSettings,
  pathLinkLoading,
  pathLinkReady,
  pathQrLoading,
  selectedFileTotalSizeText,
  selectedFileTypeSummary,
  selectedLinkFileCount,
  shortLinkLoading,
  shortLinkReady,
  shortQrLoading,
  showDialogFooter,
  showPathLink,
  showShortLink,
  singleHeaderTitle,
  singleResultLoading,
  singleResultReady,
  singleStep,
  singleSubmitLabel,
  storageConfigStore,
} = useGenerateLinkDialog()
</script>

<style scoped lang="scss">
@use '../link-share-dialog.scss';

:deep(.zf-generate-link-dialog__multi.zf-dialog--fullscreen .zf-dialog__content) {
  overflow: hidden;
}

:deep(.zf-generate-link-dialog__multi.zf-dialog--fullscreen .zf-generate-link-multi-panel),
:deep(.zf-generate-link-dialog__multi.zf-dialog--fullscreen .zf-generate-link-multi) {
  @apply flex min-h-0 flex-1 flex-col;
}

:deep(.zf-generate-link-dialog__multi.zf-dialog--fullscreen .zf-generate-link-multi__list) {
  @apply min-h-0 flex-1;
  max-height: none;
}
</style>
