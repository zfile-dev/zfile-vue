<template>
  <AdminSettingGroup
    id="access-setting-guest"
    variant="card"
    :hue="ACCESS_SECTION_HUES['access-setting-guest']"
    :icon="EyeIcon"
    title="未登录访客访问策略"
    :changed-count="changes.sectionChanged('access-setting-guest')"
  >
    <div class="zf-guest-content">
      <div class="zf-guest-split">
        <div class="min-w-0 space-y-5">
          <AdminSettingField label="访问方式" v-bind="changes.rowBinding('guestMode')">
            <div class="flex">
              <ZFilterSegment
                v-model="config.guestHomepageMode"
                :options="modeOptions"
                aria-label="未登录访客访问方式"
                data-testid="admin-guest-mode"
              />
            </div>
            <template #hint>
              <template v-if="config.guestHomepageMode === 'default'">
                访客直接进入文件页面，可见内容由
                <router-link to="/admin/user-edit/2" class="text-zp hover:underline">
                  guest 用户的权限
                </router-link>
                决定。
              </template>
              <template v-else-if="config.guestHomepageMode === 'redirectLogin'">
                访客打开所选页面时自动进入登录页。
              </template>
              <template v-else-if="config.guestHomepageMode === 'customText'">
                访客看到一段你写的说明，可附带「前往登录」按钮。
              </template>
              <template v-else>访客看到你编写的独立 HTML 页面。</template>
            </template>
          </AdminSettingField>

          <AdminSettingField
            v-if="config.guestHomepageMode !== 'default'"
            label="在哪些页面生效"
            v-bind="changes.rowBinding('guestScope')"
          >
            <div class="flex">
              <ZFilterSegment
                v-model="config.guestHomepageScope"
                :options="scopeOptions"
                :responsive="false"
                aria-label="在哪些页面生效"
              />
            </div>
          </AdminSettingField>

          <template v-if="config.guestHomepageMode === 'customText'">
            <AdminSettingField
              label="提示标题"
              :label-for="`${formId}-title`"
              required
              v-bind="changes.rowBinding('guestTitle')"
            >
              <el-input
                :id="`${formId}-title`"
                v-model.trim="config.guestHomepageTitle"
                placeholder="例如：当前站点仅对受邀用户开放"
                aria-required="true"
                data-testid="admin-guest-title"
                clearable
              />
            </AdminSettingField>
            <AdminSettingField
              label="提示详细内容"
              :label-for="`${formId}-message`"
              required
              v-bind="changes.rowBinding('guestMessage')"
            >
              <el-input
                :id="`${formId}-message`"
                v-model="config.guestHomepageMessage"
                type="textarea"
                :rows="4"
                placeholder="例如：请先登录后再访问，或联系管理员申请访问权限。"
                aria-required="true"
                data-testid="admin-guest-message"
              />
            </AdminSettingField>
            <AdminSettingField
              label="显示「前往登录」按钮"
              :label-for="`${formId}-login-button`"
              v-bind="changes.rowBinding('guestLoginButton')"
            >
              <template #action>
                <el-switch
                  :id="`${formId}-login-button`"
                  v-model="config.guestHomepageShowLoginButton"
                  data-testid="admin-guest-login-button"
                />
              </template>
            </AdminSettingField>
          </template>
        </div>

        <AdminSettingField
          v-if="config.guestHomepageMode === 'customHtml'"
          label="自定义网页 HTML"
          :label-for="`${formId}-html`"
          v-bind="changes.rowBinding('guestHtml')"
        >
          <template #action>
            <ZFilterSegment
              v-model="htmlView"
              :options="htmlViewOptions"
              :responsive="false"
              aria-label="切换编辑与预览"
              data-testid="admin-guest-html-view"
            />
          </template>
          <el-input
            v-show="htmlView === 'edit'"
            :id="`${formId}-html`"
            ref="htmlEditor"
            v-model="config.guestIndexHtml"
            type="textarea"
            :rows="10"
            placeholder="<!DOCTYPE html><html>...</html>"
            class="font-mono text-xs"
          />
          <div v-if="htmlView === 'preview'" class="zf-guest-html-preview">
            <iframe
              v-if="config.guestIndexHtml?.trim()"
              title="自定义网页预览"
              sandbox="allow-scripts"
              :srcdoc="config.guestIndexHtml"
              class="block h-48 w-full"
              data-testid="admin-guest-html-preview"
            ></iframe>
            <ZEmptyState
              v-else
              illustration="document-outline"
              label="暂无网页预览"
              compact
              class="min-h-48 bg-zf-tile px-4"
            >
              <el-button type="primary" link @click="editHtml">编写 HTML</el-button>
            </ZEmptyState>
          </div>
          <ZInfoCard type="warning" size="sm" class="mt-3">
            部分安全防火墙（WAF）会拦截包含脚本的保存请求，请检查相应安全规则。
          </ZInfoCard>
        </AdminSettingField>

        <figure v-else class="zf-guest-preview" data-testid="admin-guest-preview">
          <figcaption class="mb-2 flex min-h-6 items-center gap-1.5 text-xs text-secondary">
            <EyeIcon class="h-3.5 w-3.5" aria-hidden="true" />访客看到的页面
          </figcaption>

          <div
            v-if="config.guestHomepageMode === 'default'"
            class="zf-guest-preview__screen zf-guest-preview__screen--page"
            aria-hidden="true"
          >
            <div class="flex h-7 items-center gap-1.5 border-b border-border-light px-3">
              <span class="h-2 w-2 rounded-full bg-zp"></span>
              <span class="h-1.5 w-12 rounded-full bg-border"></span>
            </div>
            <div class="border-b border-border-light px-3 py-1.5 text-3xs text-secondary">
              首页 › 本地存储
            </div>
            <div
              v-for="item in PREVIEW_FILES"
              :key="item.name"
              class="flex items-center gap-1.5 border-b border-border-light px-3 py-1.5 text-xs text-regular last:border-b-0"
            >
              <FileTypeIcon :name="item.icon" class="h-4 w-4 shrink-0" />
              <span class="truncate">{{ item.name }}</span>
            </div>
          </div>

          <div
            v-else-if="config.guestHomepageMode === 'redirectLogin'"
            class="zf-guest-preview__screen"
            aria-hidden="true"
          >
            <div class="zf-guest-preview__card">
              <p class="text-base font-semibold text-primary">登录</p>
              <div class="mt-4 space-y-2">
                <div
                  class="rounded-zf-sm border border-border px-2.5 py-1.5 text-xs text-placeholder"
                >
                  用户名
                </div>
                <div
                  class="rounded-zf-sm border border-border px-2.5 py-1.5 text-xs text-placeholder"
                >
                  密码
                </div>
              </div>
              <div class="mt-4 rounded-zf-sm bg-zp py-1.5 text-center text-xs text-on-zp">登录</div>
            </div>
          </div>

          <div v-else class="zf-guest-preview__screen" aria-hidden="true">
            <div class="zf-guest-preview__card">
              <p
                class="break-words text-base font-semibold text-primary"
                :class="{ 'opacity-40': !previewTitle }"
              >
                {{ previewTitle || '提示标题' }}
              </p>
              <p
                class="mt-2 whitespace-pre-line break-words text-xs leading-5 text-regular"
                :class="{ 'opacity-40': !previewMessage }"
              >
                {{ previewMessage || '提示详细内容' }}
              </p>
              <span
                v-if="config.guestHomepageShowLoginButton"
                class="mt-5 inline-block rounded-zf-sm bg-zp px-3.5 py-1.5 text-xs text-on-zp"
              >
                前往登录
              </span>
            </div>
          </div>
        </figure>
      </div>
    </div>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import type { InputInstance } from 'element-plus'
import ZEmptyState from '~/components/ZEmptyState.vue'
import EyeIcon from '~icons/heroicons/eye'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingField from '~/components/admin/shared/AdminSettingField.vue'
import ZInfoCard from '~/components/ZInfoCard.vue'
import FileTypeIcon from '~/components/FileTypeIcon.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import { ACCESS_SECTION_HUES, useAccessFieldChanges } from '../access-fields'

export interface GuestConfigModel {
  guestHomepageMode: string
  guestHomepageScope: string
  guestHomepageTitle: string
  guestHomepageMessage: string
  guestHomepageShowLoginButton: boolean
  guestIndexHtml: string
}

const config = defineModel<GuestConfigModel>('config', { required: true })
const formId = useId()
const changes = useAccessFieldChanges()

const scopeOptions = [
  { label: '文件首页', value: 'fileHome' },
  { label: '分享链接', value: 'share' },
  { label: '两者都生效', value: 'all' },
]

const previewTitle = computed(() => config.value.guestHomepageTitle?.trim())
const previewMessage = computed(() => config.value.guestHomepageMessage?.trim())

const PREVIEW_FILES = [
  { name: '项目文档', icon: 'file-type-folder' },
  { name: '设计稿', icon: 'file-type-folder' },
  { name: '季度报告.pdf', icon: 'file-type-pdf' },
  { name: '会议纪要.docx', icon: 'file-type-doc' },
  { name: '封面.png', icon: 'file-type-image' },
]

const htmlView = ref<'edit' | 'preview'>('edit')
const htmlEditor = ref<InputInstance>()
const editHtml = async () => {
  htmlView.value = 'edit'
  await nextTick()
  htmlEditor.value?.focus()
}

const htmlViewOptions = [
  { label: '编辑', value: 'edit' },
  { label: '预览', value: 'preview' },
]

const modeOptions = [
  { label: '浏览文件', value: 'default' },
  { label: '跳转登录', value: 'redirectLogin' },
  { label: '自定义提示', value: 'customText' },
  { label: '自定义页面', value: 'customHtml' },
]
</script>

<style scoped>
.zf-guest-content {
  container-type: inline-size;
  padding: 1rem var(--zf-admin-setting-row-px, 1.25rem);
}

.zf-guest-split {
  @apply grid gap-x-10 gap-y-5;
}

@container (min-width: 40rem) {
  .zf-guest-split {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.zf-guest-preview {
  @apply flex min-w-0 flex-col rounded-zf-lg bg-zf-tile p-3;
}

.zf-guest-preview__screen {
  @apply flex min-h-48 flex-1 items-center justify-center rounded-zf-sm border border-border bg-surface p-5;
}

.zf-guest-preview__screen--page {
  @apply block overflow-hidden p-0;
}

.zf-guest-html-preview {
  @apply overflow-hidden rounded-zf-md border border-zf-edge bg-surface;
}

.zf-guest-preview__card {
  @apply w-full max-w-xs rounded-zf-md border border-border-light bg-surface p-5 text-left shadow-zf-card;
}
</style>
