<template>
  <nav
    aria-label="文档目录"
    class="flex h-full min-h-0 w-56 max-w-[85%] shrink-0 flex-col border-r border-border-light bg-surface"
  >
    <div class="flex h-12 shrink-0 items-center justify-between px-3">
      <span class="text-sm font-semibold text-primary">文档目录</span>
      <button
        ref="closeButton"
        type="button"
        class="zf-icon-btn zf-icon-btn--sm"
        aria-label="收起文档目录"
        @click="emit('close')"
      >
        <i-lucide-panel-left-close class="h-4 w-4" />
      </button>
    </div>
    <div ref="list" class="zf-scrollbar min-h-0 overflow-y-auto px-2 pb-3">
      <ZEmptyState v-if="!entries.length" label="此文档没有标题" compact />
      <button
        v-for="(entry, index) in entries"
        :key="index"
        type="button"
        class="block w-full break-words rounded-zf-sm py-1.5 pr-2 text-left text-sm leading-5 focus-visible:outline-zp"
        :class="
          active === index ? 'bg-zp/10 font-medium text-zp' : 'text-regular hover:bg-zf-hover'
        "
        :style="{ paddingInlineStart: `${0.5 + (entry.level - baseLevel) * 0.75}rem` }"
        :aria-current="active === index ? 'location' : undefined"
        @click="jump(index)"
      >
        {{ entry.title }}
      </button>
    </div>
  </nav>
</template>

<script setup lang="ts">
import ZEmptyState from '~/components/ZEmptyState.vue'

const props = defineProps<{ scrollRoot: HTMLElement }>()
const emit = defineEmits<{ close: []; navigate: [] }>()
const closeButton = ref<HTMLButtonElement>()
const list = ref<HTMLElement>()
const entries = shallowRef<{ title: string; level: number; target: HTMLElement }[]>([])
const baseLevel = computed(() =>
  entries.value.reduce((level, entry) => Math.min(level, entry.level), 6)
)
const active = ref(-1)
let jumpPosition: number | undefined

function updateActive() {
  const root = props.scrollRoot
  if (root.scrollTop === jumpPosition) return
  jumpPosition = undefined
  const top = root.getBoundingClientRect().top + 1
  let low = 0
  let high = entries.value.length
  while (low < high) {
    const mid = Math.floor((low + high) / 2)
    if (entries.value[mid].target.getBoundingClientRect().top <= top) low = mid + 1
    else high = mid
  }
  active.value = entries.value.length ? Math.max(0, low - 1) : -1
}

function refresh() {
  entries.value = Array.from(
    props.scrollRoot.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6'),
    (target) => ({
      target,
      title: target.textContent?.trim() ?? '',
      level: Number(target.tagName[1]),
    })
  ).filter((entry) => entry.title)
  jumpPosition = undefined
  updateActive()
}

function jump(index: number) {
  const root = props.scrollRoot
  root.scrollTop +=
    entries.value[index].target.getBoundingClientRect().top - root.getBoundingClientRect().top
  jumpPosition = root.scrollTop
  active.value = index
  emit('navigate')
}

watch(
  active,
  () => {
    const item = list.value?.querySelector<HTMLElement>('[aria-current="location"]')
    if (!item || !list.value) return
    const bounds = list.value.getBoundingClientRect()
    const row = item.getBoundingClientRect()
    if (row.top < bounds.top) list.value.scrollTop += row.top - bounds.top
    else if (row.bottom > bounds.bottom) list.value.scrollTop += row.bottom - bounds.bottom
  },
  { flush: 'post' }
)
useEventListener(() => props.scrollRoot, 'scroll', updateActive, { passive: true })
onMounted(refresh)
defineExpose({ refresh, focus: () => closeButton.value?.focus() })
</script>
