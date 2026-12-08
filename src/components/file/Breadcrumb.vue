<template>
  <nav
    ref="rootRef"
    class="zf-bc"
    :class="[`zf-bc--${size}`, { 'zf-bc--siblings': siblingsEnabled }]"
    aria-label="面包屑导航"
    :style="rootStyle"
  >
    <ol v-if="measurable" ref="ghostRef" class="zf-bc__row zf-bc__ghost" aria-hidden="true">
      <li
        v-for="(item, index) in items"
        :key="`ghost-${index}`"
        class="zf-bc__cell"
        data-role="item"
      >
        <i-heroicons-chevron-right-solid v-if="index > 0" class="zf-bc__sep" />
        <span class="zf-bc__seg" :class="{ 'zf-bc__seg--current': index === lastIndex }">
          <i-heroicons-home-solid v-if="index === 0 && leadingIcon" class="zf-bc__seg-icon" />
          <span class="zf-bc__seg-text">{{ item.name }}</span>
        </span>
      </li>
      <li class="zf-bc__cell" data-role="ellipsis">
        <i-heroicons-chevron-right-solid class="zf-bc__sep" />
        <span class="zf-bc__seg zf-bc__seg--more">
          <i-heroicons-ellipsis-horizontal-solid class="zf-bc__more-icon" />
        </span>
      </li>
    </ol>

    <ol class="zf-bc__row" role="list">
      <li
        v-for="cell in cells"
        :key="cell.key"
        class="zf-bc__cell"
        :class="{
          'zf-bc__cell--shrink': cell.shrink,
          'zf-bc__cell--sibling': siblingsEnabled && cell.kind === 'item',
          'zf-bc__cell--sibling-open': openSiblingKey === cell.key,
        }"
      >
        <i-heroicons-chevron-right-solid v-if="cell.sep" class="zf-bc__sep" />

        <el-dropdown
          v-if="cell.kind === 'more'"
          trigger="click"
          placement="bottom-start"
          popper-class="zf-bc__popper"
        >
          <button
            type="button"
            class="zf-bc__seg zf-bc__seg--more"
            aria-haspopup="menu"
            aria-label="展开被折叠的路径"
            title="展开被折叠的路径"
          >
            <i-heroicons-ellipsis-horizontal-solid class="zf-bc__more-icon" />
          </button>
          <template #dropdown>
            <el-dropdown-menu class="zf-bc__menu">
              <el-dropdown-item
                v-for="(item, index) in collapsed"
                :key="`${item.href}-${index}`"
                class="zf-menu-option"
                @click="clickBreadcrumb(item)"
              >
                <span class="zf-bc__menu-text" :title="item.name">{{ item.name }}</span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>

        <template v-else>
          <a
            :href="cell.item.href"
            class="zf-bc__seg"
            :class="{
              'zf-bc__seg--current': cell.current,
              'zf-bc__seg--pending': cell.current && pendingCurrent,
            }"
            :title="cell.item.name"
            :aria-current="cell.current ? 'page' : undefined"
            @click="onSegmentClick(cell.item, $event)"
          >
            <i-heroicons-home-solid v-if="cell.leading && leadingIcon" class="zf-bc__seg-icon" />
            <span class="zf-bc__seg-text">{{ cell.item.name }}</span>
            <FileOpeningSpinner v-if="cell.current && pendingCurrent" class="zf-bc__pending" />
          </a>

          <el-dropdown
            v-if="siblingsEnabled"
            class="zf-bc__sibling-dropdown"
            :class="{ 'zf-bc__sibling-dropdown--open': openSiblingKey === cell.key }"
            trigger="click"
            placement="bottom-start"
            popper-class="zf-bc__popper"
            @visible-change="onSiblingMenuVisible($event, cell)"
          >
            <button
              type="button"
              class="zf-bc__caret"
              aria-haspopup="menu"
              :aria-label="`切换与「${cell.item.name}」同级的目录`"
              :title="`切换与「${cell.item.name}」同级的目录`"
              @click.stop
            >
              <i-heroicons-chevron-down-solid class="zf-bc__caret-icon" />
            </button>
            <template #dropdown>
              <el-dropdown-menu class="zf-bc__menu">
                <el-dropdown-item
                  v-if="siblingState(cell.key).loading"
                  class="zf-menu-option"
                  disabled
                >
                  <i-heroicons-arrow-path class="h-3.5 w-3.5 animate-spin text-placeholder" />
                  <span class="text-sm text-placeholder">正在加载同级目录</span>
                </el-dropdown-item>
                <el-dropdown-item
                  v-else-if="siblingState(cell.key).error"
                  class="zf-menu-option"
                  disabled
                >
                  <i-heroicons-exclamation-circle class="h-3.5 w-3.5 text-placeholder" />
                  <span class="text-sm text-placeholder">{{ siblingState(cell.key).error }}</span>
                </el-dropdown-item>
                <ZEmptyState
                  v-else-if="siblingState(cell.key).loaded && !siblingState(cell.key).items.length"
                  illustration="subfolder"
                  label="暂无同级目录"
                  compact
                  class="zf-bc__menu-empty"
                />
                <template v-else>
                  <el-dropdown-item
                    v-for="(sibling, index) in siblingState(cell.key).items"
                    :key="`${sibling.href}-${index}`"
                    class="zf-menu-option"
                    :disabled="isCurrentSibling(cell.item, sibling)"
                    @click="clickSibling(cell.item, sibling)"
                  >
                    <i-heroicons-folder class="h-3.5 w-3.5 flex-none text-placeholder" />
                    <span class="zf-bc__menu-text" :title="sibling.name">{{ sibling.name }}</span>
                    <i-heroicons-check
                      v-if="isCurrentSibling(cell.item, sibling)"
                      class="h-3.5 w-3.5 flex-none text-zp"
                    />
                  </el-dropdown-item>
                </template>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
      </li>

      <li v-if="hasStatusSlot" class="zf-bc__cell zf-bc__cell--shrink">
        <i-heroicons-chevron-right-solid v-if="cells.length" class="zf-bc__sep" />
        <div class="min-w-0 text-sm"><slot name="breadcrumb-item" /></div>
      </li>
    </ol>
    <div v-if="$slots.trailing" ref="trailingRef" class="zf-bc__trailing">
      <slot name="trailing" />
    </div>
  </nav>
</template>

<script setup lang="ts">
import { useResizeObserver } from '@vueuse/core'
import type { BreadcrumbItem } from '~/types/breadcrumb'
import FileOpeningSpinner from '~/components/file/view/FileOpeningSpinner.vue'

type BreadcrumbClickItem = Omit<BreadcrumbItem, 'disable'> & { disable: boolean }
type LoadSiblings = (_item: BreadcrumbItem, _index: number) => Promise<BreadcrumbItem[] | null>
type BreadcrumbSize = 'sm' | 'md' | 'lg'

interface SiblingState {
  loading: boolean
  loaded: boolean
  error: string
  items: BreadcrumbItem[]
}

const props = withDefaults(
  defineProps<{
    items?: BreadcrumbItem[]
    spacing?: number
    size?: BreadcrumbSize
    leadingIcon?: boolean
    loadSiblings?: LoadSiblings
    statusActive?: boolean
    pendingCurrent?: boolean
  }>(),
  {
    items: () => [],
    spacing: undefined,
    size: 'md',
    leadingIcon: false,
    loadSiblings: undefined,
    statusActive: false,
    pendingCurrent: false,
  }
)

const emit = defineEmits<{
  'breadcrumb-click': [item: BreadcrumbClickItem]
}>()

const slots = useSlots()
const toast = useToast()

const clickBreadcrumb = (item: BreadcrumbItem) =>
  emit('breadcrumb-click', { ...item, disable: Boolean(item.disable) })

const rootStyle = computed(() => {
  if (props.spacing === undefined) return undefined
  const spacing = Number(props.spacing)
  return { '--bc-gap': `${Number.isFinite(spacing) && spacing >= 0 ? spacing : 8}px` }
})

const lastIndex = computed(() => props.items.length - 1)
const hasStatusSlot = computed(() => props.statusActive && !!slots['breadcrumb-item'])
const measurable = computed(() => !hasStatusSlot.value && props.items.length > 0)
const siblingsEnabled = computed(() => typeof props.loadSiblings === 'function')

const rootRef = ref<HTMLElement | null>(null)
const ghostRef = ref<HTMLElement | null>(null)

const trailingRef = ref<HTMLElement | null>(null)
const trailingWidth = ref(0)

useResizeObserver(trailingRef, ([entry]) => {
  trailingWidth.value = entry.target.getBoundingClientRect().width
})

const itemWidths = ref<number[]>([])
const moreWidth = ref(0)
const containerWidth = ref(0)

/** 隐藏容器测得的宽度为零，等 ResizeObserver 再测。 */
const measure = () => {
  const ghost = ghostRef.value
  if (!ghost) return

  const widths: number[] = []
  ghost.querySelectorAll<HTMLElement>('[data-role="item"]').forEach((el) => {
    widths.push(el.getBoundingClientRect().width)
  })
  if (!widths.length || widths.some((width) => width <= 0)) return

  itemWidths.value = widths
  const moreEl = ghost.querySelector<HTMLElement>('[data-role="ellipsis"]')
  moreWidth.value = moreEl ? moreEl.getBoundingClientRect().width : 0
}

const scheduleMeasure = async () => {
  await nextTick()
  measure()
}

const measured = computed(
  () => itemWidths.value.length === props.items.length && containerWidth.value > 0
)

const visibleFrom = computed(() => {
  const total = props.items.length
  if (total <= 1 || !measured.value) return 1

  const widths = itemWidths.value
  const sum = widths.reduce((acc, width) => acc + width, 0)
  const availableWidth = containerWidth.value - (trailingRef.value ? trailingWidth.value : 0)
  if (sum <= availableWidth) return 1

  let used = widths[0] + moreWidth.value
  let from = total
  for (let i = total - 1; i >= 1; i--) {
    if (used + widths[i] > availableWidth) break
    used += widths[i]
    from = i
  }
  return from
})

const collapsed = computed(() =>
  visibleFrom.value <= 1 ? [] : props.items.slice(1, visibleFrom.value)
)

interface Cell {
  key: string
  index: number
  kind: 'item' | 'more'
  item: BreadcrumbItem
  sep: boolean
  leading: boolean
  current: boolean
  shrink: boolean
}

const EMPTY_ITEM: BreadcrumbItem = { name: '', href: '' }

const buildCell = (item: BreadcrumbItem, index: number): Cell => ({
  key: `item-${index}`,
  index,
  kind: 'item',
  item,
  sep: index > 0,
  leading: index === 0,
  current: index === lastIndex.value,
  shrink: index === lastIndex.value,
})

const cells = computed<Cell[]>(() => {
  const total = props.items.length
  if (!total) return []
  if (hasStatusSlot.value) return [buildCell(props.items[0], 0)]

  const list: Cell[] = [buildCell(props.items[0], 0)]
  if (collapsed.value.length) {
    list.push({
      key: 'more',
      index: -1,
      kind: 'more',
      item: EMPTY_ITEM,
      sep: true,
      leading: false,
      current: false,
      shrink: false,
    })
  }
  for (let i = visibleFrom.value; i < total; i++) {
    list.push(buildCell(props.items[i], i))
  }
  return list
})

const isModifiedClick = (event: MouseEvent) =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button === 1

const onSegmentClick = (item: BreadcrumbItem, event: MouseEvent) => {
  if (isModifiedClick(event)) return
  event.preventDefault()
  event.stopPropagation()
  clickBreadcrumb(item)
}

const siblingStates = reactive<Record<string, SiblingState>>({})
const openSiblingKey = ref<string | null>(null)
const EMPTY_SIBLING_STATE: Readonly<SiblingState> = {
  loading: false,
  loaded: false,
  error: '',
  items: [],
}

const siblingState = (key: string): Readonly<SiblingState> =>
  siblingStates[key] ?? EMPTY_SIBLING_STATE

const ensureSiblingState = (key: string): SiblingState => {
  if (!siblingStates[key]) {
    siblingStates[key] = { loading: false, loaded: false, error: '', items: [] }
  }
  return siblingStates[key]
}

const resetSiblingStates = () => {
  openSiblingKey.value = null
  Object.keys(siblingStates).forEach((key) => delete siblingStates[key])
}

const onSiblingMenuVisible = async (visible: boolean, cell: Cell) => {
  if (!visible) {
    if (openSiblingKey.value === cell.key) openSiblingKey.value = null
    return
  }

  openSiblingKey.value = cell.key
  if (!props.loadSiblings) return

  const state = ensureSiblingState(cell.key)
  if (state.loading || state.loaded) return

  state.loading = true
  state.error = ''
  try {
    const items = await props.loadSiblings(cell.item, cell.index)
    if (items === null) return
    state.items = items
    state.loaded = true
  } catch (error) {
    console.error('[面包屑] 加载同级目录失败', {
      item: cell.item,
      error,
    })
    state.error = '同级目录加载失败，请关闭后重试'
    toast.error('同级目录加载失败')
  } finally {
    state.loading = false
  }
}

const isCurrentSibling = (item: BreadcrumbItem, sibling: BreadcrumbItem) =>
  sibling.disable === true || sibling.href === item.href

const clickSibling = (item: BreadcrumbItem, sibling: BreadcrumbItem) => {
  if (isCurrentSibling(item, sibling)) return
  clickBreadcrumb(sibling)
}

useResizeObserver(rootRef, (entries) => {
  const width = entries[0]?.contentRect.width ?? 0
  containerWidth.value = width
  if (width > 0 && itemWidths.value.length !== props.items.length) scheduleMeasure()
})

watch(
  () => [props.items, props.spacing, props.size, props.leadingIcon],
  () => {
    itemWidths.value = []
    resetSiblingStates()
    scheduleMeasure()
  }
)

watch(() => props.loadSiblings, resetSiblingStates)

onMounted(() => {
  scheduleMeasure()
  document.fonts?.ready.then(() => measure())
})
</script>

<style scoped lang="scss">
.zf-bc {
  @apply relative flex w-full min-w-0 items-center;

  --bc-gap: 8px;
  --bc-font: 13px;
  --bc-icon: 12px;
  --bc-pad-x: 5px;
  --bc-h: 26px;
  --bc-hover-spread: 2px;
}

.zf-bc--sm {
  --bc-gap: 5px;
  --bc-font: 12px;
  --bc-icon: 10px;
  --bc-pad-x: 3px;
  --bc-h: 22px;
  --bc-hover-spread: 1px;
}

.zf-bc--md {
  --bc-gap: 7px;
}

.zf-bc--lg {
  --bc-gap: 9px;
  --bc-font: 14px;
  --bc-icon: 14px;
  --bc-pad-x: 7px;
  --bc-h: 30px;
}

.zf-bc__row {
  @apply flex min-w-0 items-center;
  margin-left: calc(var(--bc-pad-x) * -1);
}

.zf-bc__trailing {
  @apply flex max-w-[50%] shrink-0 items-center;
}

.zf-bc__ghost {
  @apply pointer-events-none invisible absolute left-0 top-0 w-full overflow-hidden;
}

.zf-bc__cell {
  @apply relative flex flex-none items-center;
}

.zf-bc__cell--shrink {
  @apply min-w-0 shrink;
}

.zf-bc__sep {
  @apply flex-none text-placeholder transition-opacity;
  width: var(--bc-icon);
  height: var(--bc-icon);
  margin-inline: var(--bc-gap);
  opacity: 0.55;
}

.zf-bc__seg {
  @apply flex min-w-0 cursor-pointer items-center gap-1 rounded-full font-medium text-secondary no-underline transition-[color,background-color,box-shadow];
  height: var(--bc-h);
  padding-inline: var(--bc-pad-x);
  font-size: var(--bc-font);
  line-height: 1;
  white-space: nowrap;

  &:hover {
    @apply bg-zf-hover text-primary;
    box-shadow: 0 0 0 var(--bc-hover-spread) var(--zf-hover-bg);
  }

  &:focus-visible {
    outline: 2px solid rgb(var(--zfile-primary-rgb));
    outline-offset: 1px;
  }
}

.zf-bc__seg--current {
  @apply font-semibold text-primary;
}

.zf-bc__seg--pending {
  @apply font-normal text-secondary;
}

.zf-bc__pending {
  @apply flex-none;
  width: var(--bc-icon);
  height: var(--bc-icon);
}

.zf-bc__seg-text {
  @apply overflow-hidden text-ellipsis;
}

.zf-bc__seg-icon {
  @apply flex-none;
  width: calc(var(--bc-icon) + 2px);
  height: calc(var(--bc-icon) + 2px);
}

.zf-bc__seg--more {
  @apply text-placeholder;
  padding-inline: calc(var(--bc-pad-x) - 1px);
}

.zf-bc__more-icon {
  width: calc(var(--bc-icon) + 4px);
  height: calc(var(--bc-icon) + 4px);
}

.zf-bc__sibling-dropdown {
  @apply absolute z-10 flex items-center justify-center opacity-0 transition-opacity;
  right: calc(0px - var(--bc-gap) - var(--bc-icon) - 3px);
  width: calc(var(--bc-icon) + 6px);
  height: var(--bc-h);

  &::before {
    position: absolute;
    top: 0;
    right: 100%;
    width: var(--bc-gap);
    height: 100%;
    content: '';
  }

  &:hover,
  &:has(.zf-bc__caret:focus-visible),
  &.zf-bc__sibling-dropdown--open {
    opacity: 1;
  }
}

.zf-bc__caret {
  @apply flex h-full w-full cursor-pointer items-center justify-center rounded-zf-sm text-placeholder;

  &:hover,
  &:focus-visible {
    @apply text-primary outline-none;
  }
}

.zf-bc__caret-icon {
  width: calc(var(--bc-icon) - 2px);
  height: calc(var(--bc-icon) - 2px);
}

.zf-bc--siblings {
  padding-right: calc(var(--bc-gap) + var(--bc-icon) + 3px);

  &:has(.zf-bc__trailing:not(:empty)) {
    padding-right: 0;

    .zf-bc__trailing {
      padding-inline-start: calc(var(--bc-gap) + var(--bc-icon) + 3px);
    }

    .zf-bc__cell--sibling:last-child .zf-bc__sibling-dropdown {
      opacity: 0.65;
    }
  }

  .zf-bc__cell--sibling:hover .zf-bc__sibling-dropdown {
    opacity: 0.6;
  }

  .zf-bc__cell--sibling:hover + .zf-bc__cell .zf-bc__sep,
  .zf-bc__cell--sibling:has(.zf-bc__caret:focus-visible) + .zf-bc__cell .zf-bc__sep,
  .zf-bc__cell--sibling-open + .zf-bc__cell .zf-bc__sep {
    opacity: 0;
  }
}

@media (hover: none) {
  .zf-bc--siblings {
    .zf-bc__sibling-dropdown {
      opacity: 0.65;
    }

    .zf-bc__cell--sibling + .zf-bc__cell .zf-bc__sep {
      opacity: 0;
    }
  }
}
</style>

<style>
.zf-bc__menu {
  @apply p-1.5;
  max-height: 264px;
  overflow-y: auto;
}

.el-dropdown-menu.zf-bc__menu .zf-bc__menu-empty {
  @apply px-6 py-4;
}

.zf-bc__menu-text {
  @apply block max-w-72 flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-sm font-medium text-regular;
}
</style>
