<template>
  <div
    class="zf-upload-zone"
    :class="{
      'zf-upload-zone--drop': dropActive,
      'zf-upload-zone--denied': !canUpload,
      'zf-upload-zone--fill': fill,
    }"
    :role="dropActive ? 'status' : undefined"
    :aria-live="dropActive ? 'polite' : undefined"
  >
    <button
      v-if="!dropActive && primaryAction"
      type="button"
      class="zf-upload-zone__hit"
      aria-label="选择上传内容"
      @click="primaryAction === 'file' ? emit('pickFile') : emit('pickFolder')"
    />

    <UploadTrayArt class="zf-upload-zone__art" :denied="!canUpload" />

    <template v-if="!canUpload">
      <h3 class="zf-upload-zone__title">当前目录没有上传权限</h3>
      <p class="zf-upload-zone__desc">需要上传时请联系管理员开通</p>
    </template>
    <template v-else-if="dropActive">
      <h3 class="zf-upload-zone__title">松开即上传到 {{ targetName }}</h3>
      <p class="zf-upload-zone__desc">
        {{ dragCount > 0 ? `${dragCount} 个项目` : '支持多个项目'
        }}{{ canUploadFolder ? ' · 文件夹会保留目录结构' : '' }}
      </p>
    </template>
    <template v-else>
      <h3 class="zf-upload-zone__title">{{ idleTitle }}</h3>
      <p class="zf-upload-zone__desc">{{ idleHint }}</p>
      <div class="zf-upload-zone__btns zf-btn-row">
        <el-button v-if="canUploadFile" type="primary" @click="emit('pickFile')">
          <i-heroicons-arrow-up-tray class="mr-1.5 h-4 w-4" />上传文件
        </el-button>
        <el-button
          v-if="canUploadFolder"
          :type="canUploadFile ? 'default' : 'primary'"
          :disabled="!folderPickerSupported"
          :title="folderPickerSupported ? undefined : '当前浏览器不支持选择文件夹'"
          @click="emit('pickFolder')"
        >
          <i-heroicons-folder class="mr-1.5 h-4 w-4" />上传文件夹
        </el-button>
      </div>
      <ZStatusBadge v-if="canUploadFolder && !folderPickerSupported" type="warning" class="mt-3">
        <template #icon><i-heroicons-exclamation-circle class="h-3.5 w-3.5" /></template>
        当前浏览器不支持选择文件夹上传{{ isMobile ? '' : '，可直接拖入文件夹' }}
      </ZStatusBadge>
    </template>
  </div>
</template>

<script setup lang="ts">
import { isMobile } from '~/utils'
import UploadTrayArt from './UploadTrayArt.vue'

const props = defineProps<{
  dropActive: boolean
  dragCount: number
  targetName: string
  canUploadFile: boolean
  canUploadFolder: boolean
  folderPickerSupported: boolean
  fill?: boolean
}>()

const emit = defineEmits<{
  pickFile: []
  pickFolder: []
}>()

const canUpload = computed(() => props.canUploadFile || props.canUploadFolder)

const primaryAction = computed<'' | 'file' | 'folder'>(() => {
  if (props.canUploadFile) {
    return 'file'
  }
  return props.canUploadFolder && props.folderPickerSupported ? 'folder' : ''
})

const idleTitle = computed(() => {
  if (isMobile.value) {
    return '选择要上传的内容'
  }
  const what =
    props.canUploadFile && props.canUploadFolder
      ? '文件或文件夹'
      : props.canUploadFile
        ? '文件'
        : '文件夹'
  return `拖入${what}${primaryAction.value ? '，或点击选择' : ''}`
})

const idleHint = computed(() => {
  if (props.canUploadFolder) {
    return props.canUploadFile ? '可一次选择多个文件，文件夹会保留目录结构' : '文件夹会保留目录结构'
  }
  return '可一次选择多个文件'
})
</script>

<style scoped>
.zf-upload-zone {
  @apply relative flex h-[232px] cursor-pointer flex-col items-center justify-center rounded-zf-lg border-2 border-dashed border-border-dark bg-zf-tile px-5 text-center transition-colors;
}

.zf-upload-zone--fill {
  @apply h-auto min-h-[280px] flex-1;
}

.zf-upload-zone:hover {
  @apply border-zp/40 bg-zp/[0.03];
}

.zf-upload-zone > *:not(.zf-upload-zone__hit) {
  @apply pointer-events-none relative z-[1];
}

.zf-upload-zone > .zf-upload-zone__btns {
  @apply pointer-events-auto;
}

.zf-upload-zone__hit {
  @apply absolute inset-0 z-0 rounded-[inherit] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zp;
}

.zf-upload-zone__art {
  @apply h-16 w-auto text-zp;
  transition: transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.zf-upload-zone:hover .zf-upload-zone__art {
  transform: translateY(-2px);
}

.zf-upload-zone__title {
  @apply mb-1 mt-3.5 text-base font-semibold text-primary;
}

.zf-upload-zone__desc {
  @apply text-[13px] text-secondary;
}

.zf-upload-zone__btns {
  @apply mt-4 flex gap-2;
}

.zf-upload-zone--drop {
  @apply border-solid border-zp bg-zp/10;
}

.zf-upload-zone--drop .zf-upload-zone__art {
  transform: translateY(-8px) scale(1.06);
}

.zf-upload-zone--drop .zf-upload-zone__title {
  @apply text-zp;
}

.zf-upload-zone--drop .zf-upload-zone__desc {
  @apply text-regular;
}

.zf-upload-zone--denied,
.zf-upload-zone--denied:hover {
  @apply cursor-default border-border-dark bg-zf-tile;
}

.zf-upload-zone--denied .zf-upload-zone__art {
  @apply text-secondary;
  transform: none;
}

@media (max-width: 767px) {
  .zf-upload-zone {
    @apply h-auto px-5 py-8;
  }

  .zf-upload-zone__btns {
    @apply flex-col self-stretch;
  }

  .zf-upload-zone__btns .el-button {
    @apply h-[42px];
  }
}

@media (prefers-reduced-motion: reduce) {
  .zf-upload-zone__art {
    transition: none;
  }
}
</style>
