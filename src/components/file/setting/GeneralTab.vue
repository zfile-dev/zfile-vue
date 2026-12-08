<template>
  <div class="zf-file-preference__panel">
    <section v-if="isMobile" class="zf-file-preference__section">
      <h2 class="zf-file-preference__heading">存储源</h2>
      <ZPinyinSelect
        v-model="currentStorageKey"
        class="w-full"
        filterable
        placeholder="请选择存储源"
        aria-label="存储源"
      >
        <el-option
          v-for="item in storageList"
          :key="item.key"
          :label="item.name"
          :value="item.key"
        />
      </ZPinyinSelect>
    </section>
    <section class="zf-file-preference__section">
      <h2 class="zf-file-preference__heading">文件视图</h2>
      <div class="grid grid-cols-3 gap-3" role="radiogroup" aria-label="文件视图">
        <label v-for="option in viewOptions" :key="option.value" class="cursor-pointer">
          <input
            type="radio"
            :name="`${id}-view`"
            :value="option.value"
            :checked="currentViewType === option.value"
            class="peer sr-only"
            :data-testid="`preference-view-${option.value}`"
            @change="switchViewType(option.value)"
          />
          <span class="zf-file-preference__view-option">
            <component :is="option.icon" class="h-7 w-7" aria-hidden="true" />
            <span>{{ option.label }}</span>
          </span>
        </label>
      </div>
      <div class="mt-5">
        <div class="zf-file-preference__field-heading">
          <span :id="`${id}-icon-size`">图标大小</span>
          <span>{{ iconSizeMarks[zfileSettingCache.view.size] }}</span>
        </div>
        <el-slider
          v-model="zfileSettingCache.view.size"
          :step="1"
          :min="1"
          :max="3"
          :show-tooltip="false"
          :marks="iconSizeMarks"
          :aria-labelledby="`${id}-icon-size`"
          class="zf-file-preference__slider"
          data-testid="preference-icon-size"
        />
      </div>
      <div class="mt-8">
        <div class="zf-file-preference__field-heading">
          <span :id="`${id}-breadcrumb-size`">面包屑大小</span>
          <span>{{ breadcrumbSizeMarks[breadcrumbSize] }}</span>
        </div>
        <el-slider
          v-model="breadcrumbSize"
          :step="1"
          :min="1"
          :max="3"
          :show-tooltip="false"
          :marks="breadcrumbSizeMarks"
          :aria-labelledby="`${id}-breadcrumb-size`"
          class="zf-file-preference__slider"
          data-testid="preference-breadcrumb-size"
        />
      </div>
      <div class="h-5" aria-hidden="true"></div>
    </section>
    <section class="zf-file-preference__section">
      <h2 class="zf-file-preference__heading">系统</h2>
      <button
        type="button"
        class="zf-file-preference__action-row"
        aria-haspopup="dialog"
        data-testid="preference-password-cache"
        @click="pwdCacheDialogVisible = true"
      >
        <span class="zf-file-preference__icon-tile"
          ><i-heroicons-key class="h-4 w-4" aria-hidden="true"
        /></span>
        <span class="zf-file-preference__info">
          <span class="zf-file-preference__label">密码缓存管理</span>
          <span class="zf-file-preference__description">查看和清除已保存的文件夹密码</span>
        </span>
        <span class="shrink-0 text-xs tabular-nums text-secondary">{{ pwdCacheCount }} 条</span>
        <i-heroicons-chevron-right class="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
      </button>
      <div class="zf-file-preference__row border-t border-border">
        <span
          class="zf-file-preference__back-top-icon"
          :class="
            zfileSettingCache.gallery.showBackTop ? 'bg-zp/10 text-zp' : 'bg-zf-tile text-secondary'
          "
        >
          <i-heroicons-arrow-up class="h-4 w-4" aria-hidden="true" />
        </span>
        <div class="zf-file-preference__info">
          <span class="zf-file-preference__label">显示回到顶部</span>
        </div>
        <el-switch
          v-model="zfileSettingCache.gallery.showBackTop"
          aria-label="显示回到顶部"
          data-testid="preference-back-top"
        />
      </div>
    </section>
    <ClearPwdCacheDialog v-model="pwdCacheDialogVisible" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import ClearPwdCacheDialog from '~/components/file/ClearPwdCacheDialog.vue'
import ZPinyinSelect from '~/components/ZPinyinSelect.vue'
import useFilePwd from '~/composables/file/useFilePwd'
import useSetting from '~/composables/header/useSetting'
import useHeaderStorageList from '~/composables/header/useHeaderStorageList'
import useGalleryViewMode from '~/composables/file/useGalleryViewMode'
import useFileDataStore from '~/stores/file-data'
import { isMobile } from '~/utils'
import Bars3Icon from '~icons/heroicons/bars-3'
import Squares2x2Icon from '~icons/heroicons/squares-2x2'
import PhotoIcon from '~icons/heroicons/photo'

type ViewType = 'table' | 'card' | 'gallery'
const id = useId()
const { zfileSettingCache } = useSetting()
const { currentStorageKey, storageList } = useHeaderStorageList()
const fileDataStore = useFileDataStore()
const { setGalleryModeManually } = useGalleryViewMode()
const { getPwdCacheList } = useFilePwd()
const pwdCacheDialogVisible = ref(false)
const pwdCacheCount = computed(() => getPwdCacheList().length)
const currentViewType = computed(() =>
  fileDataStore.imgMode ? 'gallery' : zfileSettingCache.value.view.type
)
const viewOptions = [
  { value: 'table', label: '列表', icon: Bars3Icon },
  { value: 'card', label: '网格', icon: Squares2x2Icon },
  { value: 'gallery', label: '画廊', icon: PhotoIcon },
] satisfies { value: ViewType; label: string; icon: typeof Bars3Icon }[]
const iconSizeMarks = { 1: '小', 2: '中', 3: '大' }
const breadcrumbSizeMarks = { 1: '紧凑', 2: '默认', 3: '宽松' }
const breadcrumbSize = computed({
  get: () => {
    const value = zfileSettingCache.value.view.breadcrumbSize
    return value === 1 || value === 3 ? value : 2
  },
  set: (value: 1 | 2 | 3) => {
    zfileSettingCache.value.view.breadcrumbSize = value
  },
})
const switchViewType = (targetType: ViewType) => {
  if (targetType === 'gallery') setGalleryModeManually(true)
  else {
    zfileSettingCache.value.view.type = targetType
    setGalleryModeManually(false)
  }
}
</script>

<style lang="scss" scoped>
@use './setting-shared.scss' as *;

.zf-file-preference {
  &__view-option {
    @apply flex min-h-20 flex-col items-center justify-center gap-3 rounded-zf-md border border-border bg-surface py-4 text-xs font-medium text-secondary transition-colors duration-150;
    .peer:checked + & {
      @apply border-zp bg-zp/5 text-zp;
    }
    .peer:focus-visible + & {
      @apply outline outline-2 outline-offset-2 outline-zp;
    }
  }
  &__field-heading {
    @apply flex items-center justify-between gap-3 text-sm;
    span:last-child {
      @apply text-xs text-zp;
    }
  }
  &__slider {
    --el-slider-height: 4px;
    --el-slider-button-size: 16px;
  }
  &__action-row {
    @apply -mx-2 flex w-full items-center gap-3 rounded-zf-md px-2 py-3 text-left transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
    width: calc(100% + 1rem);
  }
  &__icon-tile {
    @apply flex h-8 w-8 shrink-0 items-center justify-center rounded-zf-md bg-zf-tile text-secondary;
  }
  &__back-top-icon {
    @apply flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-150;
    svg {
      @apply transition-transform duration-150;
    }
  }
  &__row:hover &__back-top-icon svg {
    @apply -translate-y-0.5;
  }
}
@media (prefers-reduced-motion: reduce) {
  .zf-file-preference__view-option,
  .zf-file-preference__action-row,
  .zf-file-preference__back-top-icon,
  .zf-file-preference__back-top-icon svg {
    transition: none;
    transform: none;
  }
}
</style>
