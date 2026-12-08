<template>
  <header
    class="zf-browse-preview-header bg-surface"
    :class="{ 'zf-browse-preview-header--single': single && !mobile }"
  >
    <div class="zf-browse-preview-header__global" aria-hidden="true">
      <img :src="zfileLogo" alt="" class="h-6 max-w-20 shrink-0 dark:hidden" />
      <img :src="zfileLogoDark" alt="" class="hidden h-6 max-w-20 shrink-0 dark:block" />
      <span class="h-4 w-px shrink-0 bg-border-light" />
      <span class="flex min-w-0 items-center gap-1 font-semibold text-primary">
        <span class="truncate">本地存储</span>
        <i-heroicons-chevron-down class="size-3 shrink-0 text-secondary" />
      </span>
    </div>
    <div class="zf-browse-preview-header__context" data-preview-fallback="favorite">
      <span class="flex min-w-0 items-center gap-1 text-secondary" aria-hidden="true">
        <i-heroicons-home-solid class="size-3.5 shrink-0" />首页
        <i-heroicons-chevron-right class="size-3 shrink-0" />
        <span class="truncate font-medium text-primary">本地存储</span>
      </span>
      <div class="ml-auto flex shrink-0 items-center gap-1 text-secondary">
        <span
          v-if="!mobile"
          class="zf-browse-preview-header__extra-actions flex items-center gap-1"
        >
          <span
            class="zf-browse-preview-header__action"
            role="img"
            aria-label="新建文件夹"
            title="新建文件夹"
          >
            <i-heroicons-folder-plus class="size-4" aria-hidden="true" />
          </span>
          <span class="zf-browse-preview-header__action" role="img" aria-label="上传" title="上传">
            <i-heroicons-arrow-up-tray class="size-4" aria-hidden="true" />
          </span>
        </span>
        <span
          class="zf-browse-preview-header__action"
          role="img"
          aria-label="我的分享"
          title="我的分享"
        >
          <i-heroicons-share class="size-4" aria-hidden="true" />
        </span>
        <span
          v-if="showFavorite"
          class="zf-browse-preview-header__action rounded-zf-sm border border-transparent"
          :class="{ 'border-zp/40 bg-zp/5 text-zp': highlightFavorite }"
          role="img"
          aria-label="我的收藏"
          title="我的收藏"
          data-preview-target="favorite"
          data-testid="admin-favorite-preview-entry"
        >
          <i-heroicons-star class="size-4" data-preview-anchor="bottom" aria-hidden="true" />
        </span>
        <span
          class="zf-browse-preview-header__action"
          role="img"
          aria-label="更多操作"
          title="更多操作"
        >
          <i-lucide-ellipsis class="size-4" aria-hidden="true" />
        </span>
      </div>
    </div>
    <span
      class="zf-browse-preview-header__account flex shrink-0 items-center gap-3 text-secondary"
      aria-hidden="true"
    >
      <i-heroicons-sun class="size-4" />
      <i-heroicons-user-circle class="size-5" />
    </span>
  </header>
</template>

<script setup lang="ts">
import zfileLogo from '~/assets/icons/zfile-horizontal.svg'
import zfileLogoDark from '~/assets/icons/zfile-horizontal-dark.svg'

defineProps<{
  mobile: boolean
  single: boolean
  showFavorite: boolean
  highlightFavorite: boolean
}>()
</script>

<style scoped>
.zf-browse-preview-header__global,
.zf-browse-preview-header__context {
  @apply flex min-w-0 items-center gap-2 border-b border-border-light px-3;
}
.zf-browse-preview-header {
  @apply relative;
}
.zf-browse-preview-header__global {
  @apply h-12 pr-20;
}
.zf-browse-preview-header__context {
  @apply h-11;
}
.zf-browse-preview-header__action {
  @apply flex size-7 shrink-0 items-center justify-center;
}
@container file-preview (max-width: 23rem) {
  .zf-browse-preview-header__extra-actions {
    display: none;
  }
}
.zf-browse-preview-header--single {
  @apply flex border-b border-border-light;
}
.zf-browse-preview-header--single > div {
  @apply h-12 border-b-0;
}
.zf-browse-preview-header__account {
  @apply pointer-events-none absolute right-3 top-0 h-12;
}
.zf-browse-preview-header--single .zf-browse-preview-header__context {
  @apply flex-1 pr-20;
}
.zf-browse-preview-header--single .zf-browse-preview-header__global {
  @apply pr-3;
}
</style>
