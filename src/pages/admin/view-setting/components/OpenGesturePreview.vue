<template>
  <section class="rounded-zf-md border border-zf-edge bg-surface text-sm" aria-label="打开手势预览">
    <div
      class="flex min-h-10 items-center justify-between gap-2 border-b border-border-light px-3 py-2"
    >
      <h4 class="font-medium text-primary">打开手势预览</h4>
      <button
        v-if="opened"
        ref="back"
        type="button"
        class="text-xs text-zp focus-visible:outline-zp"
        @click="goBack"
      >
        返回列表
      </button>
    </div>
    <div v-if="opened" class="space-y-2 p-3">
      <strong class="text-primary">{{ opened.name }}</strong>
      <p class="text-xs text-secondary">
        {{ opened.kind === 'folder' ? '会议纪要.txt' : '本季度文件归档已完成。' }}
      </p>
    </div>
    <div v-else class="divide-y divide-border-light">
      <button
        v-for="item in examples"
        :key="item.kind"
        ref="items"
        :data-kind="item.kind"
        type="button"
        class="flex w-full touch-manipulation items-center gap-2 px-3 py-2 text-left hover:bg-zf-hover focus-visible:outline-zp"
        :class="{ 'bg-zp/5': selected === item.kind }"
        @click="tryOpen(item, $event)"
        @dblclick="open(item)"
      >
        <FileTypeIcon :name="item.icon" class="size-5 shrink-0" />
        <span class="flex-1">{{ item.name }}</span>
        <span class="text-xs text-secondary">{{
          mode(item) === 'click'
            ? mobile
              ? '轻点打开'
              : '单击打开'
            : mobile
              ? '轻点两次打开'
              : '双击打开'
        }}</span>
      </button>
    </div>
  </section>
</template>
<script setup lang="ts">
import FileTypeIcon from '~/components/FileTypeIcon.vue'

const props = defineProps<{ fileMode: string; folderMode: string; mobile?: boolean }>()
const examples = [
  { kind: 'folder', name: '公开文档', icon: 'file-type-folder' },
  { kind: 'file', name: '季度报告.pdf', icon: 'file-type-pdf' },
] as const
type Example = (typeof examples)[number]
const opened = ref<Example>()
const selected = ref<Example['kind']>()
const back = useTemplateRef('back')
const items = useTemplateRef<HTMLButtonElement[]>('items')
const mode = (item: Example) => (item.kind === 'folder' ? props.folderMode : props.fileMode)
let lastTapAt = 0
function open(item: Example) {
  opened.value = item
  lastTapAt = 0
  nextTick(() => back.value?.focus({ preventScroll: true }))
}
function tryOpen(item: Example, event: MouseEvent) {
  const now = performance.now()
  const isTouch = (event as PointerEvent).pointerType === 'touch'
  if (
    mode(item) === 'click' ||
    event.detail === 0 ||
    (isTouch && selected.value === item.kind && lastTapAt > 0 && now - lastTapAt <= 350)
  ) {
    open(item)
    return
  }
  selected.value = item.kind
  lastTapAt = isTouch ? now : 0
}
async function goBack() {
  const previous = opened.value
  opened.value = undefined
  await nextTick()
  items.value?.find((el) => el.dataset.kind === previous?.kind)?.focus({ preventScroll: true })
}
watch(
  () => [props.fileMode, props.folderMode],
  () => {
    opened.value = undefined
    selected.value = undefined
    lastTapAt = 0
  }
)
</script>
