<template>
  <AdminSettingGroup id="view-setting-custom-code" variant="card">
    <div class="grid lg:grid-cols-[14rem_minmax(0,1fr)]">
      <div class="border-b border-border-light p-3 lg:border-b-0 lg:border-r">
        <div :id="`${baseId}-label`" class="px-2 pb-1 pt-0.5 text-xs text-secondary">生效页面</div>
        <div
          ref="tablistRef"
          class="flex flex-col gap-1"
          role="tablist"
          :aria-labelledby="`${baseId}-label`"
          aria-orientation="vertical"
          @keydown="handleTabKeydown"
        >
          <button
            v-for="group in scopeItems"
            :id="`${baseId}-tab-${group.scope}`"
            :key="group.scope"
            type="button"
            role="tab"
            :aria-selected="activeScope === group.scope"
            :aria-controls="`${baseId}-panel`"
            :tabindex="activeScope === group.scope ? 0 : -1"
            class="zf-custom-code-scope"
            :class="{ 'zf-custom-code-scope--active': activeScope === group.scope }"
            :data-testid="`custom-code-scope-${group.scope}`"
            @click="activeScope = group.scope"
          >
            <component :is="group.icon" class="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span class="min-w-0 flex-1">
              <span class="flex items-center gap-1.5 text-sm font-medium">
                {{ group.title }}
                <span
                  v-if="group.modified"
                  class="h-1.5 w-1.5 rounded-full bg-zp"
                  aria-hidden="true"
                ></span>
                <span v-if="group.modified" class="sr-only">有未保存的修改</span>
                <span
                  v-if="group.configured"
                  class="zf-tone--success ml-auto rounded-full border px-1.5 text-3xs font-normal leading-4"
                >
                  已配置
                </span>
              </span>
              <span class="mt-0.5 block text-xs leading-5 text-secondary">
                {{ group.description }}
              </span>
            </span>
          </button>
        </div>
      </div>

      <div
        :id="`${baseId}-panel`"
        role="tabpanel"
        :aria-labelledby="`${baseId}-tab-${activeScope}`"
        class="grid min-w-0 divide-y divide-border-light xl:grid-cols-2 xl:divide-x xl:divide-y-0"
      >
        <AdminSettingRow
          title="CSS"
          description="无需添加 <style> 标签，直接书写样式规则。"
          :label-for="editors[0].id"
          block
          class="min-w-0"
          v-bind="changes.rowBinding(editors[0].field)"
        >
          <el-input
            :id="editors[0].id"
            v-model="config[editors[0].field]"
            type="textarea"
            :autosize="{ minRows: 18, maxRows: 32 }"
            :placeholder="editors[0].placeholder"
            :data-testid="editors[0].id"
            class="zf-custom-code-input"
          />
          <div class="mt-2 flex items-center justify-end gap-3 text-xs text-secondary">
            <span>{{ editors[0].count }} 字符</span>
            <el-button
              v-if="config[editors[0].field]"
              link
              type="danger"
              @click="config[editors[0].field] = ''"
            >
              清空
            </el-button>
          </div>
        </AdminSettingRow>

        <AdminSettingRow
          title="JavaScript"
          description="支持纯 JavaScript 或带 src 的 <script> 外部脚本。"
          :label-for="editors[1].id"
          block
          class="min-w-0"
          v-bind="changes.rowBinding(editors[1].field)"
        >
          <el-input
            :id="editors[1].id"
            v-model="config[editors[1].field]"
            type="textarea"
            :autosize="{ minRows: 18, maxRows: 32 }"
            :placeholder="editors[1].placeholder"
            :data-testid="editors[1].id"
            class="zf-custom-code-input"
          />
          <div class="mt-2 flex items-center justify-end gap-3 text-xs text-secondary">
            <span>{{ editors[1].count }} 字符</span>
            <el-button
              v-if="config[editors[1].field]"
              link
              type="danger"
              @click="config[editors[1].field] = ''"
            >
              清空
            </el-button>
          </div>
        </AdminSettingRow>
      </div>
    </div>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import FolderIcon from '~icons/heroicons/folder'
import LockClosedIcon from '~icons/heroicons/lock-closed'
import AdjustmentsHorizontalIcon from '~icons/heroicons/adjustments-horizontal'

import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'

import type { ViewConfigVO } from '~/types/admin-setting'
import { useViewFieldChanges } from '../view-fields'

const config = defineModel<ViewConfigVO>('config', { required: true })
const changes = useViewFieldChanges()

type ScopeType = 'file' | 'login' | 'admin'
const activeScope = ref<ScopeType>('file')
const baseId = useId()
const tablistRef = ref<HTMLElement>()

interface ScopeGroup {
  scope: ScopeType
  title: string
  description: string
  cssField: 'customCss' | 'loginCustomCss' | 'adminCustomCss'
  jsField: 'customJs' | 'loginCustomJs' | 'adminCustomJs'
  icon: Component
}

const groups: ScopeGroup[] = [
  {
    scope: 'file',
    title: '文件页',
    description: '作用于文件浏览、收藏和分享页面。',
    cssField: 'customCss',
    jsField: 'customJs',
    icon: FolderIcon,
  },
  {
    scope: 'login',
    title: '登录页',
    description: '作用于普通登录页、专用登录入口及对应的注册页。',
    cssField: 'loginCustomCss',
    jsField: 'loginCustomJs',
    icon: LockClosedIcon,
  },
  {
    scope: 'admin',
    title: '管理后台',
    description: '作用于管理后台的所有页面。',
    cssField: 'adminCustomCss',
    jsField: 'adminCustomJs',
    icon: AdjustmentsHorizontalIcon,
  },
]

const scopeItems = computed(() =>
  groups.map((g) => ({
    ...g,
    configured: !!config.value[g.cssField]?.trim() || !!config.value[g.jsField]?.trim(),
    modified: changes.rowBinding(g.cssField).modified || changes.rowBinding(g.jsField).modified,
  }))
)

const TAB_KEY_STEP: Record<string, number> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
}

const handleTabKeydown = (event: KeyboardEvent) => {
  const index = groups.findIndex((g) => g.scope === activeScope.value)
  let next = index
  if (event.key in TAB_KEY_STEP)
    next = (index + TAB_KEY_STEP[event.key] + groups.length) % groups.length
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = groups.length - 1
  else return
  event.preventDefault()
  activeScope.value = groups[next].scope
  nextTick(() => tablistRef.value?.querySelector<HTMLElement>(`[aria-selected="true"]`)?.focus())
}

const currentGroup = computed(() => {
  return groups.find((g) => g.scope === activeScope.value) || groups[0]
})

const codeLength = (code: unknown) => (typeof code === 'string' ? code.length : 0)

const editors = computed(() => {
  const group = currentGroup.value
  return [
    {
      id: `custom-code-${group.scope}-css`,
      field: group.cssField,
      count: codeLength(config.value[group.cssField]),
      placeholder: `/* 在此输入${group.title}自定义 CSS 规则 */`,
    },
    {
      id: `custom-code-${group.scope}-js`,
      field: group.jsField,
      count: codeLength(config.value[group.jsField]),
      placeholder: `// 在此输入${group.title}自定义 JavaScript，页面加载完成后执行`,
    },
  ]
})
</script>

<style scoped>
.zf-custom-code-scope {
  @apply flex w-full items-start gap-2.5 rounded-zf-md px-2 py-2 text-left text-regular transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zp;
}

.zf-custom-code-scope--active {
  @apply bg-zp/10 text-zp hover:bg-zp/10;
}

:deep(.zf-custom-code-input textarea) {
  font-family:
    ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
    monospace;
  font-size: 13px;
  line-height: 1.6;
  tab-size: 2;
}
</style>
