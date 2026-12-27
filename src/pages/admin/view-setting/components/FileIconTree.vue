<template>
  <aside
    class="flex min-h-0 min-w-0 flex-col"
    :class="wide ? 'pl-2' : 'px-3'"
    aria-label="图标分类"
  >
    <div
      class="zf-icon-filters flex shrink-0 items-center gap-1 border-b border-border-light py-2"
      :class="{ 'pl-1 pr-2': wide }"
    >
      <el-input
        v-model="search"
        clearable
        aria-label="搜索图标或后缀"
        placeholder="图标或后缀"
        class="min-w-0 flex-1"
        :prefix-icon="SearchIcon"
      />
      <el-dropdown trigger="click" placement="bottom-end" @command="category = $event">
        <button
          type="button"
          class="zf-btn-action flex h-8 items-center gap-1 rounded-zf-md px-2 text-xs font-medium"
          :class="category === '全部' ? 'text-regular hover:bg-zf-hover' : 'bg-zp/10 text-zp'"
          :aria-label="'筛选图标，当前为' + category"
        >
          {{ category }}
          <i-heroicons-chevron-down class="size-3" aria-hidden="true" />
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item v-for="item in categories" :key="item" :command="item">
              <span
                class="flex min-w-28 items-center justify-between gap-3"
                :class="{ 'text-zp': category === item }"
              >
                {{ item === '仅自定义' ? item + ' (' + count + ')' : item }}
                <i-heroicons-check v-if="category === item" class="size-4" aria-hidden="true" />
              </span>
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
      <el-tooltip v-if="toggleable.length" :content="toggleLabel" placement="top">
        <button
          type="button"
          class="zf-icon-btn zf-icon-btn--md shrink-0 text-secondary"
          :aria-label="toggleLabel"
          @click="toggleAll"
        >
          <i-lucide-chevrons-down-up v-if="allOpen" class="size-4" aria-hidden="true" />
          <i-lucide-chevrons-up-down v-else class="size-4" aria-hidden="true" />
        </button>
      </el-tooltip>
    </div>
    <div
      ref="tree"
      class="min-h-0 space-y-0.5 py-2"
      :class="{ 'overflow-y-auto overscroll-contain pr-1': wide }"
    >
      <template v-for="{ parent, items, open, forced } in rows" :key="parent.key">
        <div
          v-for="row in open ? [parent, ...items] : [parent]"
          :key="row.group + ':' + row.key"
          class="flex items-center gap-1 rounded-zf-md pr-2"
          :class="[
            row.parent ? 'pl-5' : 'pl-1',
            current === row ? 'bg-zp/10 text-zp' : 'text-regular hover:bg-zf-hover',
          ]"
        >
          <button
            v-if="!row.parent && items.length && !forced"
            type="button"
            class="zf-icon-btn zf-icon-btn--sm shrink-0"
            :aria-label="(open ? '收起' : '展开') + row.title"
            :aria-expanded="open"
            @click="toggle(row.key)"
          >
            <i-heroicons-chevron-right
              class="size-4 transition-transform"
              :class="{ 'rotate-90': open }"
            />
          </button>
          <span v-else class="w-6 shrink-0" />
          <button
            type="button"
            class="zf-btn-action flex h-10 min-w-0 flex-1 scroll-my-12 items-center gap-2 rounded-zf-sm text-left text-sm font-medium"
            :aria-label="'编辑' + row.title"
            :aria-current="current === row ? 'true' : undefined"
            :aria-description="
              row.implicit || row.rule?.inherit ? '跟随上级「' + parent.title + '」' : undefined
            "
            @click="emit('edit', row)"
          >
            <FileIconImage
              class="size-6 shrink-0"
              :name="row.target.name"
              :preview="{ rule: row.target.rule, dark: isDark }"
            />
            <span class="truncate" :title="row.title">{{ row.title }}</span>
            <i-heroicons-exclamation-circle
              v-if="drafts.invalid.has(iconRowId(row))"
              aria-label="SVG 需要修正"
              class="size-4 shrink-0 text-danger"
            />
            <span v-else-if="row.rule" class="status-dot-sm shrink-0 bg-zp" title="自定义"></span>
            <span
              v-if="row.implicit || row.rule?.inherit"
              :title="'跟随上级「' + parent.title + '」'"
              class="shrink-0 text-secondary"
            >
              <i-lucide-corner-left-up class="size-3.5" aria-hidden="true" />
            </span>
            <span
              v-else-if="!row.parent && items.length"
              class="text-xs font-normal text-secondary"
              >{{ items.length }}</span
            >
          </button>
          <el-popover
            v-if="row.group === 'icons' && row.key === 'mount'"
            trigger="click"
            placement="top-start"
            :width="280"
          >
            <template #reference>
              <button
                type="button"
                class="zf-icon-btn zf-icon-btn--sm text-secondary"
                aria-label="查看挂载目录说明"
              >
                <i-heroicons-information-circle class="size-4" />
              </button>
            </template>
            <div class="space-y-2 text-sm leading-6 text-regular">
              <p>
                为存储源设置挂载路径后，前台用此图标标记入口。例如挂载到
                <code class="code font-mono">/影视/电影</code>，<code class="code font-mono"
                  >电影</code
                >
                就是挂载目录。
              </p>
              <p class="text-xs leading-5 text-secondary">
                存储源管理 → 添加或编辑存储源 → 基本信息 → 挂载路径
              </p>
            </div>
          </el-popover>
          <span class="shrink-0 text-xs tabular-nums text-secondary">{{ sizeOf([row]) }}</span>
        </div>
      </template>
      <div v-if="!rows.length" class="py-10 text-center text-sm text-secondary">没有匹配的图标</div>
    </div>
  </aside>
</template>
<script setup lang="ts">
import { useIconDrafts, iconRowId } from '../file-icon-drafts'
import SearchIcon from '~icons/heroicons/magnifying-glass'
import FileIconImage from './FileIconImage.vue'
import useDarks from '~/composables/useDarks'
import { filterIconGroups, type IconRow, type iconGroups } from '../file-icon-catalog'

const drafts = useIconDrafts()
const props = defineProps<{
  wide: boolean
  current: IconRow
  groups: ReturnType<typeof iconGroups>
  count: number
  sizeOf: (rows: IconRow[]) => string
}>()
const emit = defineEmits<{ edit: [row: IconRow] }>()
const { isDark } = useDarks()
const tree = useTemplateRef('tree')
const categories = ['全部', '基础', '文档', '多媒体', '代码', '其他', '后缀规则', '仅自定义']
const category = ref('全部')
const search = ref('')
const expanded = ref(new Set(['office']))
const rows = computed(() =>
  filterIconGroups(
    props.groups,
    category.value === '仅自定义' ? '全部' : category.value,
    search.value,
    category.value === '仅自定义',
    expanded.value
  )
)
const toggleable = computed(() => rows.value.filter((group) => group.items.length && !group.forced))
const allOpen = computed(() => toggleable.value.every((group) => group.open))
const toggleLabel = computed(() => (allOpen.value ? '全部收起' : '全部展开'))
function toggle(key: string) {
  if (expanded.value.has(key)) expanded.value.delete(key)
  else expanded.value.add(key)
}
function toggleAll() {
  const close = allOpen.value
  for (const { parent } of toggleable.value) {
    if (close) expanded.value.delete(parent.key)
    else expanded.value.add(parent.key)
  }
}

async function reveal(parent?: string) {
  if (parent) expanded.value.add(parent)
  await nextTick()
  const selected = () => tree.value?.querySelector('[aria-current=true]')
  if (!selected() && (search.value || category.value !== '全部')) {
    category.value = '全部'
    search.value = ''
    await nextTick()
  }
  selected()?.scrollIntoView({ block: 'nearest' })
}
defineExpose({ reveal })
</script>
<style scoped>
.zf-icon-filters :deep(input::placeholder) {
  @apply text-regular;
}
@media (max-width: 639px) {
  .zf-icon-filters :deep(input) {
    @apply text-base;
  }
  .zf-icon-filters :deep(input::placeholder) {
    @apply text-sm;
  }
}
</style>
