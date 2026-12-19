<template>
  <div>
    <el-tooltip content="搜索后台功能" placement="bottom" :show-after="500">
      <button
        type="button"
        class="zf-icon-btn zf-icon-btn--lg hidden text-primary lg:inline-flex"
        aria-label="搜索后台功能"
        data-testid="admin-command-search-trigger"
        @click="open"
      >
        <i-heroicons-magnifying-glass class="h-5 w-5" aria-hidden="true" />
      </button>
    </el-tooltip>

    <el-tooltip content="搜索后台功能" placement="bottom" :show-after="500">
      <button
        type="button"
        class="zf-icon-btn zf-icon-btn--lg text-primary lg:hidden"
        aria-label="搜索后台功能"
        data-testid="admin-command-search-trigger-mobile"
        @click="open"
      >
        <i-heroicons-magnifying-glass class="h-5 w-5" aria-hidden="true" />
      </button>
    </el-tooltip>

    <AdminLocateHint v-if="hint" v-bind="hint" @close="clearLocation">
      <button
        type="button"
        class="zf-btn-action inline-flex items-center gap-1.5 rounded-zf-md px-1 py-1 text-sm font-medium text-primary hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
        @click="returnToSearch"
      >
        <ArrowUturnLeftIcon class="h-4 w-4 text-warning" aria-hidden="true" />
        返回搜索
      </button>
    </AdminLocateHint>

    <Teleport to="body">
      <Transition name="admin-search-overlay">
        <div
          v-if="visible"
          class="zf-scrim fixed inset-0 z-modal flex items-start justify-center px-4 pb-8 pt-24"
          @mousedown.self="close"
        >
          <div
            class="flex max-h-full w-full max-w-screen-sm flex-col overflow-hidden rounded-zf-lg border border-zf-edge bg-surface shadow-zf-modal"
            role="dialog"
            aria-modal="true"
            aria-label="搜索后台功能"
          >
            <div class="flex items-center gap-3 border-b border-border-light px-4 py-3">
              <i-heroicons-magnifying-glass
                class="h-5 w-5 shrink-0 text-secondary"
                aria-hidden="true"
              />
              <input
                ref="inputRef"
                v-model="keyword"
                type="search"
                class="min-w-0 flex-1 bg-transparent text-base text-primary outline-none placeholder:text-placeholder"
                :placeholder="isMobile ? '搜索页面或设置项' : '搜索页面、设置项或分区，支持拼音'"
                autocomplete="off"
                data-testid="admin-command-search-input"
                @keydown.down.prevent="moveSelection(1)"
                @keydown.up.prevent="moveSelection(-1)"
                @keydown.enter.prevent="selectActive"
              />
              <button
                type="button"
                class="zf-icon-btn zf-icon-btn--md shrink-0"
                aria-label="关闭搜索"
                @click="close"
              >
                <i-heroicons-x-mark class="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div
              v-if="hasKeyword"
              ref="resultsRef"
              class="zf-scrollbar min-h-24 flex-1 overflow-y-auto p-2"
            >
              <button
                v-for="(target, index) in filteredTargets"
                :key="target.id"
                type="button"
                :data-result-index="index"
                :class="[
                  'flex w-full items-center gap-3 rounded-zf-md px-3 py-2.5 text-left transition-colors duration-150',
                  index === activeIndex ? 'bg-zp/10' : 'hover:bg-zf-hover',
                ]"
                @mousemove="activeIndex = index"
                @click="selectTarget(target)"
              >
                <span class="zf-icon-tile zf-icon-tile--sm">
                  <i-heroicons-rectangle-stack
                    v-if="target.type === 'tab'"
                    class="h-4 w-4"
                    aria-hidden="true"
                  />
                  <i-heroicons-bars-3-center-left
                    v-else-if="target.type === 'section'"
                    class="h-4 w-4"
                    aria-hidden="true"
                  />
                  <i-heroicons-adjustments-horizontal
                    v-else-if="target.type === 'field'"
                    class="h-4 w-4"
                    aria-hidden="true"
                  />
                  <i-heroicons-document-text v-else class="h-4 w-4" aria-hidden="true" />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-sm font-medium text-primary">{{
                    target.title
                  }}</span>
                  <span class="block truncate text-xs text-placeholder">
                    {{ buildBreadcrumb(target) }}
                  </span>
                </span>
                <span class="shrink-0 text-xs text-placeholder">{{ typeLabels[target.type] }}</span>
              </button>

              <p
                v-if="hiddenResultCount > 0"
                class="px-3 pb-1 pt-2 text-center text-xs text-placeholder"
                data-testid="admin-command-search-more"
              >
                还有 {{ hiddenResultCount }} 条结果，输入更多关键词缩小范围
              </p>

              <ZEmptyState
                v-if="filteredTargets.length === 0"
                illustration="search"
                label="未找到相关后台功能"
                description="试试页面、设置项、Tab 名称或拼音首字母"
                compact
              />
            </div>

            <div
              v-else-if="history.length > 0"
              class="zf-scrollbar min-h-24 flex-1 overflow-y-auto p-2"
            >
              <div class="mb-1 flex items-center justify-between px-2">
                <span class="text-xs font-medium text-secondary">最近搜索</span>
                <button
                  type="button"
                  class="rounded-zf-sm px-1.5 py-0.5 text-xs text-placeholder transition-colors hover:bg-zf-hover hover:text-secondary"
                  @click="clearHistory"
                >
                  清除
                </button>
              </div>
              <div class="space-y-0.5">
                <div
                  v-for="item in history"
                  :key="item"
                  class="group flex items-center gap-1 rounded-zf-md pr-3 transition-colors hover:bg-zf-hover"
                >
                  <button
                    type="button"
                    class="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-zf-md border-0 bg-transparent py-2.5 pl-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
                    @click="useHistoryItem(item)"
                  >
                    <i-heroicons-clock
                      class="h-4 w-4 shrink-0 text-placeholder"
                      aria-hidden="true"
                    />
                    <span class="min-w-0 flex-1 truncate text-sm text-regular">{{ item }}</span>
                  </button>
                  <button
                    type="button"
                    class="zf-icon-btn zf-icon-btn--md shrink-0 group-focus-within:!opacity-100 group-hover:!opacity-100 [@media(hover:hover)_and_(pointer:fine)]:opacity-0"
                    :aria-label="`删除搜索历史：${item}`"
                    @click.stop="removeHistory(item)"
                  >
                    <i-heroicons-x-mark class="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            <div v-else class="min-h-24 px-4 py-10 text-center text-sm text-placeholder">
              输入关键词开始搜索
            </div>

            <div
              class="hidden items-center gap-4 border-t border-border-light bg-zf-tile px-4 py-2 text-xs text-secondary md:flex"
            >
              <span>↑↓ 选择</span>
              <span>Enter 跳转</span><span>Esc 关闭</span>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import type { Ref } from 'vue'
import { useEventBus } from '@vueuse/core'
import { isNavigationFailure, NavigationFailureType, useRoute, useRouter } from 'vue-router'
import ArrowUturnLeftIcon from '~icons/heroicons/arrow-uturn-left'
import AdminLocateHint from '~/components/admin/shared/AdminLocateHint.vue'
import useAdminLocate from '~/composables/admin/useAdminLocate'
import { createSearchTargetResolver } from '~/composables/admin/layout/admin-search-target'
import { isMobile } from '~/utils/models/window'
import ZEmptyState from '~/components/ZEmptyState.vue'
import { useModalLayerRegistration } from '~/composables/useModalLayer'
import { useDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import type { AdminSearchPinyin, AdminSearchTarget } from '~/composables/admin/layout/admin-search'
import {
  adminSearchSelection,
  buildAdminSearchTargets,
  loadAdminSearchPinyin,
  prepareAdminSearchTargets,
  searchAdminTargets,
} from '~/composables/admin/layout/admin-search'
import useAdminSearchHistory from '~/composables/admin/layout/useAdminSearchHistory'

interface AdminMenuGroup {
  title: string
  items: Array<{ name: string; href: string }>
}

const props = defineProps<{
  menuGroups: AdminMenuGroup[]
}>()

const router = useRouter()
const route = useRoute()
const scrollContainer = inject<Ref<HTMLElement | null>>('adminScrollContainerRef', ref(null))
const { locate, hint, clear: clearLocation } = useAdminLocate(scrollContainer)
const { emit: emitSearchSelection } = useEventBus(adminSearchSelection)
watch(() => route.fullPath, clearLocation)

const visible = ref(false)
const keyword = ref('')
const activeIndex = ref(0)
const inputRef = ref<HTMLInputElement>()
const resultsRef = ref<HTMLElement>()
const { history, addHistory, removeHistory, clearHistory } = useAdminSearchHistory()

const typeLabels: Record<AdminSearchTarget['type'], string> = {
  page: '页面',
  tab: 'Tab',
  section: '区块',
  field: '设置项',
}

const buildBreadcrumb = (target: AdminSearchTarget) =>
  [target.group, target.parent, target.context].filter(Boolean).join(' / ')

const targets = computed(() => buildAdminSearchTargets(props.menuGroups))
const preparedTargets = computed(() => prepareAdminSearchTargets(targets.value))
const hasKeyword = computed(() => keyword.value.trim().length > 0)
const pinyinTitles = shallowRef<Map<string, AdminSearchPinyin>>()
let pinyinRequested = false

const requestPinyinTitles = () => {
  if (pinyinRequested) return
  pinyinRequested = true
  loadAdminSearchPinyin([...new Set(targets.value.map((target) => target.title))])
    .then((titles) => {
      pinyinTitles.value = titles
    })
    .catch((error) => {
      pinyinRequested = false
      console.warn('[admin-search] 拼音模块加载失败，本次仅按原文匹配', error)
    })
}

watch(keyword, (value) => {
  if (/[a-z]/i.test(value)) requestPinyinTitles()
})

const searchResult = computed(() =>
  searchAdminTargets(preparedTargets.value, keyword.value, pinyinTitles.value)
)
const filteredTargets = computed(() => searchResult.value.items)
const hiddenResultCount = computed(() => searchResult.value.total - filteredTargets.value.length)

let selectedId = ''
let resultScrollTop = 0

const open = () => {
  selectedId = ''
  clearLocation()
  visible.value = true
  keyword.value = ''
  activeIndex.value = 0
  nextTick(() => inputRef.value?.focus())
}

const close = () => {
  visible.value = false
}

useModalLayerRegistration(visible, { source: 'command-search', onEscape: close })

useDialogBackClose({
  visible: () => visible.value,
  close,
})

const selectTarget = async (target: AdminSearchTarget) => {
  selectedId = target.id
  resultScrollTop = resultsRef.value?.scrollTop ?? 0
  addHistory(keyword.value)
  close()

  const query = target.tab ? { tab: target.tab } : {}
  const failure = await router.push({ path: target.path, query })
  if (failure && !isNavigationFailure(failure, NavigationFailureType.duplicated)) return
  if (visible.value || selectedId !== target.id || route.path !== target.path) return

  if (target.type !== 'page') emitSearchSelection(target)
  const root = scrollContainer.value
  if (root) locate(createSearchTargetResolver(root, target))
}

const returnToSearch = async () => {
  clearLocation()
  visible.value = true
  activeIndex.value = Math.max(
    0,
    filteredTargets.value.findIndex((item) => item.id === selectedId)
  )
  await nextTick()
  inputRef.value?.focus({ preventScroll: true })
  if (resultsRef.value) resultsRef.value.scrollTop = resultScrollTop
  scrollToActiveResult()
}

const useHistoryItem = (item: string) => {
  keyword.value = item
  nextTick(() => inputRef.value?.focus())
}

const selectActive = () => {
  const target = filteredTargets.value[activeIndex.value]
  if (target) selectTarget(target)
}

const moveSelection = (offset: number) => {
  const length = filteredTargets.value.length
  if (!length) return
  activeIndex.value = (activeIndex.value + offset + length) % length
  nextTick(scrollToActiveResult)
}

const scrollToActiveResult = () => {
  resultsRef.value
    ?.querySelector<HTMLElement>(`[data-result-index="${activeIndex.value}"]`)
    ?.scrollIntoView({ block: 'nearest' })
}

const handleShortcut = (event: KeyboardEvent) => {
  if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return
  const target = event.target as HTMLElement | null
  if (
    target?.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName || '')
  ) {
    return
  }
  event.preventDefault()
  visible.value ? close() : open()
}

watch(filteredTargets, () => {
  activeIndex.value = 0
})

onMounted(() => window.addEventListener('keydown', handleShortcut))
onUnmounted(() => window.removeEventListener('keydown', handleShortcut))
</script>

<style scoped>
.admin-search-overlay-enter-active,
.admin-search-overlay-leave-active {
  transition: opacity 0.2s ease;
}

.admin-search-overlay-enter-from,
.admin-search-overlay-leave-to {
  opacity: 0;
}
</style>
