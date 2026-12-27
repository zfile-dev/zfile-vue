<template>
  <section
    v-if="files.length === 1"
    class="flex items-center gap-3 rounded-zf-lg border border-border p-4"
  >
    <SiteFileIcon
      :file-name="files[0].name"
      :name="`file-type-${getFileIconName(files[0])}`"
      class="size-8 shrink-0"
    />
    <div class="min-w-0">
      <p class="break-all text-sm font-medium text-primary">{{ files[0].name }}</p>
      <span class="text-xs text-secondary">{{ folderCount ? '文件夹' : '文件' }}</span>
    </div>
  </section>
  <section v-else class="zf-create-share-dialog__summary">
    <div class="zf-create-share-dialog__summary-stat">
      <strong class="zf-create-share-dialog__summary-number text-primary">
        {{ files.length }}
      </strong>
      <span class="zf-create-share-dialog__summary-caption">个项目</span>
      <span class="zf-create-share-dialog__summary-meta">
        {{ folderCount }} 个文件夹 · {{ fileCount }} 个文件
      </span>
    </div>

    <div class="zf-create-share-dialog__summary-divider" aria-hidden="true" />

    <div class="zf-create-share-dialog__summary-cluster" aria-hidden="true">
      <span
        v-for="(item, index) in summaryClusterItems"
        :key="`${item.name}-${index}`"
        class="zf-create-share-dialog__summary-item"
        :class="`zf-create-share-dialog__summary-item--${index + 1}`"
        :title="item.name"
      >
        <SiteFileIcon :file-name="item.name" :name="`file-type-${getFileIconName(item)}`" />
      </span>
      <span
        v-if="hiddenSummaryItemCount > 0"
        class="zf-create-share-dialog__summary-item zf-create-share-dialog__summary-item--more"
      >
        +{{ hiddenSummaryItemCount }}
      </span>
    </div>

    <el-popover trigger="click" placement="bottom-end" :width="264">
      <template #default>
        <div class="zf-create-share-dialog__selection-title">已选 {{ files.length }} 项</div>
        <ul class="zf-create-share-dialog__selection-list">
          <li
            v-for="(item, index) in files"
            :key="`${item.name}-${index}`"
            class="zf-create-share-dialog__selection-item"
          >
            <SiteFileIcon
              :file-name="item.name"
              :name="`file-type-${getFileIconName(item)}`"
              class="h-5 w-5 shrink-0"
            />
            <span class="min-w-0 flex-1 truncate" :title="item.name">{{ item.name }}</span>
          </li>
        </ul>
      </template>
      <template #reference>
        <button
          type="button"
          class="zf-create-share-dialog__selection-trigger link"
          data-testid="share-dialog-selection"
        >
          清单
          <i-heroicons-chevron-down class="h-4 w-4" aria-hidden="true" />
        </button>
      </template>
    </el-popover>
  </section>
</template>

<script setup lang="ts">
import SiteFileIcon from '~/components/SiteFileIcon.vue'
import { getFileIconName } from '~/utils/models/file'

interface ShareEntry {
  name: string
  type: string
}

const props = defineProps<{
  files: ShareEntry[]
}>()

const folderItems = computed(() => props.files.filter((item) => item.type === 'FOLDER'))
const fileItems = computed(() => props.files.filter((item) => item.type !== 'FOLDER'))
const folderCount = computed(() => folderItems.value.length)
const fileCount = computed(() => fileItems.value.length)
const summaryClusterItems = computed(() => {
  const preferredItems = [
    fileItems.value[0],
    folderItems.value[1],
    fileItems.value[1],
    folderItems.value[2],
    fileItems.value[2],
  ].filter((item): item is ShareEntry => item !== undefined)
  const remainingItems = props.files.filter((item) => !preferredItems.includes(item))
  return [...preferredItems, ...remainingItems].slice(0, 5)
})
const hiddenSummaryItemCount = computed(() =>
  Math.max(0, props.files.length - summaryClusterItems.value.length)
)
</script>

<style scoped lang="scss">
.zf-create-share-dialog__summary {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 20px;
  padding: 12px 18px;
  border: 1px solid var(--el-border-color-light);
  border-radius: var(--zf-radius-lg);
}

.zf-create-share-dialog__summary-stat {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 2px;
}

.zf-create-share-dialog__summary-number {
  font-size: 32px;
  font-weight: 650;
  letter-spacing: -0.03em;
  line-height: 1;
}

.zf-create-share-dialog__summary-caption,
.zf-create-share-dialog__summary-meta {
  color: var(--el-text-color-regular);
  font-size: 14px;
}

.zf-create-share-dialog__summary-meta {
  margin-top: 2px;
  white-space: nowrap;
}

.zf-create-share-dialog__summary-divider {
  width: 1px;
  height: 48px;
  flex: none;
  background: var(--el-border-color-lighter);
}

.zf-create-share-dialog__summary-cluster {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
  justify-content: center;
}

.zf-create-share-dialog__summary-item {
  display: grid;
  flex: none;
  place-items: center;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--zf-radius-lg);
  background: var(--el-bg-color);
  box-shadow: var(--el-box-shadow-light);
  transition:
    margin 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);

  :deep(svg),
  :deep(.zf-site-file-icon) {
    width: 26px;
    height: 26px;
  }
}

.zf-create-share-dialog__summary-item--1,
.zf-create-share-dialog__summary-item--5 {
  z-index: 1;
  width: 40px;
  height: 40px;
}

.zf-create-share-dialog__summary-item--2,
.zf-create-share-dialog__summary-item--4 {
  z-index: 2;
  width: 46px;
  height: 46px;
}

.zf-create-share-dialog__summary-item--3 {
  z-index: 3;
  width: 52px;
  height: 52px;

  :deep(svg),
  :deep(.zf-site-file-icon) {
    width: 30px;
    height: 30px;
  }
}

.zf-create-share-dialog__summary-item + .zf-create-share-dialog__summary-item {
  margin-left: -14px;
}

.zf-create-share-dialog__summary-item--1 {
  transform: translateY(3px) rotate(-5deg);
}

.zf-create-share-dialog__summary-item--5 {
  transform: translateY(3px) rotate(5deg);
}

.zf-create-share-dialog__summary-cluster:hover
  .zf-create-share-dialog__summary-item
  + .zf-create-share-dialog__summary-item {
  margin-left: -4px;
}

.zf-create-share-dialog__summary-cluster:hover .zf-create-share-dialog__summary-item--1 {
  transform: translateY(0) rotate(-2deg);
}

.zf-create-share-dialog__summary-cluster:hover .zf-create-share-dialog__summary-item--5 {
  transform: translateY(0) rotate(2deg);
}

.zf-create-share-dialog__summary-item--more {
  z-index: 4;
  width: 40px;
  height: 40px;
  @apply border-dashed bg-zp/10 text-xs text-zp;
  font-weight: 700;
}

.zf-create-share-dialog__selection-trigger {
  @apply inline-flex flex-none items-center gap-1 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

.zf-create-share-dialog__selection-title {
  padding: 6px 8px 12px;
  font-weight: 600;
}

.zf-create-share-dialog__selection-list {
  max-height: 360px;
  margin: 0;
  padding: 0 8px 4px;
  overflow-y: auto;
  list-style: none;
}

.zf-create-share-dialog__selection-item {
  display: flex;
  height: 44px;
  min-width: 0;
  align-items: center;
  gap: 12px;
  font-size: 14px;
}

@media (max-width: 640px) {
  .zf-create-share-dialog__summary-divider {
    display: none;
  }
}

@media (max-width: 540px) {
  .zf-create-share-dialog__summary {
    gap: 12px;
    padding-right: 14px;
    padding-left: 14px;
  }

  .zf-create-share-dialog__summary-meta {
    white-space: normal;
  }

  .zf-create-share-dialog__summary-item + .zf-create-share-dialog__summary-item,
  .zf-create-share-dialog__summary-cluster:hover
    .zf-create-share-dialog__summary-item
    + .zf-create-share-dialog__summary-item {
    margin-left: -20px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .zf-create-share-dialog__summary-item {
    transition: none;
  }
}
</style>
