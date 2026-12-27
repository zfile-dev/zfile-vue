<script setup lang="ts">
import type { McpKey, McpWorkspace } from '~/types/admin/mcp'
import { groupName, groupTools, keyStates, scopeName, toolLabel } from './format'
import ZEmptyState from '~/components/ZEmptyState.vue'

const props = defineProps<{
  space: McpWorkspace
  entry: McpKey
  state: keyof typeof keyStates
  editable: boolean
}>()
const emit = defineEmits<{ edit: [] }>()
const expanded = ref(false)
const search = ref('')
const restrictedOnly = ref(false)
const restrictionLabels: Record<string, string> = {
  service: 'MCP 服务已停用',
  account: '所属用户已停用或未获准使用 MCP',
  missing: '当前版本不提供此工具',
  policy: '账号策略或密钥授权范围受限',
  license: '当前许可或站点模式不支持',
}
const disabledReason = computed(() => {
  if (!props.space.enabled) return restrictionLabels.service
  if (['paused', 'expired', 'revoked'].includes(props.state)) return '密钥' + keyStates[props.state]
  return ''
})
const tools = computed(() => {
  const blocked = new Map<string, string>()
  for (const [reason, ids] of Object.entries(props.entry.unavailableTools)) {
    const label = scopeName[reason]
      ? '站点未开启「' + scopeName[reason] + '」'
      : restrictionLabels[reason] || reason
    for (const id of ids) blocked.set(id, label)
  }
  const catalog = new Map(props.space.tools.map((t) => [t.name, t]))
  return props.entry.grant.tools.map((name) => {
    const tool = catalog.get(name)
    return {
      name,
      label: toolLabel(props.space, name),
      scope: tool && scopeName[tool.scope],
      reason: disabledReason.value || blocked.get(name),
    }
  })
})
const restricted = computed(() => tools.value.filter((t) => t.reason).length)
const query = computed(() => search.value.trim().toLowerCase())
const groups = computed(() =>
  groupTools(
    tools.value.filter(
      (t) =>
        (!restrictedOnly.value || t.reason) &&
        [t.name, t.label, groupName(t), t.scope, t.reason]
          .join(' ')
          .toLowerCase()
          .includes(query.value)
    )
  ).map((group) => ({
    ...group,
    restricted: group.rows.filter((t) => t.reason).length,
  }))
)
const filtering = computed(() => !!query.value || restrictedOnly.value)
const opened = ref(new Set(groups.value.length === 1 ? [groups.value[0].name] : []))
function toggle(name: string) {
  if (opened.value.has(name)) opened.value.delete(name)
  else opened.value.add(name)
}
</script>
<template>
  <section class="space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <button
        type="button"
        class="zf-btn-action flex flex-wrap items-center gap-2 text-left hover:text-zp"
        :aria-expanded="expanded"
        @click="expanded = !expanded"
      >
        <span class="font-medium text-primary">工具权限</span>
        <span class="text-xs text-secondary">已授权 {{ tools.length }} 个</span>
        <span class="text-xs" :class="restricted < tools.length ? 'text-success' : 'text-secondary'"
          >{{ tools.length - restricted }} 可用</span
        >
        <span v-if="restricted" class="text-xs text-warning">{{ restricted }} 受限</span>
        <i-lucide-chevron-down class="h-4 w-4 text-secondary" :class="{ 'rotate-180': expanded }" />
      </button>
      <el-button v-if="editable" type="primary" link @click="emit('edit')">修改权限</el-button>
    </div>
    <p v-if="disabledReason" class="text-xs text-warning">{{ disabledReason }}</p>
    <template v-if="expanded">
      <div class="flex items-center gap-3">
        <el-input
          v-model="search"
          placeholder="搜索工具名称、ID 或分类"
          aria-label="搜索已授权工具"
          clearable
        >
          <template #prefix><i-lucide-search class="h-4 w-4" /></template>
        </el-input>
        <el-checkbox
          v-if="restricted && restricted < tools.length"
          v-model="restrictedOnly"
          label="只看受限"
        />
      </div>
      <div
        class="zf-mcp-grants zf-scrollbar divide-y divide-border-light overflow-y-auto rounded-zf-md border border-border-light"
        data-dialog-scroll
      >
        <div v-for="group in groups" :key="group.name">
          <button
            type="button"
            class="zf-btn-action flex min-h-10 w-full items-center gap-2 bg-zf-tile px-3 text-left font-medium text-primary enabled:hover:text-zp"
            :aria-expanded="filtering || opened.has(group.name)"
            :disabled="filtering"
            @click="toggle(group.name)"
          >
            {{ group.name }}
            <span class="text-xs font-normal tabular-nums text-secondary">{{
              group.rows.length
            }}</span>
            <span
              v-if="group.restricted && !disabledReason"
              class="ml-auto text-xs font-normal text-warning"
              >{{ group.restricted }} 受限</span
            >
            <i-lucide-chevron-down
              v-if="!filtering"
              class="h-4 w-4 text-secondary"
              :class="{
                'rotate-180': opened.has(group.name),
                'ml-auto': !group.restricted || disabledReason,
              }"
            />
          </button>
          <ul v-if="filtering || opened.has(group.name)" class="divide-y divide-border-light px-3">
            <li v-for="tool in group.rows" :key="tool.name" class="grid gap-1 py-2.5">
              <div class="flex items-start justify-between gap-2">
                <span v-if="tool.label !== tool.name" class="break-all text-regular">{{
                  tool.label
                }}</span>
                <code v-else class="break-all text-xs">{{ tool.name }}</code>
                <span
                  v-if="tool.scope"
                  class="shrink-0 rounded-zf-sm bg-zf-tile px-1.5 text-xs leading-5 text-secondary"
                  >{{ tool.scope }}</span
                >
              </div>
              <code v-if="tool.label !== tool.name" class="break-all text-xs text-secondary">{{
                tool.name
              }}</code>
              <span v-if="tool.reason && !disabledReason" class="text-xs text-warning">{{
                tool.reason
              }}</span>
            </li>
          </ul>
        </div>
        <ZEmptyState v-if="!groups.length" label="没有匹配的工具" compact />
      </div>
    </template>
  </section>
</template>
<style scoped>
.zf-mcp-grants {
  max-height: clamp(13rem, 38vh, 22rem);
}
</style>
