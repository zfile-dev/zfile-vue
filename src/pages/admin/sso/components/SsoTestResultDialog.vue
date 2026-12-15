<template>
  <ZDialog
    v-model="dialogVisible"
    append-to-body
    destroy-on-close
    size="xl"
    dialog-class="zf-sso-test-dialog zf-dialog-max-h-90"
  >
    <template #header>
      <ZDialogHeader title="测试授权结果" :subtitle="item?.name || ''">
        <template #icon>
          <SsoProviderIcon v-if="item?.icon" :icon="item.icon" :size="24" />
          <KeyIcon v-else class="h-5 w-5" aria-hidden="true" />
        </template>
      </ZDialogHeader>
    </template>

    <el-skeleton v-if="loading || !item" :rows="8" animated />
    <template v-else>
      <ZInfoCard type="success" size="sm">
        <b class="font-semibold">授权成功</b>，已收到
        {{ options.length }} 个字段。核对映射后，保存修改或点「完成」。
      </ZInfoCard>

      <div class="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <section class="min-w-0">
          <div class="mb-2 flex min-h-7 items-center justify-between gap-2">
            <h4 class="text-sm font-semibold text-primary">返回的用户信息</h4>
            <span class="flex items-center gap-2 text-xs text-secondary">
              点一行可直接设为某项
              <ZCopyButton :text="profileJson" label="用户信息 JSON" bordered />
            </span>
          </div>
          <SsoProfileJson
            :profile="profile"
            :fields="fields"
            :mapping="mapping"
            :used-by="usedBy"
            @assign="assign"
          />
        </section>

        <section class="min-w-0">
          <div class="mb-2 flex min-h-7 items-center justify-between gap-2">
            <h4 class="text-sm font-semibold text-primary">用户信息映射</h4>
            <el-button
              v-if="changed"
              link
              type="primary"
              :icon="ArrowPathIcon"
              @click="resetMapping"
            >
              恢复原映射
            </el-button>
          </div>

          <div class="space-y-3">
            <div v-if="fixedSubject" class="sso-test-map-row">
              <div class="sso-test-map-row__label">账号唯一 ID</div>
              <div class="sso-test-map-row__static" :title="fixedSubject.tip">
                <span class="font-mono">{{ fixedSubject.path }}</span>
                <span class="truncate text-secondary">
                  {{ formatSsoValue(resolveSsoProfilePath(profile, fixedSubject.path).value) }}
                </span>
              </div>
            </div>
            <div v-for="field in fields" :key="field.key" class="sso-test-map-row">
              <div class="sso-test-map-row__label">
                {{ field.label }}
              </div>
              <el-select
                v-model="mapping[field.key]"
                filterable
                placeholder="选择返回结果里的字段"
                :class="{ 'sso-test-map-row__select--bad': checks[field.key].tone === 'bad' }"
                :data-testid="`sso-test-map-${field.key}`"
              >
                <template #label="{ value }">
                  <span class="flex min-w-0 items-center justify-between gap-3">
                    <span class="min-w-0 truncate font-mono">{{ value }}</span>
                    <span class="max-w-[50%] shrink-0 truncate text-secondary">
                      {{ sampleOf(String(value)) }}
                    </span>
                  </span>
                </template>
                <el-option
                  v-for="option in options"
                  :key="option.path"
                  :label="option.path"
                  :value="option.path"
                >
                  <span class="flex min-w-0 items-center justify-between gap-4">
                    <span class="min-w-0 truncate font-mono">{{ option.path }}</span>
                    <span class="max-w-[50%] shrink-0 truncate text-secondary">
                      {{ formatSsoValue(option.value) }}
                    </span>
                  </span>
                </el-option>
              </el-select>
              <div
                v-if="checks[field.key].tone !== 'ok'"
                class="sso-test-map-row__check"
                :class="`sso-test-map-row__check--${checks[field.key].tone}`"
              >
                <ExclamationTriangleIcon class="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {{ checks[field.key].text }}
                  <el-button
                    v-if="checks[field.key].alternative"
                    link
                    type="primary"
                    size="small"
                    @click="mapping[field.key] = checks[field.key].alternative!.path"
                  >
                    改用 {{ checks[field.key].alternative!.path }}（{{
                      checks[field.key].alternative!.value
                    }}）
                  </el-button>
                </span>
              </div>
            </div>
          </div>

          <div class="sso-test-preview">
            <div class="mb-2.5 flex justify-between gap-3 text-xs text-secondary">
              <span>这个账号登录后的 ZFile 用户</span>
              <span>{{ SSO_POLICY_LABEL[item.unboundPolicy] }}</span>
            </div>
            <div class="flex items-center gap-3">
              <div class="min-w-0">
                <div class="truncate font-semibold text-primary">
                  {{ preview.displayName || '（无昵称）' }}
                </div>
                <div class="truncate text-xs text-secondary">
                  {{ preview.username ? `@${preview.username}` : '无用户名' }} ·
                  {{ preview.email || '无邮箱' }}
                </div>
              </div>
            </div>
            <p class="mt-2.5 border-t border-border-light pt-2.5 text-xs leading-5 text-regular">
              {{ policySentence }}
            </p>
          </div>
        </section>
      </div>
    </template>

    <template #footer="{ close }">
      <div class="flex flex-wrap items-center justify-end gap-3">
        <el-button
          link
          type="primary"
          :icon="ArrowPathIcon"
          class="mr-auto"
          :disabled="loading || !item"
          @click="emit('retest')"
        >
          重新测试
        </el-button>
        <el-button v-if="changed" @click="close">取消</el-button>
        <el-button
          type="primary"
          :loading="saving"
          :disabled="loading || !item || blocking"
          :title="blocking ? '还有字段没选对' : ''"
          data-testid="sso-test-save"
          @click="handlePrimary"
        >
          {{ changed || !confirmed ? '保存' : '完成' }}
        </el-button>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import SsoProviderIcon from './SsoProviderIcon.vue'
import SsoProfileJson from './SsoProfileJson.vue'
import ZDialogHeader from '~/components/common/dialog/ZDialogHeader.vue'
import ZCopyButton from '~/components/ZCopyButton.vue'
import ZInfoCard from '~/components/ZInfoCard.vue'
import type { SsoConfigItem } from '~/composables/admin/sso/types'
import {
  DINGTALK_PERSONAL_PERMISSIONS,
  SSO_FIXED_SUBJECT,
  SSO_POLICY_LABEL,
  ssoMappingFields,
  type SsoMappingKey,
} from '../ssoMeta'
import { flattenSsoProfile, formatSsoValue, resolveSsoProfilePath } from '../ssoProfile'
import KeyIcon from '~icons/heroicons/key'
import ArrowPathIcon from '~icons/heroicons/arrow-path'
import ExclamationTriangleIcon from '~icons/heroicons/exclamation-triangle'

type MappingDraft = Record<SsoMappingKey, string>
type CheckTone = 'ok' | 'warn' | 'bad'
type MappingCheck = {
  tone: CheckTone
  text: string
  alternative?: { path: string; value: string }
}

const props = defineProps<{
  modelValue: boolean
  loading: boolean
  item: SsoConfigItem | null
  profile: Record<string, unknown>
  saving?: boolean
}>()

const emit = defineEmits<{
  (_e: 'update:modelValue', _value: boolean): void
  (_e: 'save', _mapping: MappingDraft): void
  (_e: 'retest'): void
}>()

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const emptyMapping = (): MappingDraft => ({
  subjectField: '',
  displayNameField: '',
  usernameField: '',
  emailField: '',
})
const mapping = reactive<MappingDraft>(emptyMapping())
const base = ref<MappingDraft>(emptyMapping())

watch(
  () => [props.modelValue, props.item?.id, props.loading] as const,
  ([visible]) => {
    if (!visible || !props.item || props.loading) return
    const next = emptyMapping()
    for (const key of Object.keys(next) as SsoMappingKey[]) next[key] = props.item[key] || ''
    base.value = next
    Object.assign(mapping, next)
  },
  { immediate: true }
)

const confirmed = computed(() => props.item?.identityConfigConfirmed !== false)
const fields = computed(() => (props.item ? ssoMappingFields(props.item.protocolType) : []))
const fixedSubject = computed(() =>
  props.item ? SSO_FIXED_SUBJECT[props.item.protocolType] || null : null
)
const options = computed(() => flattenSsoProfile(props.profile))
const profileJson = computed(() => JSON.stringify(props.profile, null, 2))
const changed = computed(() =>
  fields.value.some((field) => mapping[field.key] !== base.value[field.key])
)

const usedBy = computed(() => {
  const result: Record<string, string[]> = {}
  if (fixedSubject.value) result[fixedSubject.value.path] = ['唯一 ID']
  for (const field of fields.value) {
    const path = mapping[field.key].trim().replace(/^\$\./, '')
    if (path) (result[path] ||= []).push(field.label)
  }
  return result
})

const isProviderGithub = computed(() => props.item?.provider === 'github')

const checkField = (key: SsoMappingKey): MappingCheck => {
  const path = mapping[key].trim()
  if (!path) {
    return { tone: 'bad', text: '请选择字段' }
  }
  const resolved = resolveSsoProfilePath(props.profile, path)
  if (
    props.item?.protocolType === 'DINGTALK' &&
    key === 'usernameField' &&
    path.replace(/^\$\./, '') === 'mobile' &&
    !String(resolved.value ?? '').trim()
  ) {
    return {
      tone: resolved.found ? 'warn' : 'bad',
      text: `钉钉未返回手机号，请核对 ${DINGTALK_PERSONAL_PERMISSIONS.mobile} 权限后重新授权。`,
    }
  }
  if (
    !resolved.found &&
    props.item?.protocolType === 'DINGTALK' &&
    key === 'emailField' &&
    path === 'email'
  ) {
    return { tone: 'warn', text: '钉钉未返回邮箱，新账号将不带邮箱。' }
  }
  if (!resolved.found) return { tone: 'bad', text: `返回结果里没有 ${path}` }
  const value = resolved.value
  if (value !== null && typeof value === 'object') {
    return { tone: 'bad', text: `${path} 不是单个值，请选择它下面的字段` }
  }
  if (value === null || value === undefined || value === '') {
    if (key === 'subjectField') return { tone: 'bad', text: '这次返回为空，用户无法登录' }
    if (key === 'emailField') {
      const alt = options.value.find(
        (option) => /mail/i.test(option.path) && option.path !== path && option.value
      )
      return {
        tone: 'warn',
        text: isProviderGithub.value
          ? '这次返回为空：GitHub 用户没有公开邮箱时会返回 null。不影响登录，但新账号不会带邮箱。'
          : '这次返回为空，新账号不会带邮箱。',
        alternative: alt ? { path: alt.path, value: formatSsoValue(alt.value) } : undefined,
      }
    }
    return { tone: 'warn', text: '这次返回为空' }
  }
  if (key === 'usernameField' && /\s|[一-龥]/.test(String(value))) {
    return { tone: 'warn', text: `取到 ${value}，含空格或中文，不适合作为登录用户名` }
  }
  return { tone: 'ok', text: '' }
}

const checks = computed(
  () =>
    Object.fromEntries(fields.value.map((field) => [field.key, checkField(field.key)])) as Record<
      SsoMappingKey,
      MappingCheck
    >
)

const blocking = computed(() =>
  fields.value.some((field) => checks.value[field.key]?.tone === 'bad')
)

const valueAt = (key: SsoMappingKey) => {
  const tone = checks.value[key]?.tone
  if (!mapping[key] || tone === 'bad') return ''
  const value = resolveSsoProfilePath(props.profile, mapping[key]).value
  return value === null || value === undefined ? '' : String(value)
}

const preview = computed(() => ({
  displayName: valueAt('displayNameField'),
  username: valueAt('usernameField'),
  email: valueAt('emailField'),
}))

const policySentence = computed(() => {
  const who = preview.value.displayName || preview.value.username || '该用户'
  switch (props.item?.unboundPolicy) {
    case 'JIT_CREATE':
      return `外部账号未绑定时，自动创建用户名为 ${preview.value.username || '（无用户名）'} 的新账号。`
    case 'REJECT':
      return '只有管理员事先绑定过的账号才能登录。'
    default:
      return `外部账号未绑定时，${who} 需要先登录已有的 ZFile 账号完成绑定。`
  }
})

const sampleOf = (path: string) => {
  const resolved = resolveSsoProfilePath(props.profile, path)
  return resolved.found ? formatSsoValue(resolved.value) : ''
}

const assign = (key: SsoMappingKey, path: string) => {
  mapping[key] = path
}

const resetMapping = () => {
  Object.assign(mapping, base.value)
}

const handlePrimary = () => {
  if (!changed.value && confirmed.value) {
    dialogVisible.value = false
    return
  }
  emit('save', { ...mapping })
}
</script>

<style scoped>
.sso-test-map-row {
  @apply grid grid-cols-[84px_minmax(0,1fr)] items-center gap-x-3;
}

.sso-test-map-row__label {
  @apply flex flex-col text-sm leading-tight text-regular;
}

.sso-test-map-row__static {
  @apply flex h-8 min-w-0 items-center justify-between gap-3 rounded-zf-md border border-border-light bg-zf-tile px-3 text-sm;
}

.sso-test-map-row__check {
  @apply col-start-2 mt-1 flex items-start gap-1 text-xs leading-5;
}

.sso-test-map-row__check--warn {
  @apply text-warning;
}

.sso-test-map-row__check--bad {
  @apply text-danger;
}

.sso-test-map-row__select--bad :deep(.el-select__wrapper) {
  box-shadow: 0 0 0 1px var(--el-color-danger) inset;
}

.sso-test-preview {
  @apply mt-5 rounded-zf-lg border border-border-light p-3.5;
}
</style>
