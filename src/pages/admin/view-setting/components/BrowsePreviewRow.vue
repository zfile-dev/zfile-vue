<template>
  <div role="row" :class="{ 'bg-zp/10': selected }">
    <div role="cell" class="flex justify-center">
      <el-checkbox
        size="small"
        :model-value="selected"
        :aria-label="'选择 ' + entry.name"
        @change="emit('select')"
      />
    </div>
    <div
      role="cell"
      class="flex min-w-0 items-center gap-2"
      :data-preview-target="entry.encrypted && !showLock ? 'lock' : undefined"
      :data-testid="entry.encrypted ? 'admin-folder-lock-preview' : undefined"
    >
      <FileTypeIcon :name="'file-type-' + getFileIconName(entry)" class="size-5 shrink-0" />
      <div class="min-w-0 flex-1">
        <div class="flex min-w-0 items-center gap-1">
          <FileDisplayName
            class="min-w-0 truncate text-sm"
            :name="entry.name"
            :preserve-tail="entry.type === 'FILE'"
          />
          <span
            v-if="entry.encrypted && showLock"
            role="img"
            aria-label="此文件夹需要密码"
            data-preview-target="lock"
            class="relative inline-flex size-4 shrink-0 items-center justify-center text-warning"
          >
            <i-heroicons-lock-closed class="size-4" />
            <span class="absolute inset-x-0 -bottom-0.5 h-px" data-preview-anchor />
          </span>
          <FavoriteStar
            v-if="showFavorite"
            class="zf-preview-row__favorite"
            :class="{ 'zf-preview-row__favorite--inline': mobile }"
            :favorited="favorited"
            :aria-label="(favorited ? '取消收藏 ' : '收藏 ') + entry.name"
            data-preview-branch="favorite"
            :data-preview-branch-preferred="favorited || undefined"
            @toggle="emit('favorite')"
          />
        </div>
        <div v-if="mobile" class="truncate text-xs text-secondary">
          {{ entry.type === 'FOLDER' ? '文件夹' : '文件 · ' + size }}
        </div>
      </div>
      <span
        v-if="mobile && showMenu"
        class="flex size-8 shrink-0 items-center justify-center text-secondary"
        aria-hidden="true"
      >
        <i-lucide-ellipsis class="size-4" />
      </span>
    </div>
    <template v-if="!mobile">
      <div role="cell" class="zf-preview-row__metadata truncate text-secondary">
        {{ entry.time }}
      </div>
      <div role="cell" class="zf-preview-row__metadata truncate text-right text-secondary">
        {{ size }}
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import FileTypeIcon from '~/components/FileTypeIcon.vue'
import FavoriteStar from '~/components/file/view/FavoriteStar.vue'
import FileDisplayName from '~/components/file/view/FileDisplayName.vue'
import { fileSizeFilter, getFileIconName } from '~/utils'
import type { PreviewFile } from '../view-preview-files'

const props = defineProps<{
  entry: PreviewFile
  mobile: boolean
  selected: boolean
  favorited: boolean
  showFavorite: boolean
  showLock: boolean
  showMenu: boolean
}>()
const emit = defineEmits<{ select: []; favorite: [] }>()
const size = computed(() => fileSizeFilter(props.entry, null, props.entry.size))
</script>

<style scoped>
.zf-preview-row__favorite {
  @apply ml-auto opacity-0 transition-opacity motion-reduce:transition-none;
}
.zf-preview-row__favorite--inline {
  @apply ml-0 opacity-100;
}
.zf-preview-row__favorite:is(.is-favorited, :focus-visible),
[role='row']:hover .zf-preview-row__favorite,
.zf-favorite-preview--highlight .zf-preview-row__favorite {
  @apply opacity-100;
}
@container file-preview (max-width: 35rem) {
  .zf-preview-row__metadata {
    display: none;
  }
}
@media (pointer: coarse) {
  .zf-preview-row__favorite {
    @apply opacity-100;
  }
}
</style>
