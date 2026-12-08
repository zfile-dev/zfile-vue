<template>
  <ZDialog
    v-model="visible"
    close-on-click-modal
    title="快捷键说明"
    size="lg"
    top="5vh"
    :show-footer="false"
    destroy-on-close
    dialog-class="zf-shortcut-dialog zf-dialog-fill"
  >
    <template #header>
      <span class="min-w-0 truncate font-semibold" data-testid="shortcut-dialog-header"
        >快捷键说明</span
      >
    </template>

    <div
      class="zf-shortcut-dialog__content flex min-h-0 flex-1 flex-col"
      data-testid="shortcut-dialog"
    >
      <div
        class="flex min-h-0 flex-1 flex-col overflow-hidden rounded-zf-lg border border-border-light bg-surface md:flex-row"
      >
        <nav
          class="zf-shortcut-dialog__nav zf-scrollbar flex flex-none flex-wrap gap-1.5 border-b border-border-lighter px-4 py-3 md:block md:min-h-0 md:overflow-y-auto md:border-b-0 md:border-r md:px-3 md:py-6"
          aria-label="快捷键使用场景"
          data-testid="shortcut-scene-nav"
        >
          <div
            v-for="category in sceneCategories"
            :key="category.id"
            class="zf-shortcut-dialog__category contents md:block"
          >
            <p class="mb-2 hidden px-3 text-xs leading-5 text-secondary md:block">
              {{ category.label }}
            </p>
            <button
              v-for="group in category.groups"
              :key="group.id"
              type="button"
              :aria-current="group.active ? 'true' : undefined"
              aria-controls="zf-shortcut-panel"
              :data-testid="`shortcut-scene-${group.id}`"
              class="zf-shortcut-dialog__scene flex min-h-11 items-center gap-1.5 rounded-zf-md px-2 py-2 text-left text-xs outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zp md:min-h-9 md:w-full md:gap-2.5 md:px-3 md:py-1.5 md:text-sm"
              :class="
                group.active
                  ? 'bg-zp/10 font-medium text-zp'
                  : 'text-regular hover:bg-zf-hover hover:text-primary'
              "
              @click="activeScene = { categoryId: category.id, groupIndex: group.groupIndex }"
            >
              <span class="inline-flex shrink-0">
                <i-lucide-file-text v-if="group.icon === 'file-text'" class="h-4 w-4" />
                <i-lucide-image v-else-if="group.icon === 'image'" class="h-4 w-4" />
                <i-lucide-video v-else-if="group.icon === 'video'" class="h-4 w-4" />
                <i-lucide-music v-else-if="group.icon === 'music'" class="h-4 w-4" />
                <i-lucide-book-open v-else-if="group.icon === 'book'" class="h-4 w-4" />
                <i-lucide-code-2 v-else-if="group.icon === 'code'" class="h-4 w-4" />
              </span>
              <span>{{ group.title }}</span>
            </button>
          </div>
        </nav>

        <section
          id="zf-shortcut-panel"
          :key="activeSceneId"
          :aria-labelledby="activeSceneId"
          tabindex="0"
          class="zf-shortcut-dialog__panel zf-scrollbar min-h-0 min-w-0 flex-1 overflow-y-auto px-5 py-6 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zp md:px-8 md:py-7"
          data-testid="shortcut-active-scene"
          data-dialog-scroll
        >
          <h2 :id="activeSceneId" class="text-lg font-semibold leading-7 text-primary md:text-xl">
            {{ activeGroup.title }}
          </h2>
          <p v-if="activeGroup.hint" class="zf-shortcut-dialog__hint mt-2 text-secondary">
            {{ activeGroup.hint }}
          </p>
          <div
            class="mb-2 flex justify-between gap-4 border-b border-border-light px-2 py-2 text-xs leading-5 text-secondary md:px-3"
            :class="activeGroup.hint ? 'mt-6' : 'mt-5'"
            aria-hidden="true"
          >
            <span>操作</span>
            <span>按键 / 手势</span>
          </div>
          <div class="space-y-1">
            <div
              v-for="item in activeItems"
              :key="item.label"
              class="zf-shortcut-dialog__row flex min-h-10 items-center justify-between gap-3 rounded-zf-sm px-2 py-2 hover:bg-zf-hover md:gap-4 md:px-3"
              data-testid="shortcut-item"
            >
              <span class="min-w-0 text-sm leading-6 text-primary">
                {{ item.label
                }}<span v-if="item.qualifier" class="text-xs text-secondary">{{
                  item.qualifier
                }}</span>
              </span>
              <div
                class="zf-shortcut-dialog__keys flex shrink-0 flex-wrap items-center justify-end gap-1"
              >
                <template v-for="(key, keyIndex) in item.keys" :key="keyIndex">
                  <span
                    v-if="key === '+' && keyIndex > 0 && keyIndex < item.keys.length - 1"
                    class="px-0.5 text-xs text-secondary"
                    >+</span
                  >
                  <span v-else-if="key === '/'" class="px-0.5 text-xs text-secondary">/</span>
                  <span
                    v-else-if="/点击|拖动/.test(key)"
                    class="zf-shortcut-dialog__gesture whitespace-nowrap text-secondary"
                    >{{ key }}</span
                  >
                  <kbd v-else class="zf-shortcut-dialog__key">{{ key }}</kbd>
                </template>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  </ZDialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
})

const isMac = computed(() => {
  if (typeof navigator !== 'undefined') {
    return /macintosh|mac os x/i.test(navigator.userAgent)
  }
  return false
})

const ctrlKey = computed(() => (isMac.value ? '⌘' : 'Ctrl'))
const altKey = computed(() => (isMac.value ? '⌥' : 'Alt'))
const shiftKey = computed(() => (isMac.value ? '⇧' : 'Shift'))

const tabs = [
  { id: 'file', label: '文件' },
  { id: 'media', label: '媒体' },
  { id: 'doc', label: '阅读' },
] as const

const activeScene = ref<{ categoryId: (typeof tabs)[number]['id']; groupIndex: number }>({
  categoryId: 'file',
  groupIndex: 0,
})

const allShortcuts = computed(() => ({
  file: [
    {
      title: '文件列表',
      icon: 'file-text',
      hint: '仅在鼠标焦点在文件区且未打开对话框时生效。',
      items: [
        { label: '搜索文件', keys: [ctrlKey.value, '+', 'K'] },
        { label: '全选', keys: [ctrlKey.value, '+', 'A'] },
        { label: '复制文件名（仅文件）', keys: [ctrlKey.value, '+', 'C'] },
        { label: '复制完整路径', keys: [ctrlKey.value, '+', shiftKey.value, '+', 'C'] },
        { label: '打开 / 进入', keys: ['Enter'] },
        { label: '重命名', keys: ['F2'] },
        { label: '删除', keys: ['Delete'] },
        { label: '返回上一级', keys: ['Backspace'] },
        { label: '清空已选', keys: ['Esc', '/', '点击空白处'] },
      ],
    },
    {
      title: '选择交互',
      icon: 'file-text',
      items: [
        { label: '追加 / 取消选择', keys: [ctrlKey.value, '+', '点击'] },
        { label: '区间选择', keys: [shiftKey.value, '+', '点击'] },
        { label: '拖拽选择', keys: ['按住左键拖动'] },
        { label: '追加拖拽选择', keys: [altKey.value, '+', '按住左键拖动'] },
      ],
    },
  ],
  media: [
    {
      title: '图片预览',
      icon: 'image',
      hint: '在图片预览模式下生效。',
      items: [
        { label: '上一张 / 下一张', keys: ['←', '/', '→'] },
        { label: '放大', keys: ['+', '/', '='] },
        { label: '缩小', keys: ['-'] },
        { label: '适应屏幕', keys: ['0'] },
        { label: '全屏', keys: ['F'] },
        { label: '下载原图', keys: ['D'] },
        { label: '缩略图', keys: ['T'] },
        { label: '关闭', keys: ['Esc'] },
      ],
    },
    {
      title: '视频播放器',
      icon: 'video',
      hint: '在视频播放器聚焦时生效。',
      items: [
        { label: '播放 / 暂停', keys: ['Space'] },
        { label: '快退 5 秒', keys: ['←'] },
        { label: '快进 5 秒', keys: ['→'] },
        { label: '音量增加', keys: ['↑'] },
        { label: '音量减少', keys: ['↓'] },
        { label: '上一个视频', keys: ['['] },
        { label: '下一个视频', keys: [']'] },
        { label: '下载当前视频', keys: ['D'] },
        { label: '切换播放列表', keys: ['P'] },
        { label: '全屏 / 退出全屏', keys: ['Enter'] },
      ],
    },
    {
      title: '音频播放器',
      icon: 'music',
      hint: '在音频播放器聚焦时生效（先点击播放器区域），输入框聚焦时不触发。',
      items: [
        { label: '播放 / 暂停', keys: ['Space'] },
        { label: '快退 5 秒 / 快进 5 秒', keys: ['←', '/', '→'] },
        { label: '音量减小 / 增加', keys: ['↓', '/', '↑'] },
        { label: '上一首 / 下一首', keys: [altKey.value, '+', '←', '/', altKey.value, '+', '→'] },
        { label: '静音 / 取消静音', keys: ['M'] },
        { label: '切换歌词面板', keys: ['L'] },
        { label: '切换播放列表', keys: ['P'] },
        { label: '关闭播放器', keys: ['Esc'] },
      ],
    },
  ],
  doc: [
    {
      title: 'PDF 阅读器',
      icon: 'book',
      hint: '方向键翻页仅在单页模式下生效，滚动在全页模式下生效。',
      items: [
        { label: '上一页 / 下一页', keys: ['←', '/', '→'] },
        { label: '向上滚动', keys: ['↑'] },
        { label: '向下滚动', keys: ['↓'] },
        { label: '放大', keys: ['+', '/', '='] },
        { label: '缩小', keys: ['-'] },
      ],
    },
    {
      title: '代码编辑器',
      icon: 'code',
      items: [{ label: '保存文件', keys: [ctrlKey.value, '+', 'S'] }],
    },
  ],
}))

const sceneCategories = computed(() =>
  tabs.map((category) => ({
    ...category,
    groups: allShortcuts.value[category.id].map((group, groupIndex) => ({
      id: `${category.id}-${groupIndex}`,
      title: group.title,
      icon: group.icon,
      groupIndex,
      active:
        activeScene.value.categoryId === category.id && activeScene.value.groupIndex === groupIndex,
    })),
  }))
)

const activeSceneId = computed(
  () => `zf-shortcut-scene-${activeScene.value.categoryId}-${activeScene.value.groupIndex}`
)
const activeGroup = computed(
  () => allShortcuts.value[activeScene.value.categoryId][activeScene.value.groupIndex]
)
const activeItems = computed(() =>
  activeGroup.value.items.map((item) => ({
    ...item,
    label: item.label.replace('（仅文件）', ''),
    qualifier: item.label.includes('（仅文件）') ? '（仅文件）' : undefined,
  }))
)
</script>

<style scoped>
.zf-shortcut-dialog__content {
  --zf-shortcut-nav-width: 176px;
}

.zf-shortcut-dialog__scene {
  transition:
    background-color 140ms ease-out,
    color 140ms ease-out;
}

.zf-shortcut-dialog__hint,
.zf-shortcut-dialog__gesture {
  font-size: 13px;
  line-height: 22px;
}

.zf-shortcut-dialog__row {
  transition: background-color 100ms ease-out;
}

.zf-shortcut-dialog__keys {
  max-width: 60%;
}

.zf-shortcut-dialog__key {
  @apply inline-flex min-w-7 items-center justify-center whitespace-nowrap rounded-zf-sm border border-border bg-surface font-mono text-xs font-medium text-primary;
  height: 26px;
  padding: 0 7px;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 1px 0 rgb(var(--zf-border-rgb));
}

.zf-shortcut-dialog__panel {
  animation: zf-shortcut-scene-enter 120ms ease-out;
}

@keyframes zf-shortcut-scene-enter {
  from {
    opacity: 0.5;
  }
  to {
    opacity: 1;
  }
}

@media (min-width: 768px) {
  .zf-shortcut-dialog__nav {
    width: var(--zf-shortcut-nav-width);
  }

  .zf-shortcut-dialog__category + .zf-shortcut-dialog__category {
    margin-top: 16px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .zf-shortcut-dialog__scene,
  .zf-shortcut-dialog__row {
    transition: none;
  }

  .zf-shortcut-dialog__panel {
    animation: none;
  }
}
</style>
