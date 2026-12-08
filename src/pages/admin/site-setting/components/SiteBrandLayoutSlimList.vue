<template>
  <div
    class="grid gap-6 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]"
    :class="scene === 'home' ? 'lg:items-stretch' : 'lg:items-start'"
    @pointerover="hovered = controlKey($event.target)"
    @pointerleave="hovered = ''"
    @focusin="focused = controlKey($event.target)"
    @focusout="focused = controlKey($event.relatedTarget)"
  >
    <!-- 左栏：单列水平行 + 分割线分组 -->
    <div class="zf-slim-form min-w-0">
      <div class="divide-y divide-border-light">
        <!-- 分组 1：站点名称与图标 -->
        <div class="space-y-3 pb-4">
          <div data-site-preview-control="identity">
            <AdminSettingField
              :error="errorOf('siteName')"
              label="站点名称"
              label-for="siteName"
              required
              class="zf-slim-field"
            >
              <el-input id="siteName" v-model="config.siteName" placeholder="我的云盘" clearable />
            </AdminSettingField>
          </div>

          <div data-site-preview-control="identity">
            <SiteImageField
              v-model="config.faviconUrl"
              data-admin-search-field="站点图标"
              data-admin-search-keywords="Favicon 网站图标"
              label="站点图标"
              input-id="faviconUrl"
              :error="errorOf('faviconUrl')"
              accept="image/*,.ico"
              upload-test-id="admin-site-upload-favicon"
              hide-hint
              placeholder="图片链接或上传"
              class="zf-slim-field"
            />
          </div>
        </div>

        <!-- 分组 2（仅首页）：Logo、根目录与页头布局 -->
        <div v-if="scene === 'home'" class="space-y-3 py-4">
          <div data-site-preview-control="siteHomeLogo">
            <SiteImageField
              v-model="config.siteHomeLogo"
              data-admin-search-field="首页 Logo"
              label="首页 Logo"
              input-id="siteHomeLogo"
              upload-test-id="admin-site-upload-logo"
              hide-hint
              placeholder="图片链接或上传"
              class="zf-slim-field"
            />
          </div>

          <div data-site-preview-control="siteHomeLogo">
            <AdminSettingField
              label="Logo 链接"
              label-for="siteHomeLogoLink"
              data-admin-search-field="首页 Logo 跳转链接"
              class="zf-slim-field"
            >
              <el-input
                id="siteHomeLogoLink"
                v-model="config.siteHomeLogoLink"
                placeholder="点击 Logo 跳转地址（选填）"
                clearable
              />
            </AdminSettingField>
          </div>

          <div v-if="config.siteHomeLogoLink" data-site-preview-control="siteHomeLogo">
            <AdminSettingField
              label="打开方式"
              data-admin-search-field="首页 Logo 打开方式"
              class="zf-slim-field"
            >
              <ZFilterSegment
                v-model="config.siteHomeLogoTargetMode"
                :options="targetModeOptions"
                :responsive="false"
                aria-label="首页 Logo 打开方式"
                class="w-fit self-start justify-self-start"
              />
            </AdminSettingField>
          </div>

          <div data-site-preview-control="siteHomeName">
            <AdminSettingField label="根目录名称" label-for="siteHomeName" class="zf-slim-field">
              <el-input
                id="siteHomeName"
                v-model="config.siteHomeName"
                placeholder="首页"
                clearable
              />
            </AdminSettingField>
          </div>

          <div data-site-preview-control="headerLayout">
            <AdminSettingField label="页头布局" class="zf-slim-field">
              <ZFilterSegment
                v-model="config.headerLayout"
                :options="headerLayoutOptions"
                aria-label="页头布局"
                :responsive="false"
                class="w-fit self-start justify-self-start"
              />
            </AdminSettingField>
          </div>
        </div>

        <!-- 分组 3：备案与版权 -->
        <div
          id="site-setting-compliance"
          class="scroll-mt-20 space-y-3 pt-4"
          aria-label="页脚与备案"
          data-admin-search-section
        >
          <div data-site-preview-control="icp">
            <AdminSettingField
              label="ICP 备案号"
              label-for="icp"
              data-admin-search-keywords="页脚与备案"
              class="zf-slim-field"
            >
              <el-input id="icp" v-model="config.icp" placeholder="京ICP备12345678号" clearable />
            </AdminSettingField>
          </div>

          <template v-if="config.icp">
            <div data-site-preview-control="icp">
              <AdminSettingField
                label="备案链接"
                label-for="icpLink"
                data-admin-search-field="备案跳转链接"
                class="zf-slim-field"
              >
                <el-input
                  id="icpLink"
                  v-model="config.icpLink"
                  placeholder="留空默认跳转工信部"
                  clearable
                />
              </AdminSettingField>
            </div>

            <div v-if="scene === 'login'" data-site-preview-control="icp">
              <AdminSettingField
                label="登录页显示"
                label-for="loginShowIcp"
                data-admin-search-field="登录页显示备案号"
                class="zf-slim-field"
              >
                <div class="flex items-center gap-2.5">
                  <el-switch
                    id="loginShowIcp"
                    :model-value="config.loginShowIcp !== false"
                    aria-label="登录页显示备案号"
                    data-testid="admin-login-show-icp"
                    @update:model-value="config.loginShowIcp = Boolean($event)"
                  />
                  <span class="text-xs text-secondary">在登录页底部展示备案号</span>
                </div>
              </AdminSettingField>
            </div>
          </template>

          <ExtensionSlot
            name="admin.site-setting.compliance"
            :config="config"
            :scene="scene"
            class="zf-slim-field"
          />
        </div>
      </div>
    </div>

    <!-- 右栏：PC 下首页与左侧等高，登录页贴顶对齐 -->
    <div class="min-w-0" :class="scene === 'home' ? 'lg:flex lg:flex-col' : 'lg:sticky lg:top-20'">
      <SiteAppearancePreview
        :scene="scene"
        :config="config"
        :active-control="active"
        :class="{ 'lg:h-full': scene === 'home' }"
        @edit="focusField"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import AdminSettingField from '~/components/admin/shared/AdminSettingField.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import ExtensionSlot from '~/components/common/ExtensionSlot.vue'
import SiteAppearancePreview from './SiteAppearancePreview.vue'
import SiteImageField from './SiteImageField.vue'
import type { SiteAppearanceField, SitePreviewScene } from '../site-fields'
import type { SiteConfigVO } from '~/types/admin-setting'

defineProps<{
  scene: SitePreviewScene
  errorOf: (field: SiteAppearanceField) => string
}>()

const config = defineModel<SiteConfigVO>('config', { required: true })

const hovered = ref('')
const focused = ref('')
const active = computed(() => focused.value || hovered.value)

const controlKey = (target: EventTarget | null) =>
  target instanceof Element
    ? (target.closest<HTMLElement>('[data-site-preview-control]')?.dataset.sitePreviewControl ?? '')
    : ''

const focusField = (id: string) => {
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  el.focus()
}

const headerLayoutOptions = [
  { label: '双层导航', value: 'dual' },
  { label: '单行导航', value: 'single' },
]

const targetModeOptions = [
  { label: '新标签页', value: '_blank' },
  { label: '当前页', value: '_self' },
]
</script>

<style scoped>
@media (min-width: 640px) {
  .zf-slim-form :deep(.zf-slim-field.zf-admin-setting-field) {
    display: grid;
    grid-template-columns: 7.25rem minmax(0, 1fr);
    align-items: center;
    column-gap: 0.75rem;
    row-gap: 0.25rem;
  }

  .zf-slim-form :deep(.zf-slim-field > .zf-admin-setting-field__head) {
    @apply min-h-8;
  }

  .zf-slim-form :deep(.zf-slim-field > .zf-admin-setting-field__error),
  .zf-slim-form :deep(.zf-slim-field > .zf-admin-setting-field__hint) {
    grid-column: 2;
  }
}
</style>
