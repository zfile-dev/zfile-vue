<template>
  <div class="w-full space-y-2">
    <el-tree-select
      ref="picker"
      v-model="selected"
      aria-label="允许的登录方式"
      :data="options"
      node-key="value"
      multiple
      fit-input-width
      show-checkbox
      check-on-click-node
      :expand-on-click-node="false"
      :render-after-expand="false"
      default-expand-all
      :placeholder="mode === 'inherit' ? ' ' : '请选择登录方式'"
      tag-type="primary"
      popper-class="zf-login-policy-options"
      @visible-change="onVisibleChange"
    >
      <template v-if="mode === 'inherit'" #prefix>
        <span class="text-regular">跟随系统设置</span>
      </template>
      <template #header>
        <el-radio-group
          v-model="mode"
          aria-label="登录方式范围"
          class="flex-wrap"
          @keydown.esc.stop.prevent="picker?.selectRef?.blur()"
        >
          <el-radio value="inherit">跟随系统设置</el-radio>
          <el-radio v-if="source" value="current">仅允许当前单点登录应用</el-radio>
          <el-radio value="custom">自定义</el-radio>
        </el-radio-group>
      </template>
      <template v-if="failed || loading" #footer>
        <p v-if="failed" class="text-xs text-danger">
          应用列表加载失败，<button type="button" class="link" @click="load">重试</button>
        </p>
        <span v-else class="text-xs text-secondary" role="status">正在加载单点登录应用…</span>
      </template>
    </el-tree-select>
    <p v-if="mode === 'custom' && !selected.length && touched" class="text-xs text-danger">
      请至少选择一种登录方式。
    </p>
  </div>
</template>
<script setup lang="ts">
import { loginOptionsReq } from '~/api/admin/admin-sso'
import { localLoginMethods } from '~/utils/login-policy'

const props = defineProps<{ source?: boolean; sourceId?: string | number | null }>()
const policy = defineModel<string>()
const picker = useTemplateRef<{ selectRef?: { blur: () => void } }>('picker')
const touched = ref(false)
const custom = ref(false)
const value = computed(() => policy.value ?? 'inherit')
const mode = computed({
  get: () =>
    value.value === 'inherit'
      ? 'inherit'
      : value.value === 'current' && !custom.value
        ? 'current'
        : 'custom',
  set: (next: string) => {
    if (next === mode.value) return
    touched.value = true
    custom.value = next === 'custom'
    policy.value = custom.value ? (props.source ? 'current' : '') : next
  },
})
const selected = computed({
  get: () => (!value.value || value.value === 'inherit' ? [] : value.value.split(',')),
  set: (keys: string[]) => {
    touched.value = true
    const methods = keys.filter((key) => key !== 'sso' && key !== 'current')
    // 来源模板必须包含当前应用，避免自动建号后无法通过该来源登录。
    if (props.source) methods.unshift('current')
    custom.value = false
    policy.value = methods.join(',')
  },
})

type AppOption = { value: string; label: string; disabled?: boolean }
const apps = ref<AppOption[]>()
const loading = ref(false)
const failed = ref(false)
const options = computed(() => {
  const children: AppOption[] = []
  if (props.source) children.push({ value: 'current', label: '当前单点登录应用', disabled: true })
  children.push(...(apps.value ?? []).filter((app) => app.value !== 'sso:' + props.sourceId))
  for (const key of selected.value) {
    if (key.startsWith('sso:') && !children.some((app) => app.value === key))
      children.push({ value: key, label: '单点登录 #' + key.slice(4) })
  }
  return [
    ...localLoginMethods,
    ...(children.length ? [{ value: 'sso', label: '单点登录', children }] : []),
  ]
})
function onVisibleChange(open: boolean) {
  if (open) void load()
}
async function load() {
  if (loading.value || apps.value) return
  loading.value = true
  failed.value = false
  try {
    const { data } = await loginOptionsReq()
    apps.value = data.map((app) => ({
      value: 'sso:' + app.id,
      label: app.name + (app.enabled ? '' : '（已停用）'),
    }))
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}
watch(
  value,
  (policy) => {
    if (policy.includes('sso:')) void load()
  },
  { immediate: true }
)
</script>
