<template>
  <section
    aria-label="站点预览"
    class="flex flex-col overflow-hidden rounded-zf-lg border border-border-light bg-page"
    data-testid="admin-site-appearance-preview"
  >
    <header class="flex items-end gap-3 border-b border-border-light bg-zf-tile px-3 pt-1.5">
      <div class="flex shrink-0 items-center gap-1.5 self-stretch" aria-hidden="true">
        <span class="size-2.5 rounded-full bg-danger/85"></span>
        <span class="size-2.5 rounded-full bg-warning/85"></span>
        <span class="size-2.5 rounded-full bg-success/85"></span>
      </div>
      <div
        class="flex min-w-0 max-w-full items-center gap-1 rounded-t-zf-md border border-b-0 border-border-light bg-surface px-1.5 py-0.5"
        data-site-preview-target="identity"
        data-site-preview-anchor="center"
        :data-highlighted="activeControl === 'identity' || undefined"
      >
        <button
          type="button"
          class="zf-site-appearance-preview__target px-1"
          aria-label="编辑站点图标"
          title="编辑站点图标"
          @click="emit('edit', 'faviconUrl')"
        >
          <ZImage :src="favicon" alt="" class="size-4 shrink-0" fit="contain">
            <template #error>
              <i-heroicons-exclamation-triangle
                class="size-4 text-danger"
                aria-label="图标加载失败"
              />
            </template>
          </ZImage>
        </button>
        <button
          type="button"
          class="zf-site-appearance-preview__target min-w-0 max-w-60 gap-1 px-1.5 text-xs"
          :title="'编辑站点名称 · ' + siteTitle"
          @click="emit('edit', 'siteName')"
        >
          <span class="sr-only">编辑站点名称：</span>
          <span class="truncate">{{ siteTitle }}</span>
        </button>
      </div>
    </header>

    <template v-if="scene === 'home'">
      <div
        class="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 border-b border-border-light bg-surface px-3"
        data-testid="admin-header-layout-preview"
        :data-layout="single ? 'single' : 'dual'"
        data-site-preview-target="headerLayout"
        :data-highlighted="activeControl === 'headerLayout' || undefined"
      >
        <button
          type="button"
          class="zf-site-appearance-preview__target col-start-1 row-start-1 h-11 px-1.5"
          aria-label="编辑首页 Logo"
          :title="logoLinkDescription"
          data-site-preview-target="siteHomeLogo"
          :data-highlighted="activeControl === 'siteHomeLogo' || undefined"
          @click="emit('edit', 'siteHomeLogo')"
        >
          <ZImage :src="logo" alt="" class="h-6 max-w-16 sm:max-w-28" fit="contain">
            <template #error>
              <span class="flex items-center gap-1 text-xs text-danger">
                <i-heroicons-exclamation-triangle class="size-4 shrink-0" aria-hidden="true" />
                <span class="hidden sm:inline">Logo 加载失败</span>
              </span>
            </template>
          </ZImage>
        </button>

        <span
          v-if="!single"
          class="col-start-2 row-start-1 mx-auto flex h-6 w-full max-w-44 items-center gap-1.5 rounded-zf-sm bg-page px-2 text-xs text-secondary"
          aria-hidden="true"
        >
          <i-heroicons-magnifying-glass class="size-3.5 shrink-0" />
          搜索
        </span>

        <span v-if="!single" class="col-span-full row-start-2 border-t border-border-light"></span>

        <button
          type="button"
          class="zf-site-appearance-preview__target min-w-0 gap-1.5 justify-self-start px-1.5 text-xs"
          :class="single ? 'col-start-2 row-start-1' : 'col-span-2 col-start-1 row-start-3 my-1'"
          :title="'编辑根目录名称 · ' + rootName"
          data-site-preview-target="siteHomeName"
          :data-highlighted="activeControl === 'siteHomeName' || undefined"
          @click="emit('edit', 'siteHomeName')"
        >
          <i-heroicons-home class="size-3.5 shrink-0 text-secondary" aria-hidden="true" />
          <span class="sr-only">编辑根目录名称：</span>
          <span class="truncate font-medium">{{ rootName }}</span>
        </button>

        <span
          class="col-start-3 flex items-center gap-2.5 justify-self-end text-secondary"
          :class="single ? 'row-start-1' : 'row-start-3'"
          aria-hidden="true"
        >
          <i-heroicons-arrow-up-tray class="size-3.5" />
          <i-heroicons-ellipsis-horizontal class="size-4 max-sm:hidden" />
          <i-heroicons-magnifying-glass v-if="single" class="size-3.5" />
          <template v-if="single">
            <i-heroicons-sun class="size-3.5 max-sm:hidden" />
            <i-heroicons-user-circle class="size-4 max-sm:hidden" />
          </template>
        </span>

        <span
          v-if="!single"
          class="col-start-3 row-start-1 flex items-center gap-2.5 justify-self-end text-secondary"
          aria-hidden="true"
        >
          <i-heroicons-sun class="size-3.5" />
          <i-heroicons-user-circle class="size-4" />
        </span>
      </div>

      <div class="flex min-h-40 flex-1 flex-col bg-surface text-xs text-regular">
        <div class="flex items-center justify-between border-b border-border-light px-3 py-2">
          <span class="font-medium">全部 <span class="font-semibold tabular-nums">3</span></span>
          <span class="inline-flex items-center gap-2 text-secondary" aria-hidden="true">
            <i-heroicons-list-bullet class="size-3.5" />
            <GridIcon class="size-3.5" />
          </span>
        </div>
        <table class="w-full table-fixed text-left" aria-label="示例文件列表">
          <thead class="bg-zf-tile text-secondary">
            <tr>
              <th class="px-3 py-2 font-medium">文件名</th>
              <th class="w-20 px-3 py-2 text-right font-medium">大小</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border-light">
            <tr v-for="file in files" :key="file.name">
              <td class="px-3 py-2">
                <span class="flex min-w-0 items-center gap-2">
                  <FileTypeIcon :name="file.icon" class="size-4 shrink-0" />
                  <span class="truncate">{{ file.name }}</span>
                </span>
              </td>
              <td class="px-3 py-2 text-right tabular-nums text-secondary">{{ file.size }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <SiteFooterPreview :config="config" :scene="scene" :active-control="activeControl" />
    </template>

    <div v-else class="zf-site-appearance-preview__login grid min-h-64 bg-surface">
      <aside
        class="zf-site-appearance-preview__login-brand relative min-w-0 overflow-hidden bg-zfile-sidebar px-4 py-5"
        aria-hidden="true"
      >
        <div class="zf-site-appearance-preview__login-visual">
          <AuthVisualCard original-folder />
        </div>
        <p class="relative z-20 text-sm font-bold leading-snug text-zfile-sidebar-primary">
          多源存储<br />一站管理
        </p>
      </aside>
      <div class="relative flex min-w-0 flex-col justify-between">
        <i-heroicons-sun class="absolute right-3 top-3 size-4 text-secondary" aria-hidden="true" />
        <div
          class="mx-auto flex w-full max-w-64 flex-1 flex-col justify-center px-4 py-4 text-xs"
          aria-hidden="true"
        >
          <img :src="loginLogo" class="mx-auto mb-2 h-6 w-auto" alt="" />
          <p class="mb-2 text-center text-sm font-semibold text-primary">欢迎回来</p>
          <span class="mb-1 font-medium text-regular">账号</span>
          <span class="mb-2 rounded-zf-md border border-border px-2 py-1.5 text-placeholder"
            >请输入用户名或邮箱</span
          >
          <span class="mb-1 font-medium text-regular">密码</span>
          <span
            class="mb-2 flex justify-between rounded-zf-md border border-border px-2 py-1.5 text-placeholder"
            >请输入密码 <i-heroicons-eye class="size-3.5"
          /></span>
          <span class="rounded-zf-md bg-zp px-2 py-1.5 text-center font-medium text-on-zp"
            >登录</span
          >
        </div>
        <SiteFooterPreview :config="config" :scene="scene" :active-control="activeControl" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import GridIcon from '~icons/heroicons/squares-2x2'
import SiteFooterPreview from './SiteFooterPreview.vue'
import AuthVisualCard from '~/components/auth/AuthVisualCard.vue'
import FileTypeIcon from '~/components/FileTypeIcon.vue'
import type { SitePreviewScene } from '../site-fields'
import ZImage from '~/components/common/ZImage.vue'
import useSiteHomeLogo from '~/composables/useSiteHomeLogo'
import type { SiteConfigVO } from '~/types/admin-setting'

const props = defineProps<{
  config: SiteConfigVO
  activeControl: string
  scene: SitePreviewScene
}>()
const files = [
  { name: '公开资料', icon: 'file-type-folder', size: '—' },
  { name: '使用说明.pdf', icon: 'file-type-pdf', size: '1.2 MB' },
  { name: '更新记录.md', icon: 'file-type-md', size: '3.6 KB' },
]
const emit = defineEmits<{ edit: [field: string] }>()

const favicon = computed(() => props.config.faviconUrl?.trim() || '/favicon.svg')
const logo = useSiteHomeLogo(() => props.config.siteHomeLogo)
const loginLogo = useSiteHomeLogo(() => '')
const logoLinkDescription = computed(() => {
  const { siteHomeLogoLink, siteHomeLogoTargetMode } = props.config
  if (!siteHomeLogoLink) return '编辑首页 Logo'
  const mode = siteHomeLogoTargetMode === '_blank' ? '新标签页' : '当前页'
  return `首页 Logo · ${mode}打开 ${siteHomeLogoLink}`
})
const single = computed(() => props.config.headerLayout === 'single')
const siteTitle = computed(
  () => (props.config.siteName || 'ZFile') + (props.scene === 'home' ? ' | 首页' : ' | 登录')
)
const rootName = computed(() => props.config.siteHomeName || '首页')
</script>

<style scoped>
.zf-site-appearance-preview__target {
  @apply inline-flex min-h-8 items-center rounded-zf-sm text-primary transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

.zf-site-appearance-preview__target[data-highlighted],
[data-site-preview-target='headerLayout'][data-highlighted],
[data-site-preview-target='identity'][data-highlighted] {
  @apply bg-zp/10 text-zp ring-1 ring-inset ring-zp/30;
}
.zf-site-appearance-preview__login {
  grid-template-columns: minmax(0, 1fr);
}

.zf-site-appearance-preview__login-brand {
  @apply hidden;
}

.zf-site-appearance-preview__login-visual {
  --zf-login-visual-scale: 0.37;
  position: absolute;
  inset: calc(50% - 50% / var(--zf-login-visual-scale));
  transform: scale(var(--zf-login-visual-scale));
}

@container (min-width: 70rem) {
  .zf-site-appearance-preview__login-visual {
    --zf-login-visual-scale: 0.44;
  }
}

@container (min-width: 58rem) {
  .zf-site-appearance-preview__login {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  }

  .zf-site-appearance-preview__login-brand {
    @apply block;
  }
}
</style>
