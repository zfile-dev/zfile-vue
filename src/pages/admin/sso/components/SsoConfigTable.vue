<template>
  <div class="min-w-0" :aria-busy="sorting">
    <div class="zf-sso-list__row zf-sso-list__head" aria-hidden="true">
      <span class="pl-8 max-sm:pl-7">登录方式</span><span class="max-sm:sr-only">快捷操作</span
      ><span class="text-center max-sm:col-start-3">登录页显示</span>
    </div>
    <div ref="listRef">
      <article
        v-for="(item, index) in items"
        :key="String(item.id)"
        class="zf-sso-list__row min-h-20 border-b border-border-light py-3"
        data-sso-sort-item
        :aria-label="item.name"
      >
        <div class="flex min-w-0 items-center gap-2 max-sm:gap-1">
          <button
            type="button"
            class="zf-admin-sso-config__grip"
            data-sso-sort-handle
            :disabled="items.length < 2"
            :data-sso-id="String(item.id)"
            :aria-label="`拖动调整 ${item.name} 的顺序，也可以用上下方向键`"
            title="拖动调整顺序"
            @keydown.up.prevent="moveByKeyboard(index, -1)"
            @keydown.down.prevent="moveByKeyboard(index, 1)"
          >
            <GripVerticalIcon class="h-4 w-4" aria-hidden="true" />
          </button>
          <div class="relative flex min-w-0 items-center gap-3 max-sm:gap-1.5">
            <span
              class="zf-admin-sso-config__logo"
              :class="
                logoTone[item.provider] ? ['zf-hue-tile', logoTone[item.provider]] : 'bg-zf-tile'
              "
            >
              <SsoProviderIcon v-if="item.icon" :icon="item.icon" :size="28" />
              <KeyIcon v-else class="h-6 w-6 text-placeholder" aria-hidden="true" />
            </span>
            <div class="flex min-w-0 items-center gap-1">
              <button
                type="button"
                class="min-w-0 break-words text-left text-base font-semibold text-primary after:absolute after:inset-0 after:rounded-zf-md focus-visible:outline-zp"
                :data-testid="`sso-row-${item.provider}`"
                @click="emit('edit', item)"
              >
                {{ item.name || '未命名登录方式' }}
              </button>
              <button
                type="button"
                class="zf-icon-btn zf-icon-btn--sm relative shrink-0 text-secondary"
                :aria-label="`编辑 ${item.name}`"
                @click="emit('edit', item)"
              >
                <PencilSquareIcon class="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
        <div
          class="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 max-sm:justify-end max-sm:gap-1"
        >
          <el-button
            v-if="item.identityConfigConfirmed === false"
            size="small"
            plain
            type="warning"
            :icon="ExclamationTriangleIcon"
            @click="emit('edit', item)"
          >
            确认<span class="max-sm:sr-only">身份字段</span>
          </el-button>
          <el-tooltip
            v-else
            :disabled="item.enabled"
            content="开启登录页显示后才能测试"
            placement="top"
          >
            <span>
              <el-button
                link
                type="primary"
                :icon="PlayIcon"
                class="max-sm:h-9 max-sm:w-9"
                title="测试授权"
                :disabled="!item.enabled || testingId != null"
                :loading="testingId === item.id"
                :data-testid="`sso-row-test-${item.provider}`"
                @click="emit('test', item)"
              >
                <span class="max-sm:sr-only">测试授权</span>
              </el-button>
            </span>
          </el-tooltip>
          <ExtensionSlot
            v-if="supportsDirectorySync(item.protocolType)"
            name="admin.sso.directory"
            :item="item"
          />
        </div>
        <div class="flex items-center justify-center">
          <el-tooltip
            :content="
              item.identityConfigConfirmed === false
                ? '身份字段确认后才能在登录页显示，点「确认身份字段」核对字段并保存'
                : `在登录页显示 ${item.name}`
            "
            placement="top"
          >
            <el-switch
              :model-value="item.identityConfigConfirmed !== false && item.enabled"
              :disabled="item.identityConfigConfirmed === false"
              :loading="togglingId === item.id"
              :aria-label="`在登录页显示 ${item.name}`"
              :data-testid="`sso-row-enabled-${item.provider}`"
              @change="emit('toggle', item, Boolean($event))"
            />
          </el-tooltip>
        </div>
      </article>
    </div>
    <div
      v-if="items.length > 1"
      class="flex items-center gap-2 px-4 py-3 text-xs leading-5 text-secondary"
    >
      <GripVerticalIcon class="h-4 w-4" aria-hidden="true" />拖动左侧手柄调整入口顺序
    </div>
  </div>
</template>

<script setup lang="ts">
import SsoProviderIcon from './SsoProviderIcon.vue'
import Sortable from 'sortablejs'
import { supportsDirectorySync } from '../ssoMeta'
import type { SsoConfigItem } from '~/composables/admin/sso/types'
import GripVerticalIcon from '~icons/lucide/grip-vertical'
import ExclamationTriangleIcon from '~icons/heroicons/exclamation-triangle'
import KeyIcon from '~icons/heroicons/key'
import PencilSquareIcon from '~icons/heroicons/pencil-square'
import ExtensionSlot from '~/components/common/ExtensionSlot.vue'
import PlayIcon from '~icons/lucide/circle-play'

const logoTone: Record<string, string> = {
  dingtalk: 'zf-hue--blue',
  wework: 'zf-hue--sky',
  gitee: 'zf-hue--rose',
  gitlab: 'zf-hue--orange',
  next_terminal: 'zf-hue--indigo',
}

const props = defineProps<{
  items: SsoConfigItem[]
  sorting?: boolean
  togglingId?: number | string | null
  testingId?: number | string | null
}>()

const emit = defineEmits<{
  (_e: 'edit', _item: SsoConfigItem): void
  (_e: 'test', _item: SsoConfigItem): void
  (_e: 'toggle', _item: SsoConfigItem, _value: boolean): void
  (_e: 'reorder', _items: SsoConfigItem[]): void
}>()

const listRef = ref<HTMLElement>()

const reorder = (from: number, to: number) => {
  if (props.sorting || from === to || to < 0 || to >= props.items.length) return
  const next = [...props.items]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  emit('reorder', next)
}

const pendingFocusId = ref<string | null>(null)
const moveByKeyboard = (index: number, offset: number) => {
  if (props.sorting || index + offset < 0 || index + offset >= props.items.length) return
  pendingFocusId.value = String(props.items[index].id)
  reorder(index, index + offset)
}

watch(
  () => [props.items, props.sorting] as const,
  async ([, sorting]) => {
    if (sorting || !pendingFocusId.value) return
    const id = pendingFocusId.value
    pendingFocusId.value = null
    await nextTick()
    if (!listRef.value) return
    Array.from(listRef.value.querySelectorAll<HTMLElement>('[data-sso-sort-handle]'))
      .find((element) => element.dataset.ssoId === id)
      ?.focus()
  }
)

interface SortableInstance {
  destroy: () => void
  option: (_name: string, _value: unknown) => void
}
let sortable: SortableInstance | null = null
onMounted(() => {
  const list = listRef.value
  if (!list) return
  sortable = Sortable.create(list, {
    animation: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 150,
    handle: '[data-sso-sort-handle]',
    draggable: '[data-sso-sort-item]',
    fallbackTolerance: 5,
    disabled: !!props.sorting,
    onEnd: ({ oldIndex, newIndex }) => {
      if (oldIndex == null || newIndex == null || oldIndex === newIndex) return
      // 先恢复拖动前的 DOM 顺序，再交给 Vue 按保存结果更新。
      const item = list.children[newIndex]
      list.removeChild(item)
      list.insertBefore(item, list.children[oldIndex] || null)
      reorder(oldIndex, newIndex)
    },
  }) as SortableInstance
})
watch(
  () => props.sorting,
  (value) => sortable?.option('disabled', !!value)
)
onBeforeUnmount(() => sortable?.destroy())
</script>

<style scoped>
.zf-sso-list__row {
  @apply grid items-center gap-x-3 gap-y-2 px-4;
  grid-template-columns: minmax(0, 1fr) 13.5rem 5rem;
}
.zf-sso-list__head {
  @apply h-12 rounded-t-zf-xl border-b border-border-light bg-zf-tile text-xs font-medium text-secondary;
}
@media (max-width: 639px) {
  .zf-sso-list__row {
    grid-template-columns: minmax(0, 1fr) auto 4rem;
    @apply gap-x-1 px-2;
  }
}

.zf-admin-sso-config__grip {
  @apply relative flex h-6 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-zf-sm text-placeholder transition-colors hover:bg-zf-hover hover:text-regular focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp disabled:cursor-default disabled:opacity-40;
}
.zf-admin-sso-config__logo {
  @apply flex h-10 w-10 shrink-0 items-center justify-center rounded-zf-lg max-sm:h-8 max-sm:w-8;
}
</style>
