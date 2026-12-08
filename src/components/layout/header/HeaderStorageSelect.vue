<template>
  <el-popover
    v-model:visible="visible"
    trigger="click"
    placement="bottom-start"
    :popper-options="{ modifiers: [{ name: 'preventOverflow', options: { padding: 12 } }] }"
    :width="304"
    :offset="9"
    :show-arrow="false"
    :popper-style="{
      padding: '6px',
      maxWidth: 'calc(100vw - 24px)',
      borderRadius: 'var(--zf-radius-lg)',
      background: 'var(--el-bg-color)',
      borderColor: 'var(--el-border-color-light)',
      boxShadow: 'var(--zf-shadow-popover)',
    }"
    role="dialog"
    aria-label="切换存储源"
    @show="onShow"
  >
    <template #reference>
      <button
        ref="triggerRef"
        type="button"
        class="zf-header-storage__trigger"
        aria-label="切换存储源"
        :aria-expanded="visible"
        aria-haspopup="dialog"
        data-testid="header-storage-select"
        @keydown.down.prevent="visible = true"
      >
        <i-lucide-hard-drive class="zf-header-storage__drive" aria-hidden="true" />
        <span class="min-w-0 truncate">{{
          selectedStorage ? selectedStorage.name : '请选择存储源'
        }}</span>
        <i-lucide-chevron-down class="zf-header-storage__chevron" aria-hidden="true" />
      </button>
    </template>
    <div
      @keydown.esc.stop.prevent="close"
      @keydown.down.prevent="focusOption(1)"
      @keydown.up.prevent="focusOption(-1)"
    >
      <div class="zf-header-storage__search">
        <i-lucide-search class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <input
          ref="searchRef"
          v-model="keyword"
          type="search"
          placeholder="查找存储源"
          aria-label="查找存储源，支持拼音"
          class="min-w-0 flex-1 bg-transparent text-primary outline-none placeholder:text-placeholder"
        />
        <span class="shrink-0 text-placeholder" :title="`${items.length} 个存储源`">{{
          items.length
        }}</span>
      </div>
      <div
        ref="optionsRef"
        class="max-h-[min(18rem,45dvh)] space-y-0.5 overflow-y-auto overscroll-contain"
        :aria-busy="filtering"
      >
        <div
          v-for="item in filteredItems"
          :key="item.key"
          class="zf-header-storage__row"
          :class="{ 'zf-header-storage__option--selected': item.key === modelValue }"
        >
          <button
            type="button"
            class="zf-header-storage__option"
            :aria-pressed="item.key === modelValue"
            @click="select(item.key)"
          >
            <span
              class="min-w-0"
              :class="isMobile ? 'break-words' : 'truncate'"
              :title="item.name"
              >{{ item.name }}</span
            >
            <el-tag v-if="item.key === modelValue" size="small" effect="plain" class="shrink-0">
              当前
            </el-tag>
          </button>
          <router-link
            v-if="isAdmin && item.id != null"
            :to="`/admin/storage-edit/${item.id}`"
            class="zf-header-storage__edit"
            :aria-label="`编辑存储源「${item.name}」`"
            title="编辑存储源"
            data-testid="header-storage-edit"
            @click="visible = false"
          >
            <i-lucide-pencil class="h-3 w-3" aria-hidden="true" />
            <span>编辑</span>
          </router-link>
        </div>
        <p
          v-if="!filteredItems.length"
          class="px-3 py-4 text-center text-xs text-secondary"
          role="status"
        >
          {{ filtering ? '正在查找…' : '没有匹配的存储源' }}
        </p>
      </div>
    </div>
  </el-popover>
</template>

<script setup lang="ts">
import { useDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import { useModalLayerRegistration } from '~/composables/useModalLayer'
import { isMobile } from '~/utils/models/window'
import { createPinyinMatcher } from '~/composables/usePinyinSelectFilter'

interface StorageOption {
  id?: string | number | null
  key: string
  name: string
}

const props = defineProps<{ items: StorageOption[]; isAdmin: boolean }>()
const modelValue = defineModel<string>({ required: true })
const visible = ref(false)
const keyword = ref('')
watch(visible, (open) => {
  if (!open) keyword.value = ''
})
const filtering = ref(false)
const filteredItems = ref<StorageOption[]>([])
const triggerRef = ref<HTMLButtonElement>()
const searchRef = ref<HTMLInputElement>()
const optionsRef = ref<HTMLElement>()
const selectedStorage = computed(() => props.items.find((item) => item.key === modelValue.value))
const matcher = createPinyinMatcher()
watch(
  [keyword, () => props.items],
  async ([query, items], _, onCleanup) => {
    let cancelled = false
    onCleanup(() => {
      cancelled = true
    })
    if (!query.trim()) {
      filtering.value = false
      filteredItems.value = items
      return
    }
    filtering.value = true
    const matches = await Promise.all(items.map((item) => matcher.isMatchKeyword(query, item.name)))
    if (cancelled) return
    filteredItems.value = items.filter((_, index) => matches[index])
    filtering.value = false
  },
  { immediate: true }
)
const onShow = () => {
  if (isMobile.value) {
    const current = optionsRef.value?.querySelector<HTMLButtonElement>(
      'button[aria-pressed="true"]'
    )
    current?.focus({ preventScroll: true })
    current?.scrollIntoView({ block: 'nearest' })
  } else {
    searchRef.value?.focus()
  }
}
const close = () => {
  visible.value = false
  triggerRef.value?.focus({ preventScroll: true })
}
useDialogBackClose({ visible: () => visible.value, close })
useModalLayerRegistration(visible, { source: 'header-storage-select', onEscape: close })
const select = (key: string) => {
  modelValue.value = key
  close()
}
const focusOption = (direction: -1 | 1) => {
  const buttons = Array.from(optionsRef.value?.querySelectorAll('button') ?? [])
  if (!buttons.length) return
  const index = buttons.findIndex((button) => button === document.activeElement)
  const next =
    index === -1
      ? direction === 1
        ? 0
        : buttons.length - 1
      : (index + direction + buttons.length) % buttons.length
  buttons[next]?.focus()
}
</script>

<style scoped>
.zf-header-storage__trigger {
  @apply flex h-10 min-w-0 items-center rounded-zf-md border-0 bg-transparent px-2 text-sm text-primary transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp md:h-8;
  max-width: 180px;
  gap: 7px;
  font-weight: 550;
}
.zf-header-storage__drive {
  @apply shrink-0 text-secondary;
  width: 18px;
  height: 18px;
}
.zf-header-storage__chevron {
  @apply shrink-0 text-placeholder;
  width: 13px;
  height: 13px;
}
.zf-header-storage__search {
  @apply mx-1 mb-2 mt-0.5 flex h-10 items-center gap-2 border-b border-border-light px-2 text-xs text-secondary;
}
.zf-header-storage__row {
  @apply flex items-center rounded-zf-md text-primary transition-colors focus-within:bg-zf-hover hover:bg-zf-hover;
  min-height: 42px;
}
.zf-header-storage__option {
  @apply flex min-w-0 flex-1 items-center gap-2 self-stretch rounded-zf-md border-0 bg-transparent px-3 text-left text-sm font-medium text-inherit focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zp;
}
.zf-header-storage__option--selected {
  @apply bg-zp/10 text-zp focus-within:bg-zp/10 hover:bg-zp/10;
}
.zf-header-storage__edit {
  @apply mr-2 hidden h-7 shrink-0 items-center rounded-zf-sm border border-border-light bg-surface text-xs text-secondary transition-colors hover:border-border hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zp;
  gap: 5px;
  padding-inline: 7px;
}
.zf-header-storage__row:hover .zf-header-storage__edit,
.zf-header-storage__row:focus-within .zf-header-storage__edit {
  @apply inline-flex;
}
@media (hover: none), (pointer: coarse) {
  .zf-header-storage__row {
    min-height: 44px;
  }
  .zf-header-storage__edit {
    @apply inline-flex h-9;
  }
}
@media (max-width: 767px) {
  .zf-header-storage__row {
    min-height: 48px;
  }
  .zf-header-storage__option {
    @apply py-2;
  }
  .zf-header-storage__edit {
    @apply inline-flex h-9;
  }

  .zf-header-storage__trigger {
    max-width: 126px;
  }
  .zf-header-storage__drive {
    display: none;
  }
}
</style>
