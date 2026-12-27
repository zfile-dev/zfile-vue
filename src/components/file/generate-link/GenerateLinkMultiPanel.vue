<template>
  <div class="mb-4 shrink-0 border-b border-border-light pb-4">
    <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6">
      <div class="flex min-w-0 flex-1 items-start gap-4">
        <div class="group relative mt-1 flex h-10 w-[72px] shrink-0 items-center">
          <div
            v-for="(item, index) in fileIcons"
            :key="`${item.name}-${index}`"
            class="absolute flex h-8 w-8 origin-center items-center justify-center rounded-zf-lg border border-border-light bg-zf-tile"
            :class="fileIconPositions[index]"
          >
            <SiteFileIcon
              :file-name="item.name"
              :name="`file-type-${item.icon}`"
              class="text-xl text-placeholder"
            />
          </div>
          <div
            v-if="hiddenIconCount > 0"
            class="absolute -right-1 -top-2 z-[4] flex h-5 min-w-5 items-center justify-center rounded-full bg-zp/10 px-1 text-3xs font-bold text-zp ring-2 ring-zp/10"
          >
            +{{ hiddenIconCount }}
          </div>
        </div>

        <div class="min-w-0 flex-1">
          <div class="text-sm font-semibold text-regular">{{ fileCount }} 个文件</div>
          <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-secondary">
            <span>总大小 {{ totalSizeText }}</span>
            <span class="text-placeholder">/</span>
            <span>类型 {{ fileTypeSummary }}</span>
          </div>
          <div v-if="hintText" class="mt-2 text-xs leading-5 text-secondary">{{ hintText }}</div>
        </div>
      </div>

      <div v-if="needShortLinkConfig" class="flex min-w-0 flex-col gap-2 md:w-80 md:shrink-0">
        <div class="flex items-center justify-between gap-3">
          <label class="text-xs text-placeholder">统一设置短链有效期</label>
          <button
            v-if="isAdmin"
            type="button"
            class="link inline-flex items-center gap-1 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
            @click="emit('manageExpireOptions')"
          >
            <i-mdi-cog-outline class="h-3.5 w-3.5" aria-hidden="true" />
            管理选项
          </button>
        </div>
        <div class="flex min-w-0 items-center gap-3">
          <el-select
            v-model="expireTime"
            placeholder="请选择"
            :disabled="shortLinkReady"
            size="default"
            class="min-w-0 flex-1"
          >
            <el-option
              v-for="(item, index) in expireTimeOptions"
              :key="index"
              :label="formatExpireLabel(item)"
              :value="item.seconds"
            />
          </el-select>

          <Transition name="gen-status" mode="out-in">
            <el-button
              v-if="!shortLinkReady"
              key="button"
              type="primary"
              :loading="shortLinkLoading"
              @click="emit('generateShortLink')"
            >
              <i-heroicons-bolt v-if="!shortLinkLoading" class="mr-1 h-4 w-4" />
              {{ shortLinkLoading ? '生成中…' : '生成短链' }}
            </el-button>
            <div
              v-else
              key="done"
              class="inline-flex h-10 shrink-0 items-center rounded-full bg-success-soft px-3 text-xs font-medium text-success"
            >
              <i-heroicons-check-circle-solid class="mr-1 h-4 w-4" />
              全部已生成
            </div>
          </Transition>
        </div>
      </div>
    </div>
  </div>

  <div class="zf-generate-link-multi-panel min-w-0">
    <div v-if="hasAnyReady" class="mb-3 hidden shrink-0 items-center justify-between gap-3 md:flex">
      <span class="text-xs text-secondary">批量操作</span>
      <div class="flex items-center gap-2">
        <el-button
          v-if="showPathLink && pathLinkReady"
          plain
          @click="emit('batchCopy', 'pathLink')"
        >
          <i-ic-baseline-content-copy class="mr-1 h-4 w-4 text-zp" />
          复制全部直链
        </el-button>
        <el-button
          v-if="showShortLink && shortLinkReady"
          plain
          @click="emit('batchCopy', 'shortLink')"
        >
          <i-ic-baseline-content-copy class="mr-1 h-4 w-4 text-zp" />
          复制全部短链
        </el-button>
        <div class="h-4 w-px shrink-0 bg-border" aria-hidden="true"></div>
        <el-button plain @click="emit('export')">
          <i-heroicons-arrow-down-tray class="mr-1 h-4 w-4" />
          导出
        </el-button>
      </div>
    </div>

    <GenerateLinkMulti
      :data-list="dataList"
      :loading="loading"
      :show-path-link="showPathLink"
      :show-short-link="showShortLink"
      @copy="emit('copy', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import GenerateLinkMulti from './GenerateLinkMulti.vue'
import type { ExpireTimeItem } from '~/types/generate-link'

defineProps<{
  dataList: Array<{
    name: string
    icon?: string
    pathLink?: string
    shortLink?: string
  }>
  loading: boolean
  fileCount: number
  totalSizeText: string
  fileTypeSummary: string
  hintText: string
  fileIcons: Array<{ name: string; icon: string }>
  hiddenIconCount: number
  needShortLinkConfig: boolean
  isAdmin: boolean
  expireTimeOptions: ExpireTimeItem[]
  formatExpireLabel: (_item: ExpireTimeItem) => string
  shortLinkReady: boolean
  shortLinkLoading: boolean
  hasAnyReady: boolean
  showPathLink: boolean
  showShortLink: boolean
  pathLinkReady: boolean
}>()

const emit = defineEmits<{
  manageExpireOptions: []
  generateShortLink: []
  batchCopy: [_field: 'pathLink' | 'shortLink']
  export: []
  copy: [_text: string]
}>()

const expireTime = defineModel<number | null>('expireTime', { required: true })

const fileIconPositions = [
  'left-0 top-1 z-[1] -rotate-12 scale-90 opacity-70 shadow-sm transition-[transform,opacity] duration-300 group-hover:-translate-x-1 group-hover:-rotate-6 group-hover:opacity-90',
  'left-3 top-0 z-[2] rotate-6 scale-95 opacity-90 shadow transition-[transform,opacity] duration-300 group-hover:translate-x-0.5 group-hover:rotate-2',
  'left-6 -top-0.5 z-[3] rotate-0 shadow-md transition-[transform,opacity] duration-300 group-hover:translate-x-1',
]
</script>

<style scoped>
.gen-status-enter-active {
  transition: opacity 0.25s cubic-bezier(0.25, 1, 0.5, 1);
}

.gen-status-leave-active {
  transition: opacity 0.15s;
}

.gen-status-enter-from,
.gen-status-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .gen-status-enter-active,
  .gen-status-leave-active {
    transition-duration: 0.01ms;
  }
}
</style>
