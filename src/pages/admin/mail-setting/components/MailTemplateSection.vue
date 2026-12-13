<template>
  <AdminSettingGroup id="mail-template" variant="card">
    <div class="zf-admin-setting-pad">
      <AdminSettingFieldRow>
        <AdminSettingField label="模板类型" span>
          <div class="flex">
            <ZFilterSegment
              :model-value="selectedType"
              :options="templateTypeOptions"
              :responsive="false"
              aria-label="选择邮件模板类型"
              @change="emit('changeType', $event as MailTemplateType)"
            />
          </div>
        </AdminSettingField>
        <AdminSettingField
          label="邮件标题"
          required
          :label-for="`${formId}-subject`"
          v-bind="changes.rowBinding('subject')"
        >
          <el-input
            :id="`${formId}-subject`"
            v-model="template.subject"
            placeholder="请输入邮件标题"
            clearable
          />
        </AdminSettingField>
      </AdminSettingFieldRow>
    </div>

    <AdminSettingRow
      title="邮件正文"
      required
      :label-for="`${formId}-html`"
      block
      v-bind="changes.rowBinding('htmlContent')"
    >
      <template #description>
        <span class="inline-flex flex-wrap items-center gap-1.5">
          插入变量
          <button
            v-for="v in dynamicVariables"
            :key="v.name"
            type="button"
            class="code font-mono hover:text-zp focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
            :title="v.desc"
            :aria-label="`在光标处插入变量 ${v.name}（${v.desc}）`"
            @click="insertVariable(v.name)"
          >
            {{ v.name }}
          </button>
        </span>
      </template>
      <div class="grid gap-3 lg:grid-cols-2">
        <el-input
          :id="`${formId}-html`"
          ref="htmlInputRef"
          v-model="template.htmlContent"
          type="textarea"
          :rows="16"
          placeholder="<html>...</html>"
          class="font-mono text-xs"
        />
        <div class="flex flex-col rounded-zf-md border border-border bg-zf-tile p-2.5">
          <div
            class="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-secondary"
          >
            <span>邮件原色预览 · {{ previewWidth }}px</span>
            <ZFilterSegment
              v-model="viewMode"
              :options="viewModeOptions"
              :responsive="false"
              aria-label="切换预览视口"
            />
          </div>
          <div
            ref="previewArea"
            class="relative min-h-[240px] flex-1 overflow-hidden rounded-zf-sm"
          >
            <iframe
              title="邮件预览"
              sandbox="allow-same-origin"
              class="absolute inset-y-0 left-1/2 origin-top-left rounded-zf-sm border border-border bg-white"
              :style="previewStyle"
              :srcdoc="previewContent"
            ></iframe>
          </div>
          <span class="mt-2 text-xs text-secondary"
            >示例验证码 123456 · 缩放 {{ Math.round(previewScale * 100) }}%</span
          >
        </div>
      </div>
    </AdminSettingRow>

    <AdminSettingRow
      title="纯文本正文"
      description="不支持 HTML 的邮件客户端显示这段。"
      :label-for="`${formId}-text`"
      block
      v-bind="changes.rowBinding('textContent')"
    >
      <el-input
        :id="`${formId}-text`"
        v-model="template.textContent"
        type="textarea"
        :rows="3"
        placeholder="纯文本邮件备用内容…"
        class="font-mono text-xs"
      />
    </AdminSettingRow>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import type { InputInstance } from 'element-plus'
import ComputerDesktopIcon from '~icons/heroicons/computer-desktop'
import DevicePhoneMobileIcon from '~icons/heroicons/device-phone-mobile'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import AdminSettingField from '~/components/admin/shared/AdminSettingField.vue'
import AdminSettingFieldRow from '~/components/admin/shared/AdminSettingFieldRow.vue'
import ZFilterSegment, { type ZFilterSegmentOption } from '~/components/ZFilterSegment.vue'
import { useMailFieldChanges } from '../mail-fields'
import type { MailTemplateVO, MailTemplateType } from '~/api/admin/admin-mail'

const template = defineModel<MailTemplateVO>('template', { required: true })
const changes = useMailFieldChanges()

defineProps<{
  selectedType: MailTemplateType
  previewContent: string
}>()

const emit = defineEmits<{
  changeType: [type: MailTemplateType]
}>()

const templateTypeOptions: ZFilterSegmentOption[] = [
  { label: '注册验证码', value: 'REGISTER_CODE' },
  { label: '登录验证码', value: 'LOGIN_CODE' },
  { label: '邮箱绑定', value: 'EMAIL_BIND_CODE' },
  { label: '密码重置', value: 'PASSWORD_RESET_CODE' },
]

const formId = useId()
const htmlInputRef = ref<InputInstance>()
const viewMode = ref<string | number>('desktop')
const previewArea = ref<HTMLElement>()
const { width: availableWidth } = useElementSize(previewArea)
const previewWidth = computed(() => (viewMode.value === 'mobile' ? 375 : 720))
const previewScale = computed(() =>
  availableWidth.value > 0 ? Math.min(1, availableWidth.value / previewWidth.value) : 1
)
const previewStyle = computed(() => ({
  width: previewWidth.value + 'px',
  maxWidth: 'none',
  height: 100 / previewScale.value + '%',
  transform: `scale(${previewScale.value}) translateX(-50%)`,
}))
const viewModeOptions: ZFilterSegmentOption[] = [
  { label: '桌面', value: 'desktop', icon: ComputerDesktopIcon },
  { label: '手机', value: 'mobile', icon: DevicePhoneMobileIcon },
]

const dynamicVariables = [
  { name: '{{siteName}}', desc: '站点名称' },
  { name: '{{code}}', desc: '6 位数字验证码' },
  { name: '{{expireMinutes}}', desc: '有效分钟' },
  { name: '{{email}}', desc: '目标接收邮箱' },
]

const insertVariable = async (name: string) => {
  const textarea = htmlInputRef.value?.textarea
  const content = template.value.htmlContent ?? ''
  const start = textarea?.selectionStart ?? content.length
  const end = textarea?.selectionEnd ?? content.length
  template.value.htmlContent = content.slice(0, start) + name + content.slice(end)
  await nextTick()
  if (!textarea) return
  textarea.focus()
  textarea.setSelectionRange(start + name.length, start + name.length)
}
</script>
