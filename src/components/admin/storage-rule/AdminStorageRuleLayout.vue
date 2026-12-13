<template>
  <div class="flex h-full flex-col">
    <AdminSettingLayout
      show-save-button
      show-reset-button
      :save-loading="saving"
      :save-disabled="!dirty || loading"
      :save-dirty="dirty"
      :save-button-text="saveButtonText"
      @save="$emit('save')"
      @reset="$emit('reset')"
    >
      <AdminPageHeader :title="title" :back-to="backTo">
        <template v-if="storageName" #badge>
          <span
            class="max-w-[42vw] truncate border-l border-border pl-3 text-sm font-normal text-secondary"
            :title="storageName"
            >{{ storageName }}</span
          >
        </template>
        <template v-if="$slots['header-action']" #action>
          <slot name="header-action"></slot>
        </template>
      </AdminPageHeader>

      <div class="space-y-10 pt-2">
        <AdminSettingGroup
          v-if="showRule"
          variant="card"
          :title="ruleTitle"
          :description="ruleDescription"
          :icon="ruleIcon"
        >
          <div class="rule-content px-5 py-4 text-sm text-regular max-sm:px-4">
            <slot name="rule"></slot>
          </div>
        </AdminSettingGroup>

        <div
          class="zf-storage-rule-editor grid min-h-0 gap-5"
          :class="{ 'has-aside': $slots.aside }"
        >
          <div v-if="$slots.aside" class="zf-storage-rule-aside min-w-0">
            <slot name="aside"></slot>
          </div>

          <section class="min-w-0">
            <div class="space-y-4">
              <div v-loading="loading" class="storage-rule-table">
                <slot></slot>
              </div>

              <div v-if="$slots['footer-left']">
                <slot name="footer-left"></slot>
              </div>

              <p class="text-xs leading-5 text-secondary">
                按从上到下的顺序匹配，命中第一条即生效，可调整顺序。
              </p>
            </div>
          </section>
        </div>
      </div>
    </AdminSettingLayout>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import AdminSettingLayout from '~/components/admin/shared/AdminSettingLayout.vue'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'

withDefaults(
  defineProps<{
    title: string
    storageName?: string
    backTo?: string
    ruleIcon?: Component
    ruleIconTone?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
    ruleTitle?: string
    ruleDescription?: string
    showRule?: boolean
    loading?: boolean
    saving?: boolean
    dirty?: boolean
    saveButtonText?: string
  }>(),
  {
    backTo: '/admin/storage-list',
    storageName: '',
    ruleIcon: undefined,
    ruleIconTone: 'primary',
    ruleTitle: '表达式规则',
    ruleDescription: '',
    showRule: true,
    loading: false,
    saving: false,
    dirty: false,
    saveButtonText: '保存并生效',
  }
)

defineEmits<{
  (_e: 'save'): void
  (_e: 'reset'): void
}>()
</script>

<style lang="scss" scoped>
.zf-storage-rule-editor {
  grid-template-columns: minmax(0, 1fr);
}

.zf-storage-rule-aside {
  order: 2;
}

@media (min-width: 1280px) {
  .zf-storage-rule-editor.has-aside {
    grid-template-columns: minmax(300px, 31%) minmax(0, 1fr);
  }

  .zf-storage-rule-aside {
    order: initial;
  }
}

.storage-rule-table {
  :deep(.el-table) {
    @apply overflow-hidden rounded-zf-lg border border-zf-edge bg-surface shadow-zf-frame;

    &.el-table--fit {
      border-right: 1px solid var(--el-border-color-light);
      border-bottom: 1px solid var(--el-border-color-light);
    }

    .cell {
      @apply pl-2 pr-3;
    }

    .el-table__row {
      @apply h-14;
    }

    .el-table__row:last-child .el-table__cell {
      @apply border-b-0;
    }

    .el-table__inner-wrapper::before {
      content: none;
    }
  }

  :deep(.el-table.is-empty-table) {
    .el-table__body-wrapper {
      overflow-x: hidden;
    }

    .el-scrollbar__bar.is-horizontal {
      display: none;
    }

    .el-table__empty-block {
      min-width: 100%;
      width: 100% !important;
    }
  }

  :deep(.zf-storage-rule-handle) {
    @apply flex cursor-move items-center justify-center text-placeholder hover:text-regular;
  }
}
</style>
