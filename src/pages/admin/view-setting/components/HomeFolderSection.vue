<template>
  <ViewSettingScenePanel
    id="view-setting-home"
    v-model="scene"
    title="首页与文件夹"
    :icon="HomeIcon"
    :hue="VIEW_SECTION_HUES['view-setting-home']"
    :changed-count="changes.sectionChanged('view-setting-home')"
    :options="sceneOptions"
    label="选择首页与文件夹场景"
    test-id-prefix="admin-home-scene"
    :preview-title="previewTitle"
  >
    <template #preview-action>
      <div
        v-if="scene === 'browse'"
        id="view-setting-layout"
        class="zf-browse-studio__layouts grid w-full min-w-0 gap-1.5"
        data-admin-search-field="文件页布局"
        data-admin-search-anchor="浏览文件"
        data-admin-search-keywords="界面布局 电脑 手机 全屏 居中 卡片"
      >
        <div v-for="(device, key) in layoutDevices" :key="key" class="flex items-center gap-2">
          <span class="shrink-0 text-xs font-medium text-regular">{{ device.label }}布局</span>
          <ZFilterSegment
            v-model="config[device.field]"
            block
            class="min-w-0 flex-1"
            :options="layoutOptions"
            :responsive="false"
            :aria-label="device.label + '布局'"
            :data-testid="'admin-layout-' + key"
            @focusin="previewDevice = key"
            @click="previewDevice = key"
          />
        </div>
      </div>
      <ZFilterSegment
        v-else-if="scene === 'home' && config.rootViewMode === 'mixed'"
        v-model="sampleCount"
        :options="sampleOptions"
        :responsive="false"
        aria-label="预览存储源数量"
      />
    </template>
    <template #preview>
      <LinkedPreview
        :key="scene"
        v-slot="{ activeControl }"
        :class="scene === 'browse' && previewDevice === 'pc' ? 'max-w-7xl' : 'max-w-5xl'"
      >
        <div
          :class="scene === 'browse' ? 'zf-browse-studio' : 'grid gap-5'"
          :data-preview-device="scene === 'browse' ? previewDevice : undefined"
          :data-preview-layout="scene === 'browse' ? previewLayout : undefined"
          :data-preview-header="scene === 'browse' && singleHeader ? 'single' : undefined"
        >
          <AdminSettingRow
            v-if="scene === 'browse'"
            class="zf-browse-studio__tree"
            data-admin-search-anchor="浏览文件"
            data-preview-control="tree"
            title="前台目录树"
            block
            label-for="view-setting-file-tree"
          >
            <template #action
              ><el-switch id="view-setting-file-tree" v-model="config.fileTreeEnabled"
            /></template>
          </AdminSettingRow>
          <AdminSettingRow
            v-if="scene === 'browse'"
            class="zf-browse-studio__lock"
            data-preview-control="lock"
            title="显示锁图标"
            block
            data-admin-search-keywords="加密文件夹 在列表中显示锁图标"
            label-for="view-setting-folder-lock"
          >
            <template #action>
              <span
                class="inline-flex items-center gap-1.5 text-xs text-regular"
                role="group"
                aria-label="加密文件夹示例"
              >
                <FileTypeIcon name="file-type-folder" class="size-4 shrink-0" />
                私密资料
                <LockClosedIcon
                  v-if="config.showFolderPasswordBadge"
                  class="size-4 shrink-0 text-warning"
                  role="img"
                  aria-label="此文件夹需要密码"
                />
              </span>
              <el-switch id="view-setting-folder-lock" v-model="config.showFolderPasswordBadge" />
            </template>
          </AdminSettingRow>
          <AdminSettingRow
            v-if="scene === 'browse'"
            class="zf-browse-studio__favorite"
            data-preview-control="favorite"
            block
            label-for="view-setting-favorite"
          >
            <template #title><span data-preview-anchor>文件收藏</span></template>
            <template #action>
              <el-switch
                id="view-setting-favorite"
                v-model="favoriteEnabled"
                :disabled="config.favoriteEnabled === undefined"
                data-testid="admin-favorite-toggle"
              />
            </template>
            <template v-if="config.favoriteEnabled === undefined" #sub>
              <p class="text-xs text-secondary">更新后端后可在此保存收藏设置。</p>
            </template>
          </AdminSettingRow>
          <div
            v-if="scene === 'password'"
            class="mx-auto w-full max-w-sm rounded-zf-md border border-border bg-surface text-xs shadow-zf-card"
            aria-hidden="true"
            data-testid="admin-encrypted-folder-preview"
          >
            <div
              class="flex items-center gap-2 border-b border-border-light px-4 py-2.5 text-sm font-medium text-primary"
            >
              <i-heroicons-lock-closed class="h-4 w-4 text-secondary" />请输入文件夹密码
            </div>
            <div class="space-y-2.5 px-4 py-3">
              <div class="rounded-zf-sm border border-border px-2 py-1 text-secondary">
                ••••••••
              </div>
              <div class="flex items-center justify-between">
                <span
                  class="inline-flex items-center gap-1.5 text-regular"
                  data-preview-target="password"
                  data-testid="admin-remember-password-preview"
                >
                  <span
                    class="flex h-3.5 w-3.5 items-center justify-center rounded border"
                    :class="
                      config.defaultSavePwd
                        ? 'border-zp bg-zp text-on-zp'
                        : 'border-border-dark bg-surface'
                    "
                    ><i-heroicons-check v-if="config.defaultSavePwd" class="h-3 w-3"
                  /></span>
                  记住密码
                </span>
                <span class="rounded-zf-sm bg-zp px-3 py-1 text-on-zp">确定</span>
              </div>
            </div>
          </div>
          <HomeFolderListPreview
            v-else
            :key="scene"
            class="zf-browse-studio__files"
            :show-storage-list="
              scene === 'home' && shouldShowStorageRoot(config.rootViewMode, sampleCount)
            "
            :browse="scene === 'browse'"
            :layout="previewLayout"
            :mobile="previewDevice === 'mobile'"
            :single-header="singleHeader"
            :config="config"
            :show-favorite="favoriteEnabled"
            :highlight-favorite="activeControl === 'favorite'"
            :data-testid="
              scene === 'browse'
                ? 'admin-favorite-preview'
                : 'admin-home-view-preview-' + homeMode.value
            "
          >
            <template #batch><FileListSection v-model:config="config" area="batch" /></template>
          </HomeFolderListPreview>
          <FileListSection
            v-if="scene === 'browse'"
            v-model:config="config"
            class="zf-browse-studio__sort"
            area="sort"
          />
          <AdminSettingRow
            v-if="scene === 'home'"
            data-preview-control="home"
            class="w-full max-w-md justify-self-center"
            title="首页展示"
            :description="homeMode.description"
            data-admin-search-anchor="打开首页"
            data-admin-search-keywords="全部存储源 首个存储源 自动模式"
            control-width="auto"
          >
            <ZFilterSegment
              v-model="config.rootViewMode"
              :options="homeOptions"
              :responsive="false"
              aria-label="首页展示"
            />
          </AdminSettingRow>
          <AdminSettingRow
            v-if="scene === 'password'"
            data-preview-control="password"
            class="w-full max-w-md justify-self-center"
            title="默认勾选「记住密码」"
            description="访问者可在输入文件夹密码时更改勾选状态。"
            data-admin-search-anchor="进入加密文件夹"
            data-admin-search-keywords="加密文件夹 文件夹密码"
            label-for="view-setting-default-save-pwd"
            block
          >
            <template #action
              ><el-switch id="view-setting-default-save-pwd" v-model="config.defaultSavePwd"
            /></template>
          </AdminSettingRow>
        </div>
      </LinkedPreview>
    </template>
  </ViewSettingScenePanel>
</template>

<script setup lang="ts">
import { useEventBus } from '@vueuse/core'
import LinkedPreview from './LinkedPreview.vue'
import HomeIcon from '~icons/heroicons/home'
import LockClosedIcon from '~icons/heroicons/lock-closed'
import FileTypeIcon from '~/components/FileTypeIcon.vue'
import FolderOpenIcon from '~icons/heroicons/folder-open'
import KeyIcon from '~icons/heroicons/key'
import ViewSettingScenePanel from './ViewSettingScenePanel.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import useStorageConfigStore from '~/stores/storage-config'
import { adminSearchSelection } from '~/composables/admin/layout/admin-search'
import type { ViewConfigVO } from '~/types/admin-setting'
import { isMobile } from '~/utils/models/window'
import { shouldShowStorageRoot } from '~/utils/root-view'
import { VIEW_SECTION_HUES, useViewFieldChanges } from '../view-fields'
import FileListSection from './FileListSection.vue'
import HomeFolderListPreview from './HomeFolderListPreview.vue'

const config = defineModel<ViewConfigVO>('config', { required: true })
const changes = useViewFieldChanges()
const storageConfigStore = useStorageConfigStore()
const favoriteEnabled = computed({
  get: () => config.value.favoriteEnabled ?? storageConfigStore.favoriteEnabled,
  set: (enabled: boolean) => {
    config.value.favoriteEnabled = enabled
  },
})
const singleHeader = computed(() => storageConfigStore.globalConfig.headerLayout === 'single')

const previewTitles = { home: '首页预览', browse: '文件列表预览', password: '密码弹窗预览' }
const scene = ref<keyof typeof previewTitles>('browse')
const showBrowseScene = () => {
  scene.value = 'browse'
}
defineExpose({ showBrowseScene })

useEventBus(adminSearchSelection).on(({ path, focus }) => {
  if (path === '/admin/view-setting' && focus === '文件页布局') showBrowseScene()
})

const layoutDevices = {
  pc: { label: '电脑', field: 'layout' },
  mobile: { label: '手机', field: 'mobileLayout' },
} as const
const previewDevice = ref<keyof typeof layoutDevices>(isMobile.value ? 'mobile' : 'pc')
const activeDevice = computed(() => layoutDevices[previewDevice.value])
const previewTitle = computed(() =>
  scene.value === 'browse'
    ? `${previewTitles.browse} · ${activeDevice.value.label}`
    : previewTitles[scene.value]
)
const layoutOptions = [
  { label: '全屏', value: 'full' as const },
  { label: '居中', value: 'center' as const },
  { label: '卡片', value: 'card' as const },
]
const previewLayout = computed(
  () =>
    layoutOptions.find(({ value }) => value === config.value[activeDevice.value.field])?.value ??
    'full'
)

const sampleCount = ref(3)
const sampleOptions = [
  { label: '1 个存储源', value: 1 },
  { label: '多个存储源', value: 3 },
]
const homeOptions = [
  { label: '全部存储源', value: 'all', description: '首页列出全部可访问的存储源。' },
  { label: '首个存储源', value: 'first', description: '打开首页时直接进入首个存储源。' },
  {
    label: '自动模式',
    value: 'mixed',
    description: '只有一个存储源时直接进入，有多个时显示列表。',
  },
]
const homeMode = computed(
  () => homeOptions.find((option) => option.value === config.value.rootViewMode) ?? homeOptions[0]
)
const browseSummary = computed(() => {
  const count = [
    config.value.fileTreeEnabled,
    config.value.showFolderPasswordBadge,
    favoriteEnabled.value,
  ].filter(Boolean).length
  return `已开启 ${count} 个开关`
})
const sceneOptions = computed(
  () =>
    [
      { value: 'home', title: '打开首页', icon: HomeIcon, description: homeMode.value.label },
      {
        value: 'browse',
        title: '浏览文件',
        icon: FolderOpenIcon,
        description: browseSummary.value,
      },
      {
        value: 'password',
        title: '进入加密文件夹',
        icon: KeyIcon,
        description: config.value.defaultSavePwd ? '默认记住密码' : '默认不记住密码',
      },
    ] as const
)
</script>

<style scoped>
.zf-browse-studio {
  @apply grid items-center gap-3;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-areas: 'tree favorite' 'sort sort' 'lock lock' 'files files';
}
.zf-browse-studio > .zf-browse-studio__files {
  grid-area: files;
  min-width: 0;
}
.zf-browse-studio__tree {
  grid-area: tree;
}
.zf-browse-studio__lock {
  grid-area: lock;
}
.zf-browse-studio__favorite {
  grid-area: favorite;
  justify-self: end;
}
.zf-browse-studio__sort {
  grid-area: sort;
  justify-self: end;
  max-width: 100%;
}
.zf-browse-studio__tree,
.zf-browse-studio__lock,
.zf-browse-studio__favorite {
  width: 100%;
}
@container scene-preview (32rem <= width < 52rem) {
  .zf-browse-studio__layouts {
    @apply grid-cols-2 gap-x-4;
  }
}
@container scene-preview (40rem <= width < 52rem) {
  .zf-browse-studio__layouts {
    @apply max-w-lg flex-1;
  }
}
@container scene-preview (min-width: 52rem) {
  .zf-browse-studio__layouts {
    @apply absolute right-0 top-0 z-10 w-52;
  }
}
@container (width < 52rem) {
  .zf-browse-studio__sort,
  .zf-browse-studio__lock {
    @apply w-full max-w-none justify-self-stretch;
  }
}
@container (40rem <= width < 52rem) {
  .zf-browse-studio {
    grid-template-columns: 1fr 1fr minmax(15rem, 1.25fr);
    grid-template-areas: 'tree favorite lock' 'sort sort sort' 'files files files';
  }
}
@container (min-width: 52rem) {
  .zf-browse-studio {
    --preview-context-offset: 3rem;
    --preview-card-offset: 0rem;
    grid-template-columns: 15rem minmax(0, 1fr) 12.5rem;
    grid-template-rows: 4rem auto minmax(0, 1fr);
    grid-template-areas: 'tree files favorite' 'lock files sort' '. files .';
    align-items: start;
    column-gap: 1rem;
    padding-block: 1rem;
  }
  .zf-browse-studio__files {
    align-self: center;
  }
  .zf-browse-studio__tree {
    align-self: end;
    transform: translateY(
      calc(
        34px + var(--preview-header-offset, var(--preview-context-offset)) +
          var(--preview-card-offset)
      )
    );
  }
  .zf-browse-studio__lock {
    margin-top: calc(13rem + var(--preview-context-offset) + var(--preview-card-offset));
  }
  .zf-browse-studio__favorite {
    transform: translateY(max(2.5rem, calc(0.875rem + var(--preview-context-offset))));
  }
  .zf-browse-studio__sort {
    @apply w-full;
    transform: translateY(
      calc(
        var(--preview-sort-offset, 21px) +
          var(--preview-header-offset, var(--preview-context-offset)) + var(--preview-card-offset)
      )
    );
  }
  .zf-browse-studio[data-preview-header='single'][data-preview-device='pc'] {
    --preview-context-offset: 0rem;
    --preview-header-offset: 5px;
  }
  .zf-browse-studio[data-preview-layout='card'] {
    --preview-card-offset: calc(0.75rem + 1px);
  }
  .zf-browse-studio[data-preview-device='mobile'] {
    --preview-sort-offset: 28px;
  }
  .zf-browse-studio[data-preview-device='mobile'][data-preview-layout='card'] {
    --preview-card-offset: calc(1rem + 1px);
  }
  .zf-browse-studio[data-preview-device='mobile'] .zf-browse-studio__tree {
    transform: translateY(calc(39px + var(--preview-context-offset) + var(--preview-card-offset)));
  }
  .zf-browse-studio[data-preview-device='mobile'] .zf-browse-studio__lock {
    margin-top: calc(15rem + var(--preview-context-offset) + var(--preview-card-offset));
  }
}
</style>
