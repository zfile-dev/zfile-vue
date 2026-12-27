<script setup lang="ts">
import type { McpGrant, McpTool, McpWorkspace } from '~/types/admin/mcp'
import { groupName, groupTools, operationNames, scopeName, unavailableStores } from './format'
import ZInfoCard from '~/components/ZInfoCard.vue'
import AdminStorageLabel from '~/components/admin/shared/AdminStorageLabel.vue'
import AdminStorageTypeIcon from '~/components/admin/shared/AdminStorageTypeIcon.vue'
import ZEmptyState from '~/components/ZEmptyState.vue'

const props = defineProps<{ space: McpWorkspace }>()
const grant = defineModel<McpGrant>({ required: true })
const search = ref(''),
  selected = ref(false)
const custom = ref(false)
const searchBox = ref<{ focus: () => void }>()
const opened = ref<string[]>([])
const presets = computed(() =>
  [
    { name: '文件只读', scope: ['file:read'] },
    { name: '文件读写', scope: ['file:read', 'file:write'] },
    { name: '后台只读', scope: ['admin:read'] },
  ].filter((x) => props.space.tools.some((t) => t.scope === x.scope.at(-1)))
)
const canUse = (t: McpTool) => grant.value.allStorages || t.scoped
const availableCount = computed(() => props.space.tools.filter(canUse).length)
const picked = computed(() =>
  props.space.tools.filter((t) => grant.value.tools.includes(t.name) && canUse(t))
)
const extras = computed(() => [...new Set(picked.value.flatMap((t) => t.operations))])
const affected = computed(() => grant.value.tools.length - picked.value.length)
const toolImpact: Record<string, string> = {
  zfile_file_upload: '可覆盖同名文件',
  zfile_file_upload_start: '可指定覆盖同名文件',
  zfile_file_upload_complete: '沿用发起上传时的同名策略',
  zfile_file_write_text: '可覆盖同名文件',
  zfile_file_move: '可覆盖同名目标',
  zfile_file_copy: '可覆盖同名目标',
  zfile_file_rename: '可覆盖同名目标',
  zfile_file_delete: '可删除整个目录',
  zfile_user_save: '可重置普通用户密码或替换存储授权',
  zfile_config_patch: '可更改登录方式和自定义脚本',
  zfile_user_permissions_batch: '可同时更改多个用户的权限',
  zfile_share_delete: '分享链接将失效，源文件保留',
  zfile_shortlink_delete: '原短链将失效',
}
const filtered = computed(() => {
  const q = search.value.toLowerCase().trim()
  const list = props.space.tools.filter(
    (t) =>
      (!selected.value || grant.value.tools.includes(t.name)) &&
      [t.name, t.description, groupName(t), toolImpact[t.name]].join(' ').toLowerCase().includes(q)
  )
  return groupTools(list).map(({ name, rows }) => {
    const available = rows.filter(canUse)
    return {
      name,
      rows,
      available,
      checked: available.filter((t) => grant.value.tools.includes(t.name)).length,
    }
  })
})
const storesById = computed(() => new Map(props.space.storages.map((store) => [store.id, store])))
const missing = computed(() => unavailableStores(props.space, grant.value))
function removeMissing() {
  grant.value.storageIds = grant.value.storageIds.filter((id) => !missing.value.includes(id))
}
function toggleGroup(rows: McpTool[], all: boolean) {
  const values = rows.map((t) => t.name)
  grant.value.tools = all
    ? grant.value.tools.filter((n) => !values.includes(n))
    : [...new Set([...grant.value.tools, ...values])]
}
function presetTools(scopes: string[]) {
  return props.space.tools.filter((t) => canUse(t) && scopes.includes(t.scope)).map((t) => t.name)
}
const preset = computed(
  () =>
    presets.value.find((o) => {
      const ids = presetTools(o.scope)
      return (
        ids.length &&
        ids.length === picked.value.length &&
        ids.every((id) => grant.value.tools.includes(id))
      )
    })?.name || '自定义'
)
function choose(scopes: string[]) {
  custom.value = false
  grant.value.tools = presetTools(scopes)
  grant.value.operations = []
  selected.value = false
  search.value = ''
}
function showCustom() {
  custom.value = true
  searchBox.value?.focus()
}

function clearSearch() {
  selected.value = false
  search.value = ''
}

function expand(name: string) {
  opened.value = opened.value.includes(name)
    ? opened.value.filter((n) => n !== name)
    : opened.value.concat(name)
}
watch([() => [...grant.value.tools], () => grant.value.allStorages], () => {
  const options = extras.value
  const next = grant.value.operations.filter((o) => options.includes(o))
  if (next.length !== grant.value.operations.length) grant.value.operations = next
})
</script>
<template>
  <section class="min-w-0 space-y-3">
    <slot name="fields" />
    <div class="flex flex-wrap items-center justify-between gap-x-2">
      <h3 class="text-sm font-semibold text-primary">存储源范围</h3>
      <el-checkbox v-model="grant.allStorages" label="全部授权存储源" />
    </div>
    <template v-if="!grant.allStorages">
      <ZInfoCard v-if="missing.length" type="warning" title="部分存储源已删除或不再授权" size="sm">
        <p class="break-all">
          有 {{ missing.length }} 个存储源不可用。移除后，至少需要保留一个可用存储源。
        </p>
        <el-button type="primary" link @click="removeMissing">移除失效项</el-button>
      </ZInfoCard>
      <el-select
        v-model="grant.storageIds"
        multiple
        filterable
        clearable
        :reserve-keyword="false"
        aria-label="存储源范围"
        placeholder="搜索并选择存储源"
        no-data-text="暂无可选的存储源"
      >
        <template #label="{ value }">
          <span
            v-if="space.actorId === 1"
            class="inline-flex max-w-full items-center gap-1.5 align-middle"
          >
            <AdminStorageTypeIcon :type="storesById.get(value)?.type" />
            <AdminStorageLabel
              :name="storesById.get(value)?.name ?? '不可用的存储源'"
              :inactive="false"
            />
          </span>
          <span v-else>{{ storesById.get(value)?.name ?? '不可用的存储源' }}</span>
        </template>
        <el-option
          v-for="store in space.storages"
          :key="store.id"
          :value="store.id"
          :label="store.name"
        >
          <span v-if="space.actorId === 1" class="flex min-w-0 items-center gap-2">
            <AdminStorageTypeIcon :type="store.type" />
            <AdminStorageLabel :name="store.name" :inactive="false" />
          </span>
          <span v-else>{{ store.name }}</span>
        </el-option>
        <el-option v-for="id in missing" :key="id" :value="id" label="不可用的存储源" disabled />
      </el-select>
    </template>
    <p class="text-xs leading-5 text-secondary">
      {{
        grant.allStorages
          ? '包含今后新增的授权。账户原有的权限限制始终生效。'
          : '仅开放可限定到所选存储源的工具。全站管理工具不可用。'
      }}
    </p>
  </section>
  <section class="min-w-0 space-y-3" :class="{ 'tool-column': !!$slots.fields }">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h3 class="text-sm font-semibold text-primary">工具权限</h3>
      <span class="text-xs text-secondary" aria-live="polite"
        >已选 {{ picked.length }} / {{ availableCount }} 个可用工具</span
      >
    </div>
    <div class="flex gap-1 rounded-zf-md bg-zf-tile p-1">
      <button
        v-for="o in presets"
        :key="o.name"
        type="button"
        class="zf-btn-action zf-mcp-preset"
        :disabled="!presetTools(o.scope).length"
        :aria-pressed="!custom && o.name === preset"
        @click="choose(o.scope)"
      >
        {{ o.name }}
      </button>
      <button
        class="zf-btn-action zf-mcp-preset"
        type="button"
        :aria-pressed="custom || preset === '自定义'"
        @click="showCustom"
      >
        自定义
      </button>
    </div>
    <ZInfoCard v-if="affected" size="sm" type="warning">
      <span>{{ affected }} 个工具受存储源范围或站点设置限制。</span>
      <span v-if="$slots.fields">仅修改名称或有效期会保留原授权。</span
      >更改授权时会移除不可用的项目。
    </ZInfoCard>
    <div class="flex items-center gap-3">
      <el-input
        ref="searchBox"
        v-model="search"
        clearable
        placeholder="搜索工具名称或 ID"
        aria-label="搜索工具名称或 ID"
        ><template #prefix><i-lucide-search /></template
      ></el-input>
      <el-checkbox v-model="selected" label="只看已选" />
    </div>
    <div
      class="tools-list divide-y divide-border-light overflow-y-auto rounded-zf-md border border-border-light"
      role="group"
      aria-label="工具清单"
    >
      <div v-for="g in filtered" :key="g.name" class="px-3">
        <div class="flex items-center gap-2">
          <el-checkbox
            :aria-label="'全选' + g.name"
            :model-value="g.checked > 0 && g.checked === g.available.length"
            :indeterminate="g.checked > 0 && g.checked < g.available.length"
            :disabled="!g.available.length"
            @change="toggleGroup(g.available, g.checked === g.available.length)"
          />
          <button
            type="button"
            class="zf-btn-action flex min-h-11 min-w-0 flex-1 items-center gap-2 text-sm font-medium text-primary"
            :disabled="!!search || selected"
            :aria-expanded="!!search || selected || opened.includes(g.name)"
            @click="expand(g.name)"
          >
            {{ g.name
            }}<span class="ml-auto text-xs text-secondary"
              >{{ g.checked }} / {{ g.rows.length }}</span
            >
            <i-lucide-chevron-down
              v-if="!search && !selected"
              class="h-4 w-4 transition-transform"
              :class="{ 'rotate-180': opened.includes(g.name) }"
            />
          </button>
        </div>
        <el-checkbox-group
          v-if="search || selected || opened.includes(g.name)"
          v-model="grant.tools"
          class="tool-options grid gap-x-4 gap-y-1 pb-3"
        >
          <el-checkbox
            v-for="t in g.rows"
            :key="t.name"
            :value="t.name"
            :disabled="!canUse(t)"
            class="zf-mcp-tool"
          >
            <span class="flex min-w-0 flex-col gap-0.5">
              <span class="whitespace-normal break-words text-sm leading-5">{{
                t.description
              }}</span>
              <span
                v-if="canUse(t) && toolImpact[t.name]"
                class="whitespace-normal text-xs leading-5 text-warning"
                >{{ toolImpact[t.name] }}</span
              >
              <span class="flex flex-wrap gap-x-2 text-xs leading-5 text-secondary">
                <code class="whitespace-normal break-all">{{ t.name }}</code
                ><span>{{ scopeName[t.scope] }}</span> <span v-if="!canUse(t)">要求全部存储源</span>
              </span>
            </span>
          </el-checkbox>
        </el-checkbox-group>
      </div>
      <ZEmptyState v-if="!filtered.length" label="没有匹配的工具" compact
        ><el-button link type="primary" @click="clearSearch">显示全部工具</el-button></ZEmptyState
      >
    </div>
    <p class="text-xs leading-5 text-secondary">
      站点开放 {{ space.tools.length }} 个工具，可用范围随所选存储源变化。
    </p>
    <div v-if="extras.length" class="divide-y divide-border-light rounded-zf-lg bg-zf-tile px-4">
      <label
        v-for="op in extras"
        :key="op"
        class="flex items-center justify-between gap-3 py-2.5 text-sm text-regular"
      >
        <span>{{ operationNames[op] || op }}</span>
        <el-switch
          :aria-label="operationNames[op]"
          :model-value="grant.operations.includes(op)"
          @change="
            grant.operations = $event
              ? grant.operations.concat(op)
              : grant.operations.filter((v) => v !== op)
          "
        />
      </label>
    </div>
  </section>
</template>
<style scoped>
.el-checkbox.zf-mcp-tool {
  @apply m-0 h-auto min-w-0 items-start whitespace-normal rounded-zf-md py-2;
}
.zf-mcp-tool :deep(.el-checkbox__label) {
  min-width: 0;
  overflow-wrap: anywhere;
}
.zf-mcp-tool :deep(.el-checkbox__input) {
  @apply mt-1;
}
.tools-list {
  max-height: clamp(13rem, 40vh, 22rem);
  container-type: inline-size;
}
@container (min-width: 28rem) {
  .tool-options {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tool-options .zf-mcp-tool:only-child {
    grid-column: 1 / -1;
  }
}
.zf-mcp-preset {
  @apply flex min-h-8 flex-1 items-center justify-center rounded-zf-sm text-xs font-medium text-regular hover:text-zp sm:text-sm;
}
.zf-mcp-preset:disabled {
  @apply cursor-not-allowed text-placeholder;
}
.zf-mcp-preset[aria-pressed='true'] {
  @apply bg-surface text-zp shadow-zf-card;
}
@media (min-width: 850px) {
  .tool-column {
    @apply border-l border-border-light pl-6;
  }
}
</style>
