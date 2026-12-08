<template>
  <section class="flex h-full min-h-0 flex-col bg-surface text-regular" aria-label="记忆设置">
    <header
      class="flex shrink-0 items-center justify-between gap-2 border-b border-border-light px-4 py-3"
    >
      <div class="min-w-0 flex-1">
        <h2 ref="heading" tabindex="-1" class="text-sm font-semibold text-primary outline-none">
          记忆设置
        </h2>
        <p class="mt-0.5 text-xs text-secondary">选择各项设置的记忆范围</p>
      </div>
      <button
        type="button"
        class="zf-icon-btn zf-icon-btn--md text-lg"
        aria-label="关闭记忆设置"
        @click="emit('close')"
      >
        <i-material-symbols-close-rounded />
      </button>
    </header>
    <div
      class="zf-scrollbar min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-2 py-2"
    >
      <div v-for="key in videoSettings" :key="key">
        <button
          type="button"
          class="flex w-full items-center gap-3 rounded-zf-md px-2.5 py-2.5 text-left text-sm transition-colors hover:bg-zf-hover"
          :class="{ 'bg-zp/10': expanded === key }"
          :aria-expanded="expanded === key"
          :aria-controls="`${panelId}-${key}`"
          @click="expand(key)"
        >
          <component
            :is="fields[key].icon"
            class="h-5 w-5 shrink-0"
            :class="expanded === key ? 'text-zp' : 'text-secondary'"
          />
          <span class="min-w-0 flex-1" :class="{ 'font-medium text-primary': expanded === key }">
            {{ fields[key].name }}
          </span>
          <span v-if="expanded !== key" class="text-xs text-secondary">
            {{ options[scopes[key]].name }}
          </span>
          <i-lucide-chevron-down
            class="h-4 w-4 text-secondary"
            :class="{ 'rotate-180': expanded === key }"
          />
        </button>
        <div v-show="expanded === key" :id="`${panelId}-${key}`" class="px-2.5 pb-3 pt-2">
          <div
            class="grid grid-cols-2 gap-2"
            role="group"
            :aria-label="`${fields[key].name}的记忆范围`"
          >
            <button
              v-for="(opt, scope) in options"
              :key="scope"
              type="button"
              class="flex min-h-10 items-center gap-1.5 rounded-zf-md border px-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-50"
              :class="
                scopes[key] === scope
                  ? 'border-zp bg-zp/10 font-medium text-zp'
                  : 'border-border text-regular hover:border-zp/60'
              "
              :disabled="(scope === 'account' && !loggedIn) || (scope === 'file' && !hasFile)"
              :aria-pressed="scopes[key] === scope"
              @click="emit('choose', key, scope)"
            >
              <component
                :is="scope === 'account' && !loggedIn ? LockIcon : opt.icon"
                class="h-4 w-4 shrink-0"
              />
              <span>{{ opt.name }}</span>
              <span v-if="scope === 'account' && !loggedIn" class="whitespace-nowrap text-3xs">
                未登录
              </span>
              <i-lucide-check v-if="scopes[key] === scope" class="ml-auto h-3.5 w-3.5 shrink-0" />
            </button>
          </div>
          <p class="mt-2 text-xs leading-relaxed text-secondary" aria-live="polite">
            {{
              scopes[key] === 'file' && !hasFile
                ? '当前入口没有文件路径，本次调整不会保存。'
                : options[scopes[key]].hint
            }}
          </p>
          <p v-if="!hasFile && scopes[key] !== 'file'" class="mt-1 text-xs text-secondary">
            当前入口没有文件路径，无法按视频记忆。
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
<script setup lang="ts">
import Gauge from '~icons/lucide/gauge'
import Volume from '~icons/lucide/volume-2'
import Play from '~icons/lucide/circle-play'
import List from '~icons/lucide/list-video'
import Timer from '~icons/lucide/timer'
import FileVideo from '~icons/lucide/file-video'
import Monitor from '~icons/lucide/monitor'
import Cloud from '~icons/lucide/cloud'
import LockIcon from '~icons/lucide/lock-keyhole'
import {
  videoSettings,
  type VideoSetting,
  type VideoScopes,
  type MemoryScope,
} from '../useVideoMemory'
defineProps<{
  scopes: VideoScopes
  loggedIn: boolean
  hasFile: boolean
}>()
const emit = defineEmits<{
  close: []
  choose: [VideoSetting, MemoryScope]
}>()
const fields = {
  speed: { name: '播放倍速', icon: Gauge },
  volume: { name: '音量', icon: Volume },
  auto: { name: '自动播放', icon: Play },
  next: { name: '自动连播', icon: List },
}
const options = {
  once: { name: '仅本次播放', icon: Timer, hint: '切换或重新打开视频时，不沿用这次的设置。' },
  file: {
    name: '此视频',
    icon: FileVideo,
    hint: '在此浏览器重开同一视频时沿用，其他视频不受影响。',
  },
  browser: { name: '此浏览器', icon: Monitor, hint: '在此浏览器播放其他视频时也沿用。' },
  account: { name: '随账号', icon: Cloud, hint: '登录同一账号，在其他设备上也沿用。' },
}
const heading = ref<HTMLElement>()
const panelId = useId()
const expanded = ref<VideoSetting | null>('speed')
function expand(key: VideoSetting) {
  expanded.value = expanded.value === key ? null : key
  if (expanded.value)
    nextTick(() =>
      document.getElementById(`${panelId}-${key}`)?.scrollIntoView({ block: 'nearest' })
    )
}
onMounted(() => heading.value?.focus({ preventScroll: true }))
</script>
