<script setup lang="ts">
import { useElementSize } from '@vueuse/core'
import type { McpWorkspace, McpKey } from '~/types/admin/mcp'
import { expiry, grantTitle, keyState, keyStates, memberLabel, storesLabel, time } from './format'
import AdminTablePageLayout from '~/components/admin/shared/AdminTablePageLayout.vue'
import AdminPagination from '~/components/admin/shared/AdminPagination.vue'
import AdminTimeCell from '~/components/admin/shared/AdminTimeCell.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import ZEmptyState from '~/components/ZEmptyState.vue'
import KeyIcon from '~icons/lucide/key-round'

const props = defineProps<{
  space: McpWorkspace
  now: number
  admin: boolean
  count: number
  disabledReason: string
  loading: boolean
}>()
const emit = defineEmits<{
  manage: [key?: McpKey]
  audit: [number]
  guide: []
}>()
const container = ref<HTMLElement>()
const { width } = useElementSize(container)
const compact = computed(() => width.value < (props.admin ? 920 : 860))
const keyword = ref(''),
  state = ref(''),
  owner = ref('all'),
  page = ref(1),
  limit = ref(10)
const mine = (k: McpKey) => k.userId === props.space.actorId
const owners = computed(() => {
  const total = props.space.keys.length
  const n = props.space.keys.filter(mine).length
  return [
    { label: '全部密钥', value: 'all', badge: total },
    { label: '我的密钥', value: 'mine', badge: n },
    { label: '用户密钥', value: 'users', badge: total - n },
  ]
})
const results = computed(() =>
  props.space.keys.filter((k) => {
    if (owner.value !== 'all' && (owner.value === 'mine') !== mine(k)) return false
    if (state.value && keyState(k, props.now) !== state.value) return false
    const u = props.space.users.find((u) => u.id === k.userId)
    const q = keyword.value.trim().toLowerCase()
    return (
      !q ||
      [k.name, k.masked, u?.username, u?.nickname, storesLabel(props.space, k.grant, true)].some(
        (s) => s?.toLowerCase().includes(q)
      )
    )
  })
)
const rows = computed(() =>
  results.value.slice((page.value - 1) * limit.value, page.value * limit.value)
)
const status = (k: McpKey) => keyStates[keyState(k, props.now)]
const expiring = (k: McpKey) =>
  k.expiresAt > 0 && k.expiresAt - props.now < 7 * 86400000 && keyState(k, props.now) === 'active'
function reset() {
  keyword.value = ''
  state.value = ''
  owner.value = 'all'
  page.value = 1
}
watch([keyword, state, owner, limit], () => (page.value = 1))
watch(results, () => {
  page.value = Math.min(page.value, Math.max(1, Math.ceil(results.value.length / limit.value)))
})
function showMine() {
  if (props.admin && props.space.personalAvailable) owner.value = 'mine'
}
defineExpose({ reset, showMine })
</script>
<template>
  <div ref="container" class="key-list">
    <AdminTablePageLayout :show-tools="false" :show-pagination="results.length > 10">
      <template #search>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <ZFilterSegment
            v-if="admin && space.personalAvailable"
            v-model="owner"
            :options="owners"
            aria-label="密钥归属"
            tone="soft"
          />
          <div v-if="!admin" class="flex flex-wrap items-center gap-2 text-xs text-secondary">
            <strong class="text-primary" title="停用的密钥仍占用额度，过期和撤销的密钥不占用额度"
              >占用额度 {{ count }} / {{ space.limit }}</strong
            >
            <span class="border-l border-border pl-2">有效期最长 {{ space.days }} 天</span>
            <span class="border-l border-border pl-2">{{
              space.tools.some((t) => t.scope === 'file:write')
                ? '仅限已授权文件'
                : '仅允许读取文件'
            }}</span>
          </div>
          <div class="key-search flex min-w-0 flex-1 items-center justify-end gap-2">
            <el-input
              v-model="keyword"
              class="min-w-0 sm:max-w-64"
              clearable
              :placeholder="admin ? '搜索密钥、用户或尾号' : '搜索密钥名称或尾号'"
              aria-label="搜索密钥"
            >
              <template #prefix><i-lucide-search class="h-4 w-4" /></template>
            </el-input>
            <el-select
              v-model="state"
              class="max-w-28 shrink-0"
              aria-label="密钥状态"
              placeholder="全部状态"
              clearable
            >
              <el-option label="全部状态" value="" />
              <el-option v-for="(label, id) in keyStates" :key="id" :label="label" :value="id" />
            </el-select>
            <el-button
              type="primary"
              :disabled="!!disabledReason || loading"
              :title="disabledReason"
              data-testid="mcp-create-key"
              @click="emit('manage')"
            >
              <i-lucide-plus class="mr-1 h-4 w-4" />新建密钥</el-button
            >
          </div>
        </div>
      </template>
      <div
        class="zf-mcp-keys"
        role="table"
        aria-label="MCP 密钥"
        :class="{ compact, personal: !admin }"
      >
        <div
          v-if="!compact"
          class="key-line bg-zf-tile py-3 text-xs font-medium text-secondary"
          role="row"
        >
          <span role="columnheader">密钥名称</span
          ><span v-if="admin" role="columnheader">所属用户</span>
          <span role="columnheader">授权范围</span><span role="columnheader">状态</span>
          <span role="columnheader">最近调用</span><span role="columnheader">有效期至</span
          ><span class="text-right" role="columnheader">操作</span>
        </div>
        <div v-for="k in rows" :key="k.id" class="key-line key-item" role="row">
          <div role="cell" class="key-name">
            <button
              type="button"
              class="zf-btn-action flex min-w-0 max-w-full items-center gap-2.5 rounded-zf-sm text-left text-primary hover:text-zp"
              @click="emit('manage', k)"
            >
              <span
                class="grid h-8 w-8 shrink-0 place-items-center rounded-zf-md"
                :class="
                  keyState(k, now) === 'active' ? 'bg-zp/10 text-zp' : 'bg-zf-tile text-secondary'
                "
                ><KeyIcon class="h-4 w-4" aria-hidden="true"
              /></span>
              <span class="grid min-w-0 gap-1"
                ><span class="truncate font-medium" :title="k.name">{{ k.name }}</span
                ><code class="truncate text-xs text-secondary" :title="k.masked">{{
                  k.masked
                }}</code></span
              >
            </button>
          </div>
          <span
            v-if="admin"
            role="cell"
            class="key-owner truncate"
            :title="memberLabel(space, k.userId)"
            >{{ memberLabel(space, k.userId) }}</span
          >
          <div
            role="cell"
            class="key-scope grid gap-0.5"
            :title="storesLabel(space, k.grant, true)"
          >
            <span>{{ grantTitle(space, k.grant) }}</span>
            <span class="truncate text-xs text-secondary">{{ storesLabel(space, k.grant) }}</span>
          </div>
          <div
            role="cell"
            class="key-status flex items-center gap-1.5 text-xs"
            :class="{
              'text-success': keyState(k, now) === 'active',
              'text-warning': keyState(k, now) === 'limited',
            }"
          >
            <i
              class="h-1.5 w-1.5 rounded-full"
              :class="
                keyState(k, now) === 'active'
                  ? 'bg-success'
                  : keyState(k, now) === 'limited'
                    ? 'bg-warning'
                    : 'bg-placeholder'
              "
            />
            {{ status(k) }}
          </div>
          <div role="cell" class="key-recent">
            <template v-if="compact">最近调用 · {{ time(k.lastUsedAt) }}</template
            ><AdminTimeCell v-else-if="k.lastUsedAt" :value="time(k.lastUsedAt)" /><span
              v-else
              class="text-secondary"
              >尚未调用</span
            >
          </div>
          <span
            role="cell"
            class="key-expiry tabular-nums"
            :class="{ 'text-warning': expiring(k) }"
            :title="k.expiresAt ? time(k.expiresAt) : ''"
            >{{ compact ? '有效期 · ' : '' }}{{ expiry(k) }}</span
          >
          <div class="key-actions flex justify-end gap-1" role="cell">
            <button
              type="button"
              :disabled="!space.auditAvailable"
              :class="admin ? 'zf-btn-action zf-admin-row-action' : 'zf-icon-btn zf-icon-btn--md'"
              :aria-label="'查看' + k.name + '调用记录'"
              :title="space.auditAvailable ? '调用记录' : '调用审计需 Max 授权'"
              @click="emit('audit', k.id)"
            >
              <i-lucide-history :class="{ 'h-4 w-4': !admin }" aria-hidden="true" /><span
                v-if="admin"
                >记录</span
              >
            </button>
            <button
              type="button"
              :class="
                admin
                  ? 'zf-btn-action zf-admin-row-action zf-admin-row-action--primary'
                  : 'zf-icon-btn zf-icon-btn--md'
              "
              :aria-label="'管理' + k.name"
              title="管理密钥"
              @click="emit('manage', k)"
            >
              <i-lucide-sliders-horizontal :class="{ 'h-4 w-4': !admin }" aria-hidden="true" /><span
                v-if="admin"
                >管理</span
              >
            </button>
          </div>
        </div>
        <ZEmptyState
          v-if="!rows.length"
          :icon="KeyIcon"
          label="未找到匹配的密钥"
          description="更换关键词或清除筛选条件。"
        >
          <el-button link type="primary" @click="reset">清除筛选</el-button>
        </ZEmptyState>
      </div>
      <template #pagination>
        <AdminPagination
          v-model:page="page"
          v-model:limit="limit"
          :page-sizes="[10, 20, 50]"
          :total="results.length"
        />
      </template>
    </AdminTablePageLayout>
    <div class="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-secondary">
      <span v-if="admin && results.length <= 10">共 {{ results.length }} 把密钥</span>
      <el-button type="primary" link class="ml-auto" @click="emit('guide')"
        ><i-lucide-book-open class="mr-1 h-4 w-4" />查看客户端接入示例<i-lucide-arrow-up-right
          class="ml-1 h-4 w-4"
      /></el-button>
    </div>
  </div>
</template>
<style scoped>
.key-list {
  container-type: inline-size;
}
.personal .key-actions button:disabled {
  @apply cursor-not-allowed text-placeholder;
}
@container (max-width: 805px) {
  .key-search {
    @apply basis-full;
  }
  .key-search .el-input {
    @apply max-w-none;
  }
  .key-list :deep(.zf-filter-segment) {
    @apply w-full;
  }
}
@container (max-width: 435px) {
  .key-search {
    @apply grid grid-cols-2;
  }
  .key-search .el-input {
    @apply col-span-2;
  }
  .key-search .el-select {
    @apply max-w-none;
  }
}

.key-line {
  @apply grid items-center gap-x-3 px-5;
  grid-template-columns:
    minmax(175px, 1.65fr) minmax(72px, 0.65fr) minmax(105px, 1fr) 74px minmax(125px, 1.25fr)
    97px 112px;
}
.key-line > * {
  min-width: 0;
}
.personal .key-line {
  grid-template-columns: minmax(145px, 1.6fr) minmax(105px, 1fr) 74px 140px 97px 70px;
}
.key-item {
  @apply border-t border-border-light py-3 text-sm text-regular transition-colors hover:bg-zf-hover;
}
.compact .key-item {
  @apply gap-x-2 gap-y-2 px-4 text-xs;
  grid-template-columns: minmax(0, 1fr) auto;
}
.compact .key-item:first-child {
  border-top: none;
}
.compact .key-name {
  @apply text-sm;
}
.compact .key-scope {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
}
.compact .key-status {
  grid-column: 2;
  grid-row: 1;
  justify-self: end;
}
.compact .key-owner {
  grid-column: 2;
  grid-row: 2;
  justify-self: end;
  max-width: 100px;
}
.compact .key-recent,
.compact .key-expiry {
  grid-column: 1;
}
.compact .key-actions {
  grid-column: 2;
  grid-row: 3/5;
  align-self: end;
}
.compact:not(.personal) .key-actions {
  grid-column: 1 / -1;
  grid-row: auto;
}
</style>
