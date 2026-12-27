<template>
  <SitePreviewLinks id="site-setting-admin" aria-label="管理后台设置">
    <template #preview="{ active }">
      <section
        aria-label="后台侧栏预览"
        class="mx-auto max-w-72 overflow-hidden rounded-zf-lg border border-border-light bg-surface"
        data-testid="admin-sidebar-appearance-preview"
      >
        <div class="flex min-h-12 items-center gap-2 border-b border-border-light px-3">
          <img
            :src="logo"
            alt="ZFile"
            class="h-6 w-auto rounded-zf-sm"
            data-site-preview-target="siteAdminLogoTargetMode"
            :class="highlight(active === 'siteAdminLogoTargetMode')"
            :title="
              config.siteAdminLogoTargetMode === '_self'
                ? '在当前页打开前台首页'
                : '在新标签页打开前台首页'
            "
          />
          <span
            data-site-preview-target="siteAdminVersionOpenChangeLog"
            class="rounded-zf-sm px-1 text-xs font-semibold tabular-nums"
            :class="[
              highlight(active === 'siteAdminVersionOpenChangeLog'),
              config.siteAdminVersionOpenChangeLog ? 'text-primary' : 'text-placeholder',
            ]"
            :title="
              config.siteAdminVersionOpenChangeLog ? '版本更新提示已开启' : '版本更新提示已关闭'
            "
            >{{ constant.version }}</span
          >
        </div>
        <div class="space-y-1 px-2 py-2 text-xs" aria-hidden="true">
          <p class="flex items-center gap-2 px-2 py-1 text-regular">
            <DashboardIcon class="size-4 text-secondary" />仪表盘
          </p>
          <p class="flex items-center gap-2 rounded-zf-sm bg-zp/10 px-2 py-1 text-zp">
            <CogIcon class="size-4" />基础设置
          </p>
        </div>
      </section>
    </template>

    <template #left>
      <AdminSettingField
        data-site-preview-control="siteAdminLogoTargetMode"
        data-admin-search-keywords="后台 Logo 打开前台首页 点击Logo"
        label="Logo 跳转首页"
        class="zf-site-preview-field"
      >
        <ZFilterSegment
          v-model="config.siteAdminLogoTargetMode"
          :options="targetModeOptions"
          :responsive="false"
          aria-label="点击后台 Logo 时打开首页的方式"
          class="zf-site-preview-segment justify-self-end"
        />
      </AdminSettingField>
    </template>

    <template #right>
      <AdminSettingField
        data-site-preview-control="siteAdminVersionOpenChangeLog"
        label="版本更新提示"
        label-for="admin-version-update"
        class="zf-site-preview-field"
      >
        <el-switch
          id="admin-version-update"
          v-model="config.siteAdminVersionOpenChangeLog"
          aria-label="版本更新提示"
          title="开启后，升级时提示新特性，点击后台版本号可查看新特性和更新日志"
          class="justify-self-end"
        />
      </AdminSettingField>
    </template>
  </SitePreviewLinks>
</template>

<script setup lang="ts">
import AdminSettingField from '~/components/admin/shared/AdminSettingField.vue'
import SitePreviewLinks from './SitePreviewLinks.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import useSiteHomeLogo from '~/composables/useSiteHomeLogo'
import { constant } from '~/constant'
import CogIcon from '~icons/heroicons/cog-6-tooth'
import DashboardIcon from '~icons/heroicons/squares-plus'
import type { SiteConfigVO } from '~/types/admin-setting'

const targetModeOptions = [
  { label: '新标签页', value: '_blank' },
  { label: '当前页', value: '_self' },
]

const config = defineModel<SiteConfigVO>('config', { required: true })
const logo = useSiteHomeLogo(() => '')
const highlight = (active: boolean) => (active ? 'bg-zp/10 ring-1 ring-zp/30' : '')
</script>
