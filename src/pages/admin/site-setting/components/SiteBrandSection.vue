<template>
  <section id="site-setting-brand" class="space-y-3" data-admin-search-section>
    <header class="flex items-center gap-3 px-1">
      <span
        class="zf-hue-tile flex size-8 items-center justify-center rounded-zf-md"
        :class="ADMIN_HUE_CLASS.blue"
      >
        <GlobeAltIcon class="size-4" aria-hidden="true" />
      </span>
      <h2 class="flex items-center gap-2 text-base font-semibold text-primary">站点外观</h2>
    </header>

    <AdminRadioCardGroup
      v-model="scene"
      :options="sceneOptions"
      label="选择站点预览场景"
      test-id-prefix="admin-site-scene"
      class="grid-cols-3 gap-1.5 sm:gap-3"
      card-class="justify-center gap-1 rounded-zf-lg px-2 py-2.5 sm:py-3 sm:pl-14 sm:pr-3"
    >
      <template #title="{ option, selected }">
        <span class="flex min-w-0 flex-col items-start gap-1.5">
          <span
            class="flex size-8 shrink-0 items-center justify-center rounded-zf-md transition-colors sm:absolute sm:left-3 sm:top-1/2 sm:-translate-y-1/2"
            :class="selected ? 'bg-zp/10 text-zp' : 'bg-zf-tile text-secondary'"
          >
            <component :is="option.icon" class="h-4 w-4" aria-hidden="true" />
          </span>

          <span
            v-if="option.value === 'admin'"
            class="text-xs font-semibold leading-5 sm:text-sm"
            :class="selected ? 'text-zp' : 'text-primary'"
            data-admin-search-field="管理后台"
          >
            管理后台
          </span>
          <span
            v-else
            class="text-xs font-semibold leading-5 sm:text-sm"
            :class="selected ? 'text-zp' : 'text-primary'"
          >
            {{ option.title }}
          </span>
        </span>
      </template>
      <template #indicator><span hidden /></template>
    </AdminRadioCardGroup>

    <div class="overflow-hidden rounded-zf-xl border border-zf-edge bg-surface shadow-zf-card">
      <SystemBehaviorSection v-if="scene === 'admin'" v-model:config="config" />
      <SiteBrandLayoutSlimList v-else v-model:config="config" :scene="scene" :error-of="errorOf" />
    </div>
  </section>
</template>

<script setup lang="ts">
import AdminRadioCardGroup from '~/components/admin/shared/AdminRadioCardGroup.vue'
import { ADMIN_HUE_CLASS } from '~/constant/admin-hue'
import SystemBehaviorSection from './SystemBehaviorSection.vue'
import SiteBrandLayoutSlimList from './SiteBrandLayoutSlimList.vue'
import type { SiteAppearanceField, SiteAppearanceScene } from '../site-fields'
import type { SiteConfigVO } from '~/types/admin-setting'
import ComputerDesktopIcon from '~icons/heroicons/computer-desktop'
import GlobeAltIcon from '~icons/heroicons/globe-alt'
import HomeIcon from '~icons/heroicons/home'
import ArrowRightOnRectangleIcon from '~icons/heroicons/arrow-right-on-rectangle'

defineProps<{ errorOf: (field: SiteAppearanceField) => string }>()
const config = defineModel<SiteConfigVO>('config', { required: true })

const scene = defineModel<SiteAppearanceScene>('scene', { required: true })

const sceneOptions = [
  { value: 'home', title: '首页', description: '首页页头与页脚', icon: HomeIcon },
  {
    value: 'login',
    title: '登录页',
    description: '登录页备案与版权',
    icon: ArrowRightOnRectangleIcon,
  },
  {
    value: 'admin',
    title: '管理后台',
    description: 'Logo 跳转与版本提示',
    icon: ComputerDesktopIcon,
  },
] as const
</script>
