<template>
  <section @dragover.capture="guardDrop" @drop.capture="guardDrop">
    <div class="zf-header-customize-zone__heading">
      <h3 class="font-semibold text-primary">{{ label }}</h3>
      <span class="text-xs text-placeholder">{{ description }} · {{ items.length }} 项</span>
    </div>
    <div
      :class="{
        'zf-header-customize-zone__header': zone === 'primary',
        'zf-header-customize-zone__header--single': zone === 'primary' && headerLayout === 'single',
      }"
    >
      <slot name="navigation" />
      <div :class="{ 'zf-header-customize-zone__context': zone === 'primary' }">
        <span v-if="zone === 'primary'" class="zf-header-customize-zone__path">
          <i-lucide-folder class="h-3.5 w-3.5" aria-hidden="true" />
          <span>面包屑</span>
        </span>
        <div
          class="zf-header-customize-zone__lane"
          :class="{
            'zf-header-customize-zone__lane--primary': zone === 'primary',
            'zf-header-customize-zone__lane--hidden': zone === 'hidden',
            'zf-header-customize-zone__lane--target': dropZone === zone,
            'zf-header-customize-zone__lane--blocked': !canPlaceHeaderAction(draggedKey, zone),
          }"
          @dragover.self.prevent="emit('mark', zone)"
          @drop.self.prevent="emit('dropMarked', zone)"
        >
          <div v-for="(item, index) in items" :key="item.key" class="flex shrink-0 items-center">
            <span
              class="zf-header-customize-zone__slot"
              :class="{
                'zf-header-customize-zone__slot--active':
                  dropZone === zone && dropBeforeKey === item.key,
              }"
              aria-hidden="true"
              @dragover.stop.prevent="emit('mark', zone, item.key)"
              @drop.stop.prevent="emit('drop', zone, item.key)"
            />
            <el-dropdown
              trigger="click"
              placement="bottom-start"
              :show-arrow="false"
              :popper-style="{
                width: '176px',
                padding: '4px',
                borderRadius: '8px',
                background: 'var(--el-bg-color)',
                borderColor: 'var(--el-border-color-light)',
                boxShadow: 'var(--el-box-shadow-light)',
              }"
              @visible-change="openKey = $event ? item.key : ''"
              @command="handleCommand(item.key, $event)"
            >
              <button
                type="button"
                class="zf-header-customize-zone__item"
                :class="{
                  'opacity-30': draggedKey === item.key,
                  'zf-header-customize-zone__item--open': openKey === item.key,
                }"
                :aria-label="`${item.label}，拖动或点击调整`"
                :data-testid="`header-customize-${item.key}`"
                draggable="true"
                @dragstart="emit('dragStart', item, $event)"
                @dragend="emit('dragEnd')"
                @dragover.stop.prevent="markItem(index, $event)"
                @drop.stop.prevent="emit('dropMarked', zone)"
              >
                <span
                  class="zf-header-customize-zone__command"
                  :class="{
                    'zf-header-customize-zone__command--button': item.presentation === 'button',
                  }"
                >
                  <component
                    :is="item.icon"
                    class="zf-header-customize-zone__item-icon"
                    aria-hidden="true"
                  />
                  <span v-if="item.presentation === 'button'">{{ item.label }}</span>
                </span>
                <span
                  v-if="item.presentation === 'icon'"
                  class="pointer-events-none whitespace-nowrap"
                  >{{ item.label }}</span
                >
              </button>
              <template #dropdown>
                <el-dropdown-menu class="zf-header-customize-zone__menu">
                  <el-dropdown-item
                    v-for="option in presentationOptions"
                    :key="option.value"
                    class="zf-header-customize-zone__menu-item"
                    :command="option.value"
                    role="menuitemradio"
                    :aria-checked="item.presentation === option.value"
                  >
                    <i-lucide-check
                      class="mr-2 h-3.5 w-3.5 text-zp"
                      :class="{ invisible: item.presentation !== option.value }"
                      aria-hidden="true"
                    />
                    {{ option.label }}
                  </el-dropdown-item>
                  <li role="separator" class="mx-1 my-1 border-t border-border-light" />
                  <el-dropdown-item
                    v-for="target in otherZones.filter((target) =>
                      canPlaceHeaderAction(item.key, target.value)
                    )"
                    :key="target.value"
                    class="zf-header-customize-zone__menu-item"
                    :command="target.value"
                    >移至{{ target.label }}</el-dropdown-item
                  >
                  <li role="separator" class="mx-1 my-1 border-t border-border-light" />
                  <el-dropdown-item
                    class="zf-header-customize-zone__menu-item"
                    command="previous"
                    :disabled="index === 0"
                    ><i-lucide-arrow-left
                      class="mr-2 h-3.5 w-3.5"
                      aria-hidden="true"
                    />向前移动</el-dropdown-item
                  >
                  <el-dropdown-item
                    class="zf-header-customize-zone__menu-item"
                    command="next"
                    :disabled="index === items.length - 1"
                    ><i-lucide-arrow-right
                      class="mr-2 h-3.5 w-3.5"
                      aria-hidden="true"
                    />向后移动</el-dropdown-item
                  >
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
          <span
            class="zf-header-customize-zone__slot"
            :class="{
              'zf-header-customize-zone__slot--active':
                dropZone === zone && dropBeforeKey === undefined,
            }"
            aria-hidden="true"
            @dragover.stop.prevent="emit('mark', zone)"
            @drop.stop.prevent="emit('drop', zone)"
          />
          <span
            v-if="!items.length"
            class="pointer-events-none flex flex-1 items-center justify-center gap-2 p-1 text-center text-xs text-placeholder"
            ><i-lucide-eye-off
              v-if="zone === 'hidden'"
              class="h-4 w-4 shrink-0"
              aria-hidden="true"
            />{{ emptyText }}</span
          >
        </div>
        <i-lucide-ellipsis
          v-if="showMore"
          class="zf-header-customize-zone__more ml-auto h-6 w-6 shrink-0 text-secondary"
          aria-hidden="true"
        />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { ActionCatalogItem } from '~/types/action-bar'
import { canPlaceHeaderAction } from '~/utils/header-actions'
import type {
  HeaderLayout,
  HeaderActionCatalogItem,
  HeaderActionPresentation,
  HeaderActionZone,
} from '~/types/header-action'

const props = defineProps<{
  headerLayout: HeaderLayout
  zone: HeaderActionZone
  label: string
  description: string
  emptyText: string
  showMore: boolean
  items: HeaderActionCatalogItem[]
  draggedKey: string
  dropZone: HeaderActionZone | null
  dropBeforeKey?: string
}>()
const emit = defineEmits<{
  dragStart: [_item: ActionCatalogItem, _event: DragEvent]
  dragEnd: []
  mark: [_zone: HeaderActionZone, _beforeKey?: string]
  drop: [_zone: HeaderActionZone, _beforeKey?: string]
  dropMarked: [_zone: HeaderActionZone]
  move: [_key: string, _zone: HeaderActionZone]
  reorder: [_key: string, _zone: HeaderActionZone, _direction: -1 | 1]
  presentation: [_key: string, _presentation: HeaderActionPresentation]
}>()
const openKey = ref('')
const presentationOptions = [
  { value: 'icon', label: '仅图标' },
  { value: 'button', label: '图标＋文字' },
]
const zones: { value: HeaderActionZone; label: string }[] = [
  { value: 'primary', label: '操作栏' },
  { value: 'more', label: '更多' },
  { value: 'hidden', label: '隐藏' },
]
const otherZones = computed(() => zones.filter((zone) => zone.value !== props.zone))
const guardDrop = (event: DragEvent) => {
  if (canPlaceHeaderAction(props.draggedKey, props.zone)) return
  event.preventDefault()
  event.stopPropagation()
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'none'
  emit('mark', props.zone)
}
const handleCommand = (key: string, command: string) => {
  if (command === 'icon' || command === 'button') emit('presentation', key, command)
  else if (command === 'previous' || command === 'next')
    emit('reorder', key, props.zone, command === 'previous' ? -1 : 1)
  else if (command === 'primary' || command === 'more' || command === 'hidden')
    emit('move', key, command)
}
const markItem = (index: number, event: DragEvent) => {
  const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect()
  emit(
    'mark',
    props.zone,
    props.items[event.clientX < bounds.left + bounds.width / 2 ? index : index + 1]?.key
  )
}
</script>

<style scoped>
.zf-header-customize-zone__heading {
  @apply mb-2 flex flex-wrap items-baseline gap-x-2.5;
  font-size: 13px;
}
.zf-header-customize-zone__header {
  @apply rounded-zf-md border border-border-light bg-surface;
}
.zf-header-customize-zone__context {
  @apply flex min-w-0 items-center gap-2 px-3;
  padding-block: 9px;
}
.zf-header-customize-zone__path {
  @apply hidden shrink-0 items-center gap-1 whitespace-nowrap text-xs text-placeholder md:flex;
}
.zf-header-customize-zone__lane {
  @apply flex min-w-0 flex-1 flex-wrap items-center rounded-zf-md border border-border-light bg-zf-tile p-2 transition-colors;
  min-height: 80px;
}
.zf-header-customize-zone__lane--primary {
  @apply rounded-zf-sm border-dashed bg-transparent;
}
.zf-header-customize-zone__lane--hidden {
  @apply border-dashed bg-transparent;
}
.zf-header-customize-zone__lane--target {
  @apply border-zp bg-zp/10;
}
.zf-header-customize-zone__lane--blocked {
  @apply cursor-not-allowed opacity-50;
}
.zf-header-customize-zone__item {
  @apply flex min-w-16 cursor-grab select-none flex-col items-center justify-center gap-1.5 rounded-zf-sm border border-transparent bg-transparent text-secondary outline-none hover:bg-surface hover:text-primary focus-visible:border-zp focus-visible:bg-zp/10;
  min-height: 64px;
  padding: 6px 4px;
  font-size: 12px;
}
.zf-header-customize-zone__item--open {
  @apply border-zp bg-zp/10 text-zp;
}
.zf-header-customize-zone__command {
  @apply pointer-events-none inline-flex items-center justify-center gap-1.5 whitespace-nowrap;
}
.zf-header-customize-zone__command--button {
  @apply h-8 rounded-zf-md border border-border bg-surface px-2 text-primary;
  font-size: 13px;
}
.zf-header-customize-zone__item-icon {
  @apply pointer-events-none shrink-0;
  width: 18px;
  height: 18px;
}
.zf-header-customize-zone__slot {
  @apply flex w-2 shrink-0 items-center justify-center rounded-zf-sm;
  height: 64px;
}
.zf-header-customize-zone__slot::after {
  content: '';
  @apply pointer-events-none h-12 rounded-full bg-zp opacity-0;
  width: 3px;
}
.zf-header-customize-zone__slot--active {
  @apply bg-zp/10;
}
.zf-header-customize-zone__slot--active::after {
  @apply opacity-100;
}
.zf-header-customize-zone__menu.el-dropdown-menu {
  @apply bg-transparent p-0;
}
.zf-header-customize-zone__menu-item.el-dropdown-menu__item {
  @apply rounded-zf-sm;
  padding: 7px 9px;
  font-size: 13px;
  line-height: 20px;
}
.zf-header-customize-zone__menu-item.el-dropdown-menu__item:not(.is-disabled) {
  @apply text-primary;
}
.zf-header-customize-zone__menu-item.el-dropdown-menu__item:not(.is-disabled):focus {
  @apply bg-zf-hover;
}
@media (min-width: 768px) {
  .zf-header-customize-zone__header--single {
    @apply grid items-center gap-2 p-3;
    grid-template-columns: auto auto minmax(0, 1fr) auto auto auto;
    grid-template-areas: 'identity path lane more search account';
  }
  .zf-header-customize-zone__header--single .zf-header-customize-zone__context {
    display: contents;
  }
  .zf-header-customize-zone__header--single .zf-header-customize-zone__path {
    grid-area: path;
  }
  .zf-header-customize-zone__header--single .zf-header-customize-zone__lane {
    grid-area: lane;
  }
  .zf-header-customize-zone__header--single .zf-header-customize-zone__more {
    grid-area: more;
  }
}
@media (max-width: 767px) {
  .zf-header-customize-zone__heading {
    @apply block;
  }
  .zf-header-customize-zone__heading > span {
    @apply mt-1 block;
  }
  .zf-header-customize-zone__context {
    @apply flex-wrap gap-1.5 p-2;
  }
  .zf-header-customize-zone__lane--primary {
    flex-basis: 100%;
  }
}
</style>
