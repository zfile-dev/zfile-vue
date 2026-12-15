<template>
  <AdminSettingGroup
    id="security-setting-password"
    variant="card"
    :hue="SECURITY_SECTION_HUES['security-setting-password']"
    :icon="KeyIcon"
    title="密码与会话"
    :changed-count="changes.sectionChanged('security-setting-password')"
  >
    <AdminSettingRow
      title="密码要求"
      description="设置或修改密码时校验。"
      :label-for="`${formId}-min-length`"
      control-width="auto"
      v-bind="changes.rowBinding('passwordRequire')"
    >
      <span class="zf-security-sentence text-sm text-regular">
        长度至少
        <el-input-number
          :id="`${formId}-min-length`"
          v-model="config.passwordMinLength"
          v-bind="SECURITY_NUMBERS.passwordMinLength.bounds"
          :step="1"
          :controls="false"
          align="left"
          size="small"
          class="zf-security-sentence__num"
        >
          <template #suffix>位</template>
        </el-input-number>
        ，至少满足
        <ZFilterSegment
          v-model="config.passwordMinStrength"
          :options="strengthOptions"
          :responsive="false"
          class="zf-security-segment"
          aria-label="至少满足几项密码规则"
        />
      </span>
      <template #extra>
        <ul class="flex flex-wrap justify-end gap-1.5 max-sm:justify-start" aria-label="密码规则">
          <li
            v-for="item in strengthItems"
            :key="item"
            class="rounded-zf-sm bg-zf-tile px-2 text-xs leading-5 text-regular"
          >
            {{ item }}
          </li>
        </ul>
      </template>
    </AdminSettingRow>

    <AdminSettingRow
      title="密码过期与复用"
      description="填 0 表示不限制。"
      :label-for="`${formId}-expire-days`"
      control-width="auto"
      v-bind="changes.rowBinding('passwordExpire')"
    >
      <span class="zf-security-sentence text-sm text-regular">
        <el-input-number
          :id="`${formId}-expire-days`"
          v-model="config.passwordExpireDays"
          v-bind="SECURITY_NUMBERS.passwordExpireDays.bounds"
          :step="1"
          :controls="false"
          align="left"
          size="small"
          class="zf-security-sentence__num"
          aria-label="密码过期天数"
        >
          <template #suffix>天</template>
        </el-input-number>
        后要求修改，不能与最近
        <el-input-number
          v-model="config.passwordHistoryCount"
          v-bind="SECURITY_NUMBERS.passwordHistoryCount.bounds"
          :step="1"
          :controls="false"
          align="left"
          size="small"
          class="zf-security-sentence__num"
          aria-label="历史密码不可重复次数"
        >
          <template #suffix>次</template>
        </el-input-number>
        相同
      </span>
    </AdminSettingRow>

    <AdminSettingRow
      title="修改密码后注销其他会话"
      description="用户本人或管理员修改密码后，该用户在其他设备上的登录立即失效；修改者当前的登录保留。"
      :label-for="`${formId}-password-change-logout`"
      control-width="auto"
      v-bind="changes.rowBinding('passwordChangeLogout')"
    >
      <el-switch
        :id="`${formId}-password-change-logout`"
        v-model="config.passwordChangeLogoutSessions"
        aria-label="修改密码后注销其他会话"
      />
    </AdminSettingRow>

    <AdminSettingRow
      title="登录有效期选项"
      description="点击设为默认，拖拽调整顺序。"
      control-width="lg"
      v-bind="changes.rowBinding('sessionExpire')"
    >
      <ExpireOptionEditor
        v-model="sessionExpireOptions"
        v-model:default-value="config.sessionExpireDefault"
        value-mode="minutes"
        forever-label="永不过期"
        :extra-options="SESSION_EXTRA_OPTIONS"
        align="end"
        aria-label="登录有效期可选项"
      />
    </AdminSettingRow>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import KeyIcon from '~icons/heroicons/key'
import { useId } from 'vue'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import ExpireOptionEditor from '~/components/ExpireOptionEditor.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import type { SecurityPageConfig } from '~/types/admin-setting'
import {
  SECURITY_SECTION_HUES,
  SECURITY_NUMBERS,
  useSecurityFieldChanges,
} from '../security-fields'

const config = defineModel<SecurityPageConfig>('config', { required: true })

const formId = useId()
const changes = useSecurityFieldChanges()

const strengthOptions = [
  { label: '任意 1 项', value: 1 },
  { label: '任意 2 项', value: 2 },
  { label: '全部 3 项', value: 3 },
]

const strengthItems = computed(() => [
  `长度 ≥ ${Number(config.value.passwordMinLength) || 8}`,
  '含字母与数字',
  '含特殊字符',
])

const SESSION_EXTRA_OPTIONS = [{ value: 0, label: '仅本次' }]

const sessionExpireOptions = computed({
  get: () => config.value.sessionExpireOptions ?? [],
  set: (options: number[]) => {
    config.value.sessionExpireOptions = options
  },
})
</script>

<style scoped>
.zf-security-sentence {
  @apply flex flex-wrap items-center justify-end gap-x-1.5 gap-y-1.5 leading-6 max-sm:justify-start;
}

.zf-security-sentence__num {
  @apply !w-[5.5rem];
}

@screen sm {
  .zf-security-segment.zf-filter-segment :deep(.el-segmented__item) {
    @apply min-h-0 py-0.5 leading-5;
  }
}
</style>
