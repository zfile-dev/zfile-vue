<template>
  <div ref="listRef" class="divide-y divide-border-light px-4" :aria-busy="sorting">
    <article
      v-for="(item, index) in items"
      :key="String(item.id)"
      class="space-y-3 py-4"
      data-sso-sort-item
      :aria-label="item.name"
    >
      <div class="flex items-center justify-between gap-2">
        <div class="flex min-w-0 items-center gap-2">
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
          <div class="relative flex min-w-0 items-center gap-3">
            <span class="zf-admin-sso-config__logo">
              <ImageSourceIcon
                v-if="item.icon"
                :icon="item.icon"
                :class="{ 'dark:invert': item.provider.toLowerCase() === 'github' }"
                :click-preview="false"
                :size="28"
              />
              <KeyIcon v-else class="h-6 w-6 text-placeholder" aria-hidden="true" />
            </span>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
                <button
                  type="button"
                  class="break-words text-left text-base font-semibold text-primary after:absolute after:inset-0 after:rounded-zf-md focus-visible:outline-zp"
                  :data-testid="`sso-row-${item.provider}`"
                  @click="emit('edit', item)"
                >
                  {{ item.name || '未命名登录方式' }}
                </button>
                <span class="inline-flex items-center gap-0.5">
                  <span class="rounded-zf-sm bg-zf-tile px-2 py-0.5 text-xs text-secondary">
                    {{ SSO_PROTOCOL_LABEL[item.protocolType] }}
                  </span>
                </span>
                <ZStatusBadge
                  v-if="item.identityConfigConfirmed === false"
                  type="warning"
                  size="sm"
                >
                  身份字段待确认
                </ZStatusBadge>
              </div>
              <span
                v-if="serviceHost(item)"
                class="mt-1 block truncate text-xs text-secondary"
                :title="serviceHost(item)"
                >{{ serviceHost(item) }}</span
              >
            </div>
          </div>
        </div>
        <div class="flex shrink-0 items-center gap-2">
          <span class="hidden text-xs text-secondary xl:inline">登录页显示</span>
          <el-tooltip
            :content="
              item.identityConfigConfirmed === false
                ? '身份字段确认后才能在登录页显示，点「去确认」核对字段并保存'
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
      </div>
      <div class="flex items-center justify-between gap-2 pl-8 sm:pl-[5.25rem]">
        <div class="flex min-h-8 flex-wrap items-center gap-4">
          <el-button
            v-if="item.identityConfigConfirmed === false"
            size="small"
            plain
            type="warning"
            :icon="ExclamationTriangleIcon"
            @click="emit('edit', item)"
          >
            去确认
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
                :disabled="!item.enabled || testingId != null"
                :loading="testingId === item.id"
                :data-testid="`sso-row-test-${item.provider}`"
                @click="emit('test', item)"
              >
                测试授权
              </el-button>
            </span>
          </el-tooltip>
          <el-button
            link
            :icon="PencilSquareIcon"
            :aria-label="`编辑 ${item.name}`"
            @click="emit('edit', item)"
            >编辑</el-button
          >
        </div>
        <el-popconfirm
          title="确定删除该登录方式？"
          confirm-button-text="删除"
          confirm-button-type="danger"
          cancel-button-text="取消"
          :width="220"
          @confirm="emit('remove', item)"
        >
          <template #reference>
            <button
              type="button"
              class="zf-icon-btn zf-icon-btn--sm zf-icon-btn--danger"
              :aria-label="`删除 ${item.name}`"
              :data-testid="`sso-row-remove-${item.provider}`"
            >
              <TrashIcon class="h-4 w-4" aria-hidden="true" />
            </button>
          </template>
        </el-popconfirm>
      </div>
    </article>
  </div>
</template>

<script setup lang="ts">
import Sortable from 'sortablejs'
import ZStatusBadge from '~/components/ZStatusBadge.vue'
import type { SsoConfigItem } from '~/composables/admin/sso/types'
import { SSO_PROTOCOL_LABEL } from '../ssoMeta'
import GripVerticalIcon from '~icons/lucide/grip-vertical'
import ExclamationTriangleIcon from '~icons/heroicons/exclamation-triangle'
import KeyIcon from '~icons/heroicons/key'
import PencilSquareIcon from '~icons/heroicons/pencil-square'
import PlayIcon from '~icons/heroicons/play'
import TrashIcon from '~icons/heroicons/trash'

const props = defineProps<{
  items: SsoConfigItem[]
  sorting?: boolean
  togglingId?: number | string | null
  testingId?: number | string | null
}>()

const emit = defineEmits<{
  (_e: 'edit', _item: SsoConfigItem): void
  (_e: 'test', _item: SsoConfigItem): void
  (_e: 'remove', _item: SsoConfigItem): void
  (_e: 'toggle', _item: SsoConfigItem, _value: boolean): void
  (_e: 'reorder', _items: SsoConfigItem[]): void
}>()

const listRef = ref<HTMLElement>()
const serviceHost = (item: SsoConfigItem) => {
  const url = item.protocolType === 'OIDC' ? item.issuer : item.authUrl
  return item.protocolType === 'WEWORK' ? '' : url.replace(/^https?:\/\//, '').split('/')[0]
}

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
      const moved = list.children[newIndex]
      list.removeChild(moved)
      list.insertBefore(moved, list.children[oldIndex] || null)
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
.zf-admin-sso-config__grip {
  @apply relative flex h-6 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-zf-sm text-placeholder transition-colors hover:bg-zf-hover hover:text-regular focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp disabled:cursor-default disabled:opacity-40;
}
.zf-admin-sso-config__logo {
  @apply flex h-10 w-10 shrink-0 items-center justify-center rounded-zf-lg bg-zf-tile;
}
</style>
