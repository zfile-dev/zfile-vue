<template>
  <div class="zf-video-playlist" :class="`zf-video-playlist--${variant}`">
    <div class="zf-video-playlist__head">
      <div class="min-w-0">
        <p class="truncate text-sm font-semibold text-primary">
          {{ variant === 'mobile' ? '选集' : '播放列表' }}
        </p>
        <p class="mt-0.5 text-xs text-secondary">
          {{ currentIndexLabel }}
        </p>
      </div>
      <div class="flex shrink-0 items-center gap-1">
        <button
          v-if="tracks.length > 1"
          type="button"
          class="zf-btn-action zf-video-playlist__tool"
          :class="{ 'is-active': searchVisible }"
          aria-label="搜索视频"
          data-testid="video-playlist-search"
          @click="toggleSearch"
        >
          <i-material-symbols-search-rounded />
        </button>
        <button
          v-if="variant === 'mobile' && tracks.length > 1"
          type="button"
          class="zf-btn-action zf-video-playlist__tool"
          :aria-label="expanded ? '收起列表' : '展开列表'"
          @click="expanded = !expanded"
        >
          <i-material-symbols-expand-more-rounded
            class="transition-transform duration-300"
            :class="{ 'rotate-180': expanded }"
          />
        </button>
        <button
          v-if="variant === 'sidebar'"
          type="button"
          class="zf-btn-action zf-video-playlist__tool"
          aria-label="收起播放列表"
          data-testid="video-playlist-collapse"
          @click="emit('close')"
        >
          <i-material-symbols-close-rounded />
        </button>
      </div>
    </div>

    <div v-if="searchVisible" class="zf-video-playlist__search">
      <el-input
        ref="searchInputRef"
        v-model="keyword"
        placeholder="搜索视频"
        size="default"
        clearable
      >
        <template #prefix>
          <i-material-symbols-search-rounded class="text-placeholder" />
        </template>
      </el-input>
    </div>

    <ZEmptyState
      v-if="!filteredTracks.length"
      :illustration="keyword.trim() ? 'search' : 'video-playlist'"
      :label="keyword.trim() ? '未找到相关视频' : '当前目录仅此一个视频'"
      :description="keyword.trim() ? '换个关键词试试' : '同目录的其他视频会显示在这里'"
      compact
    />

    <div v-else-if="isRailMode" class="zf-video-playlist__rail-wrap">
      <div ref="viewport" class="zf-video-playlist__rail" @keydown="navigate">
        <div v-if="before" aria-hidden="true" :style="before" />
        <button
          v-for="{ item: track, index } in rows"
          :key="track.name"
          :data-media-index="index"
          type="button"
          class="zf-video-playlist__card"
          :class="{ 'is-current': track.name === currentName }"
          :data-file-name="track.name"
          @click="emit('select', track)"
        >
          <span class="flex items-center justify-between">
            <span class="text-xs font-semibold tabular-nums">
              {{ String(indexOf(track) + 1).padStart(2, '0') }}
            </span>
            <VideoPlaylistEqualizer v-if="track.name === currentName" />
          </span>
          <span class="line-clamp-2 text-left text-xs leading-tight">{{ track.name }}</span>
        </button>
        <div v-if="after" aria-hidden="true" :style="after" />
      </div>
      <div class="zf-video-playlist__rail-fade"></div>
    </div>

    <div v-else ref="viewport" class="zf-video-playlist__list zf-scrollbar" @keydown="navigate">
      <div v-if="before" aria-hidden="true" :style="before" />
      <button
        v-for="{ item: track, index } in rows"
        :key="track.name"
        :data-media-index="index"
        type="button"
        class="zf-video-playlist__row"
        :class="{ 'is-current': track.name === currentName }"
        :data-file-name="track.name"
        @click="emit('select', track)"
      >
        <span class="zf-video-playlist__index">
          <VideoPlaylistEqualizer v-if="track.name === currentName" />
          <span v-else class="tabular-nums">{{ indexOf(track) + 1 }}</span>
        </span>
        <span class="zf-video-playlist__name">{{ track.name }}</span>
        <span v-if="track.hasSubtitle || track.hasDanmuku" class="flex shrink-0 items-center gap-1">
          <span v-if="track.hasSubtitle" class="zf-video-playlist__chip" title="含字幕">字幕</span>
          <span
            v-if="track.hasDanmuku"
            class="zf-video-playlist__chip zf-video-playlist__chip--danmaku"
            title="含弹幕"
          >
            弹幕
          </span>
        </span>
      </button>
      <div v-if="after" aria-hidden="true" :style="after" />
    </div>

    <div v-if="variant === 'sidebar'" class="zf-video-playlist__foot">
      <p class="min-w-0 text-sm text-regular">自动连播</p>
      <el-switch
        :model-value="autoNext"
        size="small"
        data-testid="video-playlist-auto-next"
        @update:model-value="(val: boolean | string | number) => emit('update:autoNext', !!val)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import ZEmptyState from '~/components/ZEmptyState.vue'
import { computed, nextTick, ref, watch } from 'vue'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'
import { useMediaWindow } from '~/composables/file/useMediaWindow'

import VideoPlaylistEqualizer from './VideoPlaylistEqualizer.vue'
import type { VideoTrack } from './types'

const props = withDefaults(
  defineProps<{
    variant: 'sidebar' | 'mobile'
    tracks: VideoTrack[]
    currentName: string
    autoNext?: boolean
  }>(),
  { autoNext: false }
)

const emit = defineEmits<{
  (_e: 'select', _track: VideoTrack): void
  (_e: 'close'): void
  (_e: 'update:autoNext', _value: boolean): void
}>()

const keyword = ref('')
const searchVisible = ref(false)
const searchInputRef = ref<{ focus: () => void } | null>(null)

const expanded = useStorage<boolean>('zfile-video-episode-expanded', false)
registerUserPreference({ key: 'zfile-video-episode-expanded', ref: expanded })

const viewport = ref<HTMLElement | null>(null)
const positions = computed(() => {
  const result = new Map<string, number>()
  props.tracks.forEach((item, index) => {
    if (!result.has(item.name)) result.set(item.name, index)
  })
  return result
})
const currentPosition = computed(() => positions.value.get(props.currentName) ?? -1)

const filteredTracks = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return props.tracks
  return props.tracks.filter((item) => item.name.toLowerCase().includes(kw))
})

const isRailMode = computed(() => props.variant === 'mobile' && !expanded.value)

const currentIndexLabel = computed(() => {
  const total = props.tracks.length
  const index = currentPosition.value
  return index >= 0 ? `第 ${index + 1} / ${total} 个` : `共 ${total} 个视频`
})

function indexOf(track: VideoTrack) {
  return positions.value.get(track.name) ?? -1
}
const active = computed(() =>
  filteredTracks.value === props.tracks
    ? currentPosition.value
    : filteredTracks.value.findIndex((item) => item.name === props.currentName)
)
const { rows, before, after, navigate } = useMediaWindow(
  viewport,
  () => filteredTracks.value,
  () => active.value,
  () => isRailMode.value,
  42
)

function toggleSearch() {
  searchVisible.value = !searchVisible.value
  if (searchVisible.value) {
    nextTick(() => searchInputRef.value?.focus())
  } else {
    keyword.value = ''
  }
}

watch(
  keyword,
  () => {
    if (viewport.value) {
      viewport.value.scrollTop = 0
      viewport.value.scrollLeft = 0
    }
  },
  { flush: 'post' }
)
</script>

<style scoped lang="scss">
.zf-video-playlist {
  @apply flex min-h-0 flex-col;
}

.zf-video-playlist--sidebar {
  @apply h-full bg-surface;
}

.zf-video-playlist__head {
  @apply flex shrink-0 items-center justify-between gap-2 px-4 py-3;
}

.zf-video-playlist--sidebar .zf-video-playlist__head {
  @apply border-b border-border-light;
}

.zf-video-playlist__tool {
  @apply flex h-8 w-8 items-center justify-center rounded-zf-md text-lg text-secondary transition-colors;

  &:hover {
    @apply bg-zf-hover text-primary;
  }

  &.is-active {
    @apply bg-zp/10 text-zp;
  }
}

.zf-video-playlist__search {
  @apply shrink-0 px-4 pb-2 pt-3;
}

.zf-video-playlist--mobile .zf-video-playlist__search {
  @apply px-0 pt-1;
}

.zf-video-playlist__list {
  @apply flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-2 py-2;
}

.zf-video-playlist--mobile .zf-video-playlist__list {
  @apply gap-1 px-0 py-1;
  max-height: 50dvh;
  flex: none;
}

.zf-video-playlist__row {
  @apply relative flex h-10 w-full shrink-0 items-center gap-3 rounded-zf-md px-2.5 py-2.5 text-left transition-colors;

  &:hover {
    @apply bg-zf-hover;
  }

  &.is-current {
    @apply bg-zp/10;

    &::before {
      content: '';
      @apply absolute bottom-2 left-0 top-2 w-0.5 rounded-full bg-zp;
    }
  }
}

.zf-video-playlist__index {
  @apply flex h-5 w-5 shrink-0 items-center justify-center text-xs text-placeholder;
}

.zf-video-playlist__row.is-current .zf-video-playlist__index {
  @apply text-zp;
}

.zf-video-playlist__name {
  @apply min-w-0 flex-1 truncate text-sm text-regular;
}

.zf-video-playlist__row.is-current .zf-video-playlist__name {
  @apply font-medium text-primary;
}

.zf-video-playlist__chip {
  @apply rounded-zf-sm bg-zp/10 px-1.5 py-0.5 text-xs leading-4 text-zp;
}

.zf-video-playlist__chip--danmaku {
  background-color: var(--el-color-success-light-9);
  color: var(--el-color-success);
}

.zf-video-playlist__rail-wrap {
  @apply relative;
}

.zf-video-playlist__rail {
  @apply zf-scrollbar-none flex gap-2 overflow-x-auto pb-1;
}

.zf-video-playlist__card {
  @apply flex h-20 w-28 shrink-0 flex-col justify-between rounded-zf-md border border-border-light bg-zf-tile px-2.5 py-2 text-secondary transition-colors;

  &.is-current {
    @apply border-zp/40 bg-zp/10 text-zp;
  }
}

.zf-video-playlist__rail-fade {
  @apply pointer-events-none absolute bottom-1 right-0 top-0 w-8;
  background: linear-gradient(to left, var(--el-bg-color), transparent);
}

.zf-video-playlist__foot {
  @apply flex shrink-0 items-center justify-between gap-3 border-t border-border-light px-4 py-3;
}
</style>
