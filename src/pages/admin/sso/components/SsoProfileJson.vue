<template>
  <div class="sso-test-json" data-dialog-scroll>
    <template v-for="line in jsonLines" :key="line.id">
      <el-dropdown
        v-if="line.kind === 'scalar' && line.path"
        trigger="click"
        placement="bottom-end"
        class="block w-full text-xs leading-7"
        @command="(key: K) => emit('assign', key, line.path!)"
      >
        <button
          type="button"
          class="sso-test-json__line sso-test-json__line--scalar"
          :style="indent(line)"
        >
          <JsonKey v-if="line.key !== null" :name="line.key" />
          <span :class="valueClass(line.value)" :title="formatJson(line.value)">{{
            formatJson(line.value)
          }}</span>
          <span v-if="line.comma" class="text-secondary">,</span>
          <span v-if="usedBy[line.path]" class="sso-test-json__used">
            <span v-for="label in usedBy[line.path]" :key="label">{{ label }}</span>
          </span>
          <span v-else class="sso-test-json__assign">设为…</span>
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <div class="px-3 pb-1 pt-2 text-xs text-secondary">把 {{ line.path }} 设为</div>
            <el-dropdown-item v-for="field in fields" :key="field.key" :command="field.key">
              <span class="flex w-48 items-center justify-between gap-3">
                {{ field.label }}
                <span class="truncate font-mono text-xs text-placeholder">
                  {{ mapping[field.key] || '—' }}
                </span>
              </span>
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
      <div v-else class="sso-test-json__line" :style="indent(line)">
        <JsonKey v-if="line.key !== null" :name="line.key" />
        <span class="text-secondary">{{ line.bracket }}</span>
        <span v-if="line.comma" class="text-secondary">,</span>
      </div>
    </template>
  </div>
</template>
<script setup lang="ts" generic="K extends string">
import { h } from 'vue'
import { buildSsoJsonLines, type SsoJsonLine, type SsoProfileScalar } from '../ssoProfile'

const props = defineProps<{
  profile: Record<string, unknown>
  fields: ReadonlyArray<{ key: K; label: string }>
  mapping: Record<K, string>
  usedBy: Record<string, string[]>
}>()
const emit = defineEmits<{ assign: [key: K, path: string] }>()
const jsonLines = computed(() => buildSsoJsonLines(props.profile))
const JsonKey = (keyProps: { name: string }) => [
  h('span', { class: 'text-zp' }, `"${keyProps.name}"`),
  h('span', { class: 'text-secondary' }, ': '),
]
JsonKey.props = ['name']

const indent = (line: SsoJsonLine) => ({ paddingLeft: `${12 + line.depth * 18}px` })

const formatJson = (value: SsoProfileScalar | undefined) => JSON.stringify(value ?? null)

const valueClass = (value: SsoProfileScalar | undefined) => {
  if (value === null || value === undefined) return 'text-placeholder'
  if (typeof value === 'string') return 'min-w-0 truncate text-success'
  return 'text-warning'
}
</script>
<style scoped>
.sso-test-json {
  @apply max-h-[54vh] overflow-auto rounded-zf-md border border-border-light bg-zf-tile py-2 font-mono text-xs leading-7;
}

.sso-test-json__line {
  @apply flex min-h-[22px] w-full items-center whitespace-nowrap pr-2.5 text-left;
}

.sso-test-json__line--scalar {
  @apply cursor-pointer transition-colors hover:bg-zf-hover focus-visible:bg-zf-hover focus-visible:outline-none;
}

.sso-test-json__used {
  @apply ml-auto flex shrink-0 gap-1 pl-2 font-sans;
}

.sso-test-json__used > span {
  @apply rounded border border-zp/25 bg-zp/5 px-1.5 text-[11px] leading-[18px] text-zp;
}

.sso-test-json__assign {
  @apply ml-auto pl-2 font-sans text-xs text-zp opacity-0 transition-opacity;
}

.sso-test-json__line--scalar:hover .sso-test-json__assign,
.sso-test-json__line--scalar:focus-visible .sso-test-json__assign {
  @apply opacity-100;
}
</style>
