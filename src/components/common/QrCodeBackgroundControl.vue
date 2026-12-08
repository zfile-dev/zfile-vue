<template>
  <div class="mt-4 w-full rounded-zf-lg border border-border-light bg-surface/85 p-3 shadow-sm">
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <div class="flex items-center gap-2">
          <i-mdi-image-outline class="h-4 w-4 text-zp" aria-hidden="true" />
          <div class="text-sm font-medium text-regular">背景图</div>
        </div>
        <div class="mt-1 text-xs leading-5 text-secondary">
          上传后可使用 2 种背景图专用样式。支持 JPG、PNG、WebP，最大 2MB，图片仅保存在当前浏览器。
        </div>
      </div>
      <div
        v-if="hasBackground"
        class="flex h-12 w-12 shrink-0 overflow-hidden rounded-zf-md border border-border-light bg-surface"
      >
        <img :src="backgroundImage" alt="" class="h-full w-full object-cover" />
      </div>
    </div>

    <div class="mt-3 flex flex-wrap items-center gap-2">
      <label class="zf-btn-mini text-sm">
        <i-mdi-image-plus class="h-4 w-4" />
        {{ hasBackground ? '更换背景图' : '上传背景图' }}
        <input
          ref="fileInputRef"
          type="file"
          class="hidden"
          accept="image/png,image/jpeg,image/webp,image/gif"
          @change="handleFileChange"
        />
      </label>

      <template v-if="hasBackground">
        <el-button type="danger" plain @click="handleClear">
          <i-heroicons-trash class="mr-1.5 h-3.5 w-3.5" />
          移除
        </el-button>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import useQrCodeBackground from '~/composables/useQrCodeBackground'

const fileInputRef = ref<HTMLInputElement | null>(null)

const { backgroundImage, hasBackground, setBackgroundFromFile, clearBackground } =
  useQrCodeBackground()

const handleFileChange = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  await setBackgroundFromFile(file)
  input.value = ''
}

const handleClear = () => {
  clearBackground()
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}
</script>
