<script setup lang="ts">
import { useModalLayerRegistration } from '~/composables/useModalLayer'
import { useDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, type Component } from 'vue'
import { formItemContextKey } from 'element-plus'
import MagnifyingGlassIcon from '~icons/heroicons/magnifying-glass'
import XMarkIcon from '~icons/heroicons/x-mark'
import CheckCircleIcon from '~icons/heroicons/check-circle'
import ChevronUpDownIcon from '~icons/heroicons/chevron-up-down'
import CircleStackIcon from '~icons/heroicons/circle-stack'
import CloudIcon from '~icons/heroicons/cloud'
import ServerStackIcon from '~icons/heroicons/server-stack'
import FolderIcon from '~icons/heroicons/folder'
import Squares2x2Icon from '~icons/heroicons/squares-2x2'
import AdminStorageTypeIcon from '~/components/admin/shared/AdminStorageTypeIcon.vue'
import type { SupportStorageType } from '../types'

const props = defineProps<{
  options: SupportStorageType[]
  disabled?: boolean
}>()
const modelValue = defineModel<string>({ required: true })

const CATEGORY_OF: Record<string, string> = {
  local: 'local',
  ftp: 'protocol',
  sftp: 'protocol',
  smb: 'protocol',
  webdav: 'protocol',
  s3: 'object',
  aliyun: 'object',
  tencent: 'object',
  huawei: 'object',
  qiniu: 'object',
  minio: 'object',
  'doge-cloud': 'object',
  'rain-cloud': 'object',
  upyun: 'object',
  onedrive: 'netdisk',
  'onedrive-china': 'netdisk',
  sharepoint: 'netdisk',
  'sharepoint-china': 'netdisk',
  'google-drive': 'netdisk',
  'baidu-netdisk': 'netdisk',
  open115: 'netdisk',
  clouddrive2: 'netdisk',
}

const KEYWORDS: Record<string, string> = {
  local: 'local 本地 disk 硬盘 服务器',
  ftp: 'ftp',
  sftp: 'sftp ssh',
  smb: 'smb cifs samba windows 共享 nas',
  webdav: 'webdav dav',
  s3: 'aws amazon s3',
  aliyun: 'oss alibaba aliyun 阿里',
  tencent: 'cos qcloud tencent 腾讯',
  huawei: 'obs huawei 华为',
  qiniu: 'kodo qiniu 七牛',
  minio: 'minio',
  'doge-cloud': 'doge 多吉',
  'rain-cloud': 'rain rainyun rains3 雨云 ros',
  upyun: 'uss upyun 又拍',
  onedrive: 'microsoft 微软 od onedrive',
  'onedrive-china': 'microsoft 微软 21vianet 世纪互联',
  sharepoint: 'microsoft 微软 sp sharepoint',
  'sharepoint-china': 'microsoft 微软 sp 世纪互联',
  'google-drive': 'gdrive google 谷歌',
  'baidu-netdisk': 'baidu 百度 bdpan 网盘',
  open115: '115 open115',
  clouddrive2: 'cloud drive cd2 grpc 云盘 网盘',
}

const CATEGORIES: { id: string; name: string; icon: Component }[] = [
  { id: 'local', name: '本地存储', icon: FolderIcon },
  { id: 'protocol', name: '协议挂载', icon: ServerStackIcon },
  { id: 'object', name: '对象存储', icon: CircleStackIcon },
  { id: 'netdisk', name: '网盘', icon: CloudIcon },
  { id: 'other', name: '其他', icon: Squares2x2Icon },
]

const open = ref(false)
useModalLayerRegistration(open, {
  source: 'storage-type-picker',
  onEscape: () => {
    open.value = false
  },
})
useDialogBackClose({
  visible: () => open.value,
  close: () => {
    open.value = false
  },
})
const search = ref('')
const activeCat = ref<string>('all')
const searchInput = ref<HTMLInputElement>()

const isMobile = ref(false)
let mql: MediaQueryList | undefined
const syncMobile = () => (isMobile.value = mql?.matches ?? false)
onMounted(() => {
  mql = window.matchMedia('(max-width: 640px)')
  syncMobile()
  mql.addEventListener('change', syncMobile)
})
onBeforeUnmount(() => mql?.removeEventListener('change', syncMobile))

const selected = computed(() => props.options.find((o) => o.key === modelValue.value))

const groupedAll = computed(() =>
  CATEGORIES.map((c) => ({
    ...c,
    types: props.options.filter((o) => (CATEGORY_OF[o.key] ?? 'other') === c.id),
  })).filter((c) => c.types.length > 0)
)

const visibleGroups = computed(() => {
  const q = search.value.trim().toLowerCase()
  const match = (t: SupportStorageType) =>
    !q ||
    t.description.toLowerCase().includes(q) ||
    t.key.toLowerCase().includes(q) ||
    (KEYWORDS[t.key] ?? '').includes(q)

  return groupedAll.value
    .filter((c) => activeCat.value === 'all' || c.id === activeCat.value)
    .map((c) => ({ ...c, types: c.types.filter(match) }))
    .filter((c) => c.types.length > 0)
})
const totalVisible = computed(() => visibleGroups.value.reduce((n, c) => n + c.types.length, 0))

async function openPicker() {
  if (props.disabled) return
  open.value = true
  search.value = ''
  activeCat.value = 'all'
  await nextTick()
  if (!isMobile.value) searchInput.value?.focus() // 移动端不自动聚焦，避免弹出键盘遮挡
}
const formItem = inject(formItemContextKey, undefined)
function pick(key: string) {
  modelValue.value = key
  open.value = false
  formItem?.validate('change').catch(() => {})
}
</script>

<template>
  <div class="zf-storage-type-picker">
    <button
      type="button"
      class="zf-storage-type-picker__trigger"
      :class="{ 'zf-storage-type-picker__trigger--disabled': disabled }"
      :disabled="disabled"
      :aria-invalid="formItem?.validateState === 'error'"
      @click="openPicker"
    >
      <template v-if="selected">
        <AdminStorageTypeIcon
          class="zf-storage-type-picker__trigger-icon"
          :type="selected.key"
          :size="20"
        />
        <span class="zf-storage-type-picker__trigger-name">{{ selected.description }}</span>
      </template>
      <span v-else class="zf-storage-type-picker__trigger-placeholder">请选择存储策略</span>
      <ChevronUpDownIcon class="zf-storage-type-picker__trigger-arrow" />
    </button>

    <Teleport to="body">
      <Transition name="zf-storage-type-picker-fade">
        <div v-if="open" class="zf-storage-type-picker__overlay" @mousedown.self="open = false">
          <Transition name="zf-storage-type-picker-pop" appear>
            <div
              class="zf-storage-type-picker__panel"
              :class="{ 'zf-storage-type-picker__panel--mobile': isMobile }"
              role="dialog"
              aria-modal="true"
              aria-label="选择存储策略"
            >
              <div class="zf-storage-type-picker__head">
                <div class="zf-storage-type-picker__bar">
                  <span class="zf-storage-type-picker__title">选择存储策略</span>
                  <button
                    class="zf-icon-btn zf-icon-btn--md -mr-1 text-placeholder hover:text-regular"
                    type="button"
                    aria-label="关闭"
                    @click="open = false"
                  >
                    <XMarkIcon class="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                <div class="zf-storage-type-picker__search">
                  <MagnifyingGlassIcon class="zf-storage-type-picker__search-icon" />
                  <input
                    ref="searchInput"
                    v-model="search"
                    class="zf-storage-type-picker__search-input"
                    aria-label="搜索存储策略"
                    placeholder="搜索名称 / 协议 / 别名，如 s3、oss、cos、115"
                  />
                  <button
                    v-if="search"
                    class="zf-storage-type-picker__search-clear"
                    type="button"
                    aria-label="清空搜索"
                    @click="search = ''"
                  >
                    <XMarkIcon class="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div class="zf-storage-type-picker__chips">
                  <button
                    class="zf-storage-type-picker__chip"
                    :class="{ 'zf-storage-type-picker__chip--active': activeCat === 'all' }"
                    type="button"
                    @click="activeCat = 'all'"
                  >
                    全部
                  </button>
                  <button
                    v-for="c in groupedAll"
                    :key="c.id"
                    class="zf-storage-type-picker__chip"
                    :class="{ 'zf-storage-type-picker__chip--active': activeCat === c.id }"
                    type="button"
                    @click="activeCat = c.id"
                  >
                    {{ c.name }}
                  </button>
                </div>
              </div>

              <div class="zf-storage-type-picker__body">
                <template v-if="totalVisible > 0">
                  <section
                    v-for="group in visibleGroups"
                    :key="group.id"
                    class="zf-storage-type-picker__group"
                  >
                    <div class="zf-storage-type-picker__group-head">
                      <component :is="group.icon" class="zf-storage-type-picker__group-icon" />
                      <span>{{ group.name }}</span>
                      <span class="zf-storage-type-picker__group-count">{{
                        group.types.length
                      }}</span>
                    </div>
                    <div class="zf-storage-type-picker__grid">
                      <button
                        v-for="t in group.types"
                        :key="t.key"
                        type="button"
                        class="zf-storage-type-picker__card"
                        :class="{ 'zf-storage-type-picker__card--active': modelValue === t.key }"
                        @click="pick(t.key)"
                      >
                        <span class="zf-storage-type-picker__card-icon-box">
                          <AdminStorageTypeIcon :type="t.key" :size="32" />
                        </span>
                        <span class="zf-storage-type-picker__card-name">{{ t.description }}</span>
                        <CheckCircleIcon
                          v-if="modelValue === t.key"
                          class="zf-storage-type-picker__card-check"
                        />
                      </button>
                    </div>
                  </section>
                </template>

                <ZEmptyState
                  v-else
                  illustration="search"
                  :label="`未找到匹配「${search}」的存储策略`"
                  compact
                >
                  <button
                    class="zf-storage-type-picker__empty-reset"
                    type="button"
                    @click="((search = ''), (activeCat = 'all'))"
                  >
                    清空筛选
                  </button>
                </ZEmptyState>
              </div>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped lang="scss">
.zf-storage-type-picker {
  @apply w-full;
}

.zf-storage-type-picker__trigger {
  @apply flex h-10 w-full items-center gap-2.5 rounded-zf-md bg-transparent px-3 text-left transition;
  box-shadow: 0 0 0 1px var(--el-border-color-light) inset;
}
.zf-storage-type-picker__trigger:not(:disabled):hover {
  box-shadow: 0 0 0 1px var(--el-color-primary) inset;
}
.zf-storage-type-picker__trigger[aria-invalid='true']:not(:disabled) {
  box-shadow: 0 0 0 1px var(--el-color-danger) inset;

  &:focus {
    box-shadow:
      0 0 0 1px var(--el-color-danger) inset,
      0 0 0 3px var(--zf-input-focus-halo);
  }
}
.zf-storage-type-picker__trigger--disabled {
  @apply cursor-not-allowed;
  background-color: var(--el-disabled-bg-color);
}
.zf-storage-type-picker__trigger--disabled .zf-storage-type-picker__trigger-name {
  color: var(--el-disabled-text-color);
}
.zf-storage-type-picker__trigger--disabled .zf-storage-type-picker__trigger-icon {
  @apply opacity-60;
}
.zf-storage-type-picker__trigger-icon {
  @apply shrink-0;
}
.zf-storage-type-picker__trigger-name {
  @apply flex-1 truncate text-sm text-primary;
}
.zf-storage-type-picker__trigger-placeholder {
  @apply flex-1 text-sm text-placeholder;
}
.zf-storage-type-picker__trigger-arrow {
  @apply h-4 w-4 shrink-0 text-placeholder;
}

.zf-storage-type-picker__overlay {
  @apply zf-scrim fixed inset-0 z-modal-stack flex items-start justify-center pt-[10vh];
}
.zf-storage-type-picker__panel {
  @apply flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-zf-xl border border-border-light bg-surface shadow-2xl;
}
.zf-storage-type-picker__panel--mobile {
  @apply absolute inset-x-0 bottom-0 max-h-[88vh] max-w-none rounded-b-none rounded-t-zf-xl;
}

.zf-storage-type-picker__head {
  @apply shrink-0 border-b border-border-light px-4 pb-3 pt-4;
}
.zf-storage-type-picker__bar {
  @apply mb-3 flex items-center justify-between;
}
.zf-storage-type-picker__title {
  @apply text-base font-semibold text-primary;
}

.zf-storage-type-picker__search {
  @apply relative flex items-center;
}
.zf-storage-type-picker__search-icon {
  @apply pointer-events-none absolute left-3 h-4 w-4 text-placeholder;
}
.zf-storage-type-picker__search-input {
  @apply h-10 w-full rounded-zf-md border border-border-light bg-page pl-9 pr-9 text-sm text-primary outline-none transition placeholder:text-placeholder focus:border-zp focus:bg-surface;
}
.zf-storage-type-picker__search-clear {
  @apply absolute right-2.5 flex h-5 w-5 items-center justify-center rounded-zf-sm text-placeholder hover:text-regular;
}

.zf-storage-type-picker__chips {
  @apply zf-scrollbar-none -mb-1 mt-3 flex gap-2 overflow-x-auto pb-1;
}
.zf-storage-type-picker__chip {
  @apply shrink-0 rounded-full border border-border-light px-3 py-1.5 text-xs font-medium text-secondary transition;

  &--active {
    @apply border-zp bg-zp/10 text-zp;
  }
}

.zf-storage-type-picker__body {
  @apply min-h-0 flex-1 overflow-y-auto px-4 pb-3;
}
.zf-storage-type-picker__group {
  @apply mb-4 first:mt-2 last:mb-1;
}
.zf-storage-type-picker__group-head {
  @apply sticky top-0 z-10 -mx-4 flex items-center gap-1.5 bg-surface px-4 py-2 text-xs font-semibold text-secondary;
}
.zf-storage-type-picker__group-icon {
  @apply h-3.5 w-3.5;
}
.zf-storage-type-picker__group-count {
  @apply rounded-full bg-zf-tile px-1.5 text-3xs font-normal text-placeholder;
}

.zf-storage-type-picker__grid {
  @apply mt-1.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3;
}
.zf-storage-type-picker__card {
  @apply relative flex flex-col items-center gap-2 rounded-zf-lg border border-border-light bg-surface px-2 py-3.5 transition;
  @apply hover:-translate-y-0.5 hover:border-zp hover:shadow-sm;

  &--active {
    @apply border-zp bg-zp/10;
  }
}
.zf-storage-type-picker__card-icon-box {
  @apply flex h-11 w-11 items-center justify-center overflow-hidden rounded-zf-md bg-zf-tile p-1.5;
}

.zf-storage-type-picker__card-name {
  @apply line-clamp-2 text-center text-xs leading-tight text-regular;
}
.zf-storage-type-picker__card-check {
  @apply absolute right-1.5 top-1.5 h-4 w-4 text-zp;
}

.zf-storage-type-picker__empty-reset {
  @apply mt-1 rounded-zf-md bg-zp/10 px-3 py-1.5 text-xs font-medium text-zp;
}

.zf-storage-type-picker-fade-enter-active,
.zf-storage-type-picker-fade-leave-active {
  @apply transition-opacity duration-200;
}
.zf-storage-type-picker-fade-enter-from,
.zf-storage-type-picker-fade-leave-to {
  @apply opacity-0;
}
.zf-storage-type-picker-pop-enter-active {
  @apply transition duration-200 ease-out;
}
.zf-storage-type-picker-pop-enter-from {
  @apply translate-y-3 scale-95 opacity-0;
}
.zf-storage-type-picker__panel--mobile.zf-storage-type-picker-pop-enter-from {
  @apply translate-y-full scale-100;
}
</style>
