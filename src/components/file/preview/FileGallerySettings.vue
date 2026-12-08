<template>
  <div class="zf-gallery-settings" :class="`zf-gallery-settings--${presentation}`">
    <section class="zf-gallery-settings__section">
      <h3 :id="`${id}-layout`" class="zf-gallery-settings__heading">排列方式</h3>
      <div class="zf-gallery-settings__fields">
        <div
          class="zf-gallery-settings__choices"
          role="radiogroup"
          :aria-labelledby="`${id}-layout`"
        >
          <label
            v-for="option in galleryLayoutOptions"
            :key="option.value"
            class="group min-w-0 cursor-pointer"
          >
            <input
              v-model="gallery.layout"
              type="radio"
              :name="`${id}-layout`"
              :value="option.value"
              class="peer sr-only"
              :data-testid="`gallery-layout-${option.value}`"
            />
            <span
              class="zf-gallery-settings__option"
              :class="{ 'is-selected': gallery.layout === option.value }"
            >
              <span
                class="zf-gallery-settings__layout-diagram"
                :class="`zf-gallery-settings__layout-diagram--${option.value}`"
                aria-hidden="true"
                ><i v-for="n in 6" :key="n"></i
              ></span>
              <span>{{ option.label }}</span>
            </span>
          </label>
        </div>
        <p class="mt-2 text-xs leading-5 text-secondary">{{ layoutDescription }}</p>
        <div v-if="gallery.layout !== 'rows'" class="mt-4">
          <div class="zf-gallery-settings__field-heading">
            <span :id="`${id}-columns`">每行列数</span><span>{{ gallery.column }} 列</span>
          </div>
          <el-slider
            v-model="gallery.column"
            :min="1"
            :max="12"
            :aria-labelledby="`${id}-columns`"
            data-testid="gallery-columns"
          />
        </div>
        <div v-else class="mt-4">
          <div class="zf-gallery-settings__field-heading">
            <span :id="`${id}-row-height`">图片高度</span
            ><span>{{ gallery.targetRowHeight }}px</span>
          </div>
          <el-slider
            v-model="gallery.targetRowHeight"
            :min="120"
            :max="400"
            :step="10"
            :aria-labelledby="`${id}-row-height`"
            data-testid="gallery-row-height"
          />
        </div>
        <div v-if="gallery.layout === 'grid'" class="mt-4">
          <div :id="`${id}-ratio`" class="mb-2 text-sm">缩略图比例</div>
          <div
            class="zf-gallery-settings__ratios"
            role="radiogroup"
            :aria-labelledby="`${id}-ratio`"
          >
            <label v-for="option in ratioOptions" :key="option.value" class="flex-1 cursor-pointer">
              <input
                v-model="gallery.gridRatio"
                type="radio"
                :name="`${id}-ratio`"
                :value="option.value"
                class="peer sr-only"
              />
              <span
                class="block rounded-zf-sm px-2 py-2 text-center text-xs peer-checked:bg-surface peer-checked:text-zp peer-checked:shadow-sm peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-zp"
                >{{ option.label }}</span
              >
            </label>
          </div>
        </div>
      </div>
    </section>
    <section class="zf-gallery-settings__section">
      <h3 :id="`${id}-info`" class="zf-gallery-settings__heading">文件信息</h3>
      <div class="zf-gallery-settings__fields">
        <div class="zf-gallery-settings__choices" role="radiogroup" :aria-labelledby="`${id}-info`">
          <label
            v-for="option in galleryInfoOptions"
            :key="option.value"
            class="group min-w-0 cursor-pointer"
          >
            <input
              v-model="infoDisplay"
              type="radio"
              :name="`${id}-info`"
              :value="option.value"
              class="peer sr-only"
              :data-testid="`gallery-info-${option.value}`"
            />
            <span
              class="zf-gallery-settings__option zf-gallery-settings__option--text"
              :class="{ 'is-selected': infoDisplay === option.value }"
            >
              <span>{{ option.label }}</span>
            </span>
          </label>
        </div>
        <div class="mt-4 flex items-center justify-between gap-3">
          <span class="text-sm" :class="{ 'text-secondary': !gallery.showInfo }">显示文件大小</span
          ><el-switch
            v-model="gallery.showSize"
            :disabled="!gallery.showInfo"
            aria-label="显示文件大小"
            data-testid="gallery-show-size"
          />
        </div>
      </div>
    </section>
    <section class="zf-gallery-settings__section">
      <div class="zf-gallery-settings__section-heading">
        <h3 class="zf-gallery-settings__heading">图片间距</h3>
        <el-checkbox
          v-model="gallery.syncSpacing"
          size="small"
          aria-label="同步调整横纵间距"
          data-testid="gallery-sync-spacing"
          @change="onSyncSpacingChange"
          >同步调整</el-checkbox
        >
      </div>
      <div class="zf-gallery-settings__fields">
        <div class="zf-gallery-settings__field-heading">
          <span :id="`${id}-column-spacing`">横向间距</span
          ><span>{{ gallery.columnSpacing }}px</span>
        </div>
        <el-slider
          v-model="columnSpacing"
          :min="0"
          :max="Math.max(100, gallery.columnSpacing)"
          :aria-labelledby="`${id}-column-spacing`"
          data-testid="gallery-column-spacing"
        />
        <div class="zf-gallery-settings__field-heading mt-3">
          <span :id="`${id}-row-spacing`">纵向间距</span><span>{{ gallery.rowSpacing }}px</span>
        </div>
        <el-slider
          v-model="rowSpacing"
          :min="0"
          :max="Math.max(100, gallery.rowSpacing)"
          :aria-labelledby="`${id}-row-spacing`"
          data-testid="gallery-row-spacing"
        />
      </div>
    </section>
    <section class="zf-gallery-settings__section">
      <h3 class="zf-gallery-settings__heading">图片加载</h3>
      <div class="zf-gallery-settings__fields">
        <div class="zf-gallery-settings__field-heading">
          <span :id="`${id}-image-concurrency`">同时加载数量</span>
          <span>{{ gallery.imageConcurrency }} 张</span>
        </div>
        <el-slider
          v-model="gallery.imageConcurrency"
          :min="1"
          :max="20"
          :step="1"
          :aria-labelledby="`${id}-image-concurrency`"
          data-testid="gallery-image-concurrency"
        />
        <p class="mt-2 text-xs leading-5 text-secondary">画廊、大图预览和缩略图共用此上限。</p>
      </div>
    </section>
    <section class="zf-gallery-settings__section">
      <h3 class="zf-gallery-settings__heading">外观</h3>
      <div class="zf-gallery-settings__fields">
        <div class="zf-gallery-settings__field-heading">
          <span :id="`${id}-content-padding`">四周留白</span
          ><span>{{ gallery.contentPadding }}px</span>
        </div>
        <el-slider
          v-model="gallery.contentPadding"
          :min="0"
          :max="100"
          :aria-labelledby="`${id}-content-padding`"
          data-testid="gallery-content-padding"
        />
        <div class="zf-gallery-settings__field-heading mt-3">
          <span :id="`${id}-frame-width`">相框留白</span><span>{{ gallery.frameWidth }}px</span>
        </div>
        <el-slider
          v-model="gallery.frameWidth"
          :min="0"
          :max="32"
          aria-label="相框留白"
          data-testid="gallery-frame-width"
        />
        <div class="mt-4 flex items-center justify-between gap-3">
          <span class="text-sm">圆角封面</span
          ><el-switch v-model="gallery.roundedBorder" aria-label="圆角封面" />
        </div>
        <div
          v-if="gallery.layout === 'masonry'"
          class="mt-4 flex items-center justify-between gap-3"
        >
          <span class="text-sm">超长图裁切</span
          ><el-switch v-model="gallery.cropLongImage" aria-label="超长图裁切" />
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue'
import useSetting from '~/composables/header/useSetting'
import {
  galleryInfoOptions,
  galleryLayoutOptions,
  updateGallerySpacing,
} from '~/utils/gallery-settings'

withDefaults(defineProps<{ presentation?: 'panel' | 'preference' }>(), {
  presentation: 'panel',
})

const id = useId()
const { zfileSettingCache } = useSetting()
const gallery = computed(() => zfileSettingCache.value.gallery)
const layoutDescription = computed(
  () => galleryLayoutOptions.find((option) => option.value === gallery.value.layout)?.description
)
const ratioOptions = [
  { value: 'square', label: '正方形' },
  { value: 'landscape', label: '横向' },
  { value: 'portrait', label: '竖向' },
]
const infoDisplay = computed({
  get: () => (gallery.value.showInfo ? gallery.value.showInfoMode : 'hidden'),
  set: (value: string) => {
    gallery.value.showInfo = value !== 'hidden'
    if (value !== 'hidden') gallery.value.showInfoMode = value
  },
})
const columnSpacing = computed({
  get: () => gallery.value.columnSpacing,
  set: (value: number) => updateGallerySpacing(gallery.value, 'columnSpacing', value),
})
const rowSpacing = computed({
  get: () => gallery.value.rowSpacing,
  set: (value: number) => updateGallerySpacing(gallery.value, 'rowSpacing', value),
})
const onSyncSpacingChange = () => {
  if (gallery.value.syncSpacing)
    updateGallerySpacing(gallery.value, 'columnSpacing', gallery.value.columnSpacing)
}
</script>

<style scoped lang="scss">
.zf-gallery-settings {
  @apply text-regular;
  &__section {
    @apply border-b border-border py-6 first:pt-0 last:border-0 last:pb-0;
  }
  &__heading {
    @apply mb-4 text-sm font-semibold text-primary;
  }
  &__section-heading {
    @apply mb-3 flex items-center justify-between gap-3;
    .zf-gallery-settings__heading {
      @apply mb-0;
    }
  }
  &__choices {
    @apply grid grid-cols-3 gap-3;
  }
  &__option {
    @apply flex min-h-20 flex-col items-center justify-center gap-3 rounded-zf-md border border-border bg-surface px-1 py-4 text-xs text-secondary transition-colors duration-150;
    .group:hover & {
      @apply border-zp/50;
    }
    .peer:focus-visible + & {
      @apply outline outline-2 outline-offset-2 outline-zp;
    }
    &.is-selected {
      @apply border-zp bg-zp/5 text-zp;
    }
  }
  &__option--text {
    @apply min-h-10 py-2;
  }
  &__field-heading {
    @apply flex items-center justify-between gap-2 text-sm;
    span:last-child {
      @apply text-xs tabular-nums text-zp;
    }
  }
  &__ratios {
    @apply flex rounded-zf-md border border-border bg-page p-1;
  }
  &__layout-diagram {
    display: grid;
    width: 42px;
    height: 30px;
    gap: 3px;
    i {
      @apply block rounded-sm bg-current opacity-50;
    }
    &--grid {
      grid-template-columns: repeat(3, 1fr);
      grid-template-rows: repeat(2, 1fr);
    }
    &--masonry {
      grid-template-columns: repeat(3, 1fr);
      grid-template-rows: repeat(5, 1fr);
      i:nth-child(1) {
        grid-area: 1 / 1 / 4 / 2;
      }
      i:nth-child(2) {
        grid-area: 1 / 2 / 3 / 3;
      }
      i:nth-child(3) {
        grid-area: 1 / 3 / 4 / 4;
      }
      i:nth-child(4) {
        grid-area: 4 / 1 / 6 / 2;
      }
      i:nth-child(5) {
        grid-area: 3 / 2 / 6 / 3;
      }
      i:nth-child(6) {
        grid-area: 4 / 3 / 6 / 4;
      }
    }
    &--rows {
      grid-template-columns: repeat(7, 1fr);
      grid-template-rows: repeat(2, 1fr);
      i {
        grid-column: span 2;
      }
      i:first-child,
      i:last-child {
        grid-column: span 3;
      }
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .zf-gallery-settings__option {
    transition: none;
  }
}
</style>
