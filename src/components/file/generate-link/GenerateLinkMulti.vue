<template>
  <div v-loading="loading" element-loading-text="生成中…" class="zf-generate-link-multi min-w-0">
    <div
      class="zf-generate-link-multi__list max-h-[52vh] overflow-y-auto pr-1 md:max-h-[56vh]"
      data-dialog-scroll
    >
      <ul class="divide-y divide-border-light">
        <li
          v-for="(item, index) in dataList"
          :key="index"
          class="min-w-0 py-4 first:pt-0 last:pb-0"
          :class="index < 6 && 'list-stagger-item'"
          :style="index < 6 ? { animationDelay: `${index * 50}ms` } : undefined"
        >
          <div class="mb-2 flex items-center gap-2">
            <SiteFileIcon
              :file-name="item.name"
              :name="`file-type-${item.icon || 'file'}`"
              class="shrink-0 text-xl text-placeholder"
            />
            <span
              class="min-w-0 flex-1 truncate text-sm font-medium text-primary"
              :title="item.name"
            >
              {{ item.name }}
            </span>
          </div>

          <div class="flex flex-col gap-1 md:flex-row md:items-stretch">
            <template v-for="(column, columnIndex) in linkColumns" :key="column.type">
              <div
                v-if="columnIndex > 0"
                class="link-column-divider hidden w-px shrink-0 self-stretch md:block"
                aria-hidden="true"
              ></div>
              <div
                class="flex min-w-0 flex-1 items-center gap-1.5 md:py-0.5"
                :class="hasBothLinkTypes && (columnIndex === 0 ? 'md:pr-4' : 'md:pl-4')"
              >
                <span class="shrink-0 text-xs font-medium text-zp">{{ column.label }}</span>
                <template v-if="item[column.type]">
                  <button
                    type="button"
                    class="min-w-0 flex-1 truncate text-left text-xs text-secondary transition-colors hover:text-zp"
                    :title="item[column.type]"
                    @click="emit('copy', item[column.type] as string)"
                  >
                    {{ item[column.type] }}
                  </button>
                  <div class="flex shrink-0 items-center gap-1">
                    <el-popover
                      placement="left"
                      :width="280"
                      trigger="click"
                      :persistent="false"
                      @show="handlePopoverShow(index, column.type)"
                      @hide="handlePopoverHide(index, column.type)"
                    >
                      <template #reference>
                        <button
                          type="button"
                          class="zf-btn-action zf-multi-link-action"
                          :title="`查看${column.label}二维码`"
                          :aria-label="`查看${column.label}二维码`"
                        >
                          <i-mdi-qrcode class="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </template>
                      <div class="flex flex-col items-center py-2">
                        <QrCodePopoverContent
                          :link="item[column.type] as string"
                          :link-type="column.type"
                          :filename="item.name"
                          :active="isPopoverActive(index, column.type)"
                        />
                      </div>
                    </el-popover>
                    <button
                      type="button"
                      class="zf-btn-action zf-multi-link-action"
                      :title="`复制${column.label}`"
                      :aria-label="`复制${column.label}`"
                      @click="emit('copy', item[column.type] as string)"
                    >
                      <i-ic-baseline-content-copy class="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </template>
                <span v-else class="flex items-center gap-1 text-xs text-placeholder">
                  <i-heroicons-lock-closed class="h-3 w-3 opacity-50" aria-hidden="true" />
                  待生成
                </span>
              </div>
            </template>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import QrCodePopoverContent from './components/QrCodePopoverContent.vue'
import type { LinkType } from '~/types/generate-link'

const props = defineProps<{
  dataList: Array<{
    name: string
    icon?: string
    pathLink?: string
    shortLink?: string
  }>
  loading: boolean
  showPathLink: boolean
  showShortLink: boolean
}>()

const emit = defineEmits<{
  (_e: 'copy', _text: string): void
}>()

const activePopoverKey = ref<string | null>(null)
const hasBothLinkTypes = computed(() => props.showPathLink && props.showShortLink)
const linkColumns = computed(() => {
  const columns: Array<{ type: LinkType; label: string }> = []
  if (props.showPathLink) columns.push({ type: 'pathLink', label: '直链' })
  if (props.showShortLink) columns.push({ type: 'shortLink', label: '短链' })
  return columns
})

const createPopoverKey = (index: number, linkType: LinkType) => `${linkType}-${index}`

const isPopoverActive = (index: number, linkType: LinkType) => {
  return activePopoverKey.value === createPopoverKey(index, linkType)
}

const handlePopoverShow = (index: number, linkType: LinkType) => {
  activePopoverKey.value = createPopoverKey(index, linkType)
}

const handlePopoverHide = (index: number, linkType: LinkType) => {
  if (!isPopoverActive(index, linkType)) return
  activePopoverKey.value = null
}
</script>

<style scoped>
.zf-multi-link-action {
  @apply inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-zf-sm text-zp transition-colors hover:bg-zp/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp md:h-6 md:w-6;
}

.link-column-divider {
  border-left: 1px dashed rgb(var(--zf-border-rgb) / 0.75);
}

.list-stagger-item {
  animation: list-item-in 0.35s cubic-bezier(0.25, 1, 0.5, 1) both;
}

@keyframes list-item-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .list-stagger-item {
    animation-duration: 0.01ms;
  }
}
</style>
