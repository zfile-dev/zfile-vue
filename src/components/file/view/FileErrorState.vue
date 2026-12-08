<template>
  <div class="zf-state zf-state--page" role="alert" aria-live="polite">
    <div class="zf-state__panel">
      <ZIllustration :name="errorIllustrations[icon]" />

      <h3 class="zf-state__title">{{ title }}</h3>
      <p v-if="description" class="zf-state__desc">{{ description }}</p>
      <p v-if="detail" class="zf-state__detail" :title="detail">详细信息：{{ detail }}</p>

      <div v-if="actions.length" class="zf-state__actions">
        <template v-for="(action, idx) in actions" :key="idx">
          <el-dropdown
            v-if="action.menu && action.menu.length"
            trigger="click"
            placement="bottom"
            @command="(cmd: number) => action.menu?.[cmd]?.handler()"
          >
            <el-button
              size="large"
              :type="isPrimaryAction(action) ? 'primary' : undefined"
              class="zf-state__btn"
              :class="{ 'zf-state__btn--primary': isPrimaryAction(action) }"
            >
              <i-heroicons-home v-if="action.label === '返回首页'" class="mr-1.5 h-4 w-4" />
              <i-heroicons-arrow-uturn-left
                v-else-if="action.label === '返回上级'"
                class="mr-1.5 h-4 w-4"
              />
              <i-heroicons-circle-stack
                v-else-if="action.label === '回存储源根'"
                class="mr-1.5 h-4 w-4"
              />
              <i-heroicons-arrow-path v-else-if="action.label === '重试'" class="mr-1.5 h-4 w-4" />
              <span>{{ action.label }}</span>
              <i-heroicons-chevron-down class="zf-state__caret ml-1.5" />
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-for="(menuItem, menuIdx) in action.menu"
                  :key="menuIdx"
                  :command="menuIdx"
                >
                  <div class="flex flex-col items-start">
                    <span class="text-sm text-regular">{{ menuItem.label }}</span>
                    <span v-if="menuItem.description" class="text-xs text-placeholder">
                      {{ menuItem.description }}
                    </span>
                  </div>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-button
            v-else
            size="large"
            :type="isPrimaryAction(action) ? 'primary' : undefined"
            class="zf-state__btn"
            :class="{ 'zf-state__btn--primary': isPrimaryAction(action) }"
            @click="action.handler?.()"
          >
            <i-heroicons-home v-if="action.label === '返回首页'" class="mr-1.5 h-4 w-4" />
            <i-heroicons-arrow-uturn-left
              v-else-if="action.label === '返回上级'"
              class="mr-1.5 h-4 w-4"
            />
            <i-heroicons-circle-stack
              v-else-if="action.label === '回存储源根'"
              class="mr-1.5 h-4 w-4"
            />
            <i-heroicons-arrow-path v-else-if="action.label === '重试'" class="mr-1.5 h-4 w-4" />
            <span>{{ action.label }}</span>
          </el-button>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import ZIllustration from '~/components/ZIllustration.vue'
import type { ZIllustrationName } from '~/types/illustration'
import type { FileViewErrorAction, FileViewErrorIcon } from '~/composables/file/useFileViewError'

const props = defineProps({
  icon: { type: String as PropType<FileViewErrorIcon>, default: 'general' },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  detail: { type: String, default: '' },
  actions: { type: Array as PropType<FileViewErrorAction[]>, default: () => [] },
})

const errorIllustrations: Record<FileViewErrorIcon, ZIllustrationName> = {
  storage: 'storage',
  folder: 'folder',
  forbidden: 'lock',
  general: 'error',
}

const hasRetryAction = computed(() => props.actions.some((action) => action.label === '重试'))

function isPrimaryAction(action: FileViewErrorAction) {
  if (action.label === '重试') return true
  return !hasRetryAction.value && action.variant === 'primary'
}
</script>
