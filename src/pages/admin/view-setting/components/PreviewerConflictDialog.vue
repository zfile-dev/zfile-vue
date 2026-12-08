<template>
  <ZDialog
    v-model="visible"
    size="md"
    :form-data="draftSettings"
    append-to-body
    dialog-class="zf-conflict-dialog zf-dialog-max-h-90 zf-dialog-body-scroll"
  >
    <template #header>
      <div class="conflict-dialog__title">
        <i-heroicons-information-circle class="conflict-dialog__title-icon" />
        <span>多预览器后缀</span>
        <span class="conflict-dialog__count">{{ conflictSummary.length }} 项</span>
      </div>
    </template>
    <div class="conflict-dialog-body">
      <p class="conflict-dialog__intro">
        以下后缀配置了多个预览器，<strong>序号小者优先</strong>，标有「默认」的为生效预览器。
        可删除多余预览器、拖动调整顺序，或一键只保留优先级最高的。
      </p>
      <ul class="zf-conflict-list">
        <li v-for="row in conflictSummary" :key="row.suffix" class="zf-conflict-row">
          <div class="conflict-row__header">
            <span class="conflict-row__bar" aria-hidden="true" />
            <code class="conflict-row__suffix">.{{ row.suffix }}</code>
            <span class="conflict-row__meta">{{ row.involved.length }} 个预览器</span>
            <el-button
              link
              size="small"
              type="primary"
              class="conflict-row__keep-first"
              @click="handleKeepOnlyActive(row.suffix)"
            >
              保留优先级最高的
            </el-button>
          </div>
          <div
            :ref="(el) => registerChainEl(el as HTMLElement | null, row.suffix, row.involved)"
            class="conflict-row__chain"
            :data-suffix="row.suffix"
          >
            <span
              v-for="item in row.involved"
              :key="item.key"
              class="zf-conflict-tag"
              :class="{ 'is-active': item.isActive, 'is-fixed': !item.editable }"
              data-conflict-tag
              :data-key="item.key"
              :title="item.editable ? '拖拽调整顺序' : '固定预览器，后缀不可移除'"
            >
              <span class="zf-conflict-tag__seq" :class="{ 'is-active': item.isActive }">
                {{ item.isActive ? '默认' : item.priority }}
              </span>
              <span class="zf-conflict-tag__name">{{ item.name }}</span>
              <button
                v-if="item.editable"
                type="button"
                class="zf-conflict-tag__close"
                data-conflict-tag-remove
                :aria-label="`从 ${item.name} 移除 .${row.suffix}`"
                @click.stop="handleRemoveFromPreviewer(item.key, row.suffix)"
              >
                <i-heroicons-x-mark />
              </button>
            </span>
          </div>
        </li>
      </ul>
      <p v-if="conflictSummary.length === 0" class="conflict-dialog__empty">已无多预览器后缀冲突</p>
    </div>
    <template #footer="{ close }">
      <div class="zf-btn-row flex w-full flex-wrap justify-end gap-2">
        <el-button
          v-if="conflictSummary.length > 0"
          type="warning"
          plain
          class="max-sm:w-full"
          @click="handleKeepAllActive"
        >
          全部保留优先级最高的
        </el-button>
        <div class="zf-btn-row flex shrink-0 gap-2">
          <el-button @click="close">取消</el-button>
          <el-button type="primary" @click="handleApply">应用修改</el-button>
        </div>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import Sortable from 'sortablejs'
import MessageBox from '~/components/messageBox/messageBox'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import usePreviewerConfig from '~/composables/admin/usePreviewerConfig'

interface SortableHandle {
  el: HTMLElement
  destroy: () => void
}

const props = defineProps<{
  previewer: ReturnType<typeof usePreviewerConfig>
}>()

const visible = defineModel<boolean>({ default: false })
const toast = useToast()
const draftSettings = ref<Record<string, unknown> | null>(null)
const draftPreviewer = usePreviewerConfig(draftSettings)
const conflictSummary = draftPreviewer.conflictSummary

const chainSortableMap = new Map<string, SortableHandle>()
const destroyChainSortable = (suffix: string) => {
  const inst = chainSortableMap.get(suffix)
  if (inst) {
    inst.destroy()
    chainSortableMap.delete(suffix)
  }
}
const destroyAllChainSortables = () => {
  chainSortableMap.forEach((inst) => inst.destroy())
  chainSortableMap.clear()
}
const registerChainEl = (el: HTMLElement | null, suffix: string, _involved: unknown) => {
  if (!el) {
    destroyChainSortable(suffix)
    return
  }
  const exist = chainSortableMap.get(suffix)
  if (exist && exist.el === el) return
  destroyChainSortable(suffix)

  const sortable = Sortable.create(el, {
    animation: 150,
    draggable: '[data-conflict-tag]',
    filter: '[data-conflict-tag-remove]',
    preventOnFilter: false,
    ghostClass: 'zf-conflict-tag--ghost',
    chosenClass: 'zf-conflict-tag--chosen',
    dragClass: 'zf-conflict-tag--drag',
    onEnd: (evt) => {
      const { oldIndex, newIndex } = evt
      if (oldIndex === newIndex) return
      const tags = Array.from(el.querySelectorAll<HTMLElement>('[data-conflict-tag]'))
      const newKeys = tags.map((node) => node.dataset.key).filter((key): key is string => !!key)
      const oldKeys = [...newKeys]
      const [moved] = oldKeys.splice(newIndex ?? 0, 1)
      oldKeys.splice(oldIndex ?? 0, 0, moved)
      draftPreviewer.reorderInvolvedPreviewers(oldKeys, newKeys)
    },
  }) as SortableHandle
  chainSortableMap.set(suffix, sortable)
}

const handleRemoveFromPreviewer = (previewerKey: string, suffix: string) => {
  draftPreviewer.removeSuffixFromPreviewer(previewerKey, suffix)
}

const handleKeepOnlyActive = (suffix: string) => {
  const removed = draftPreviewer.keepOnlyActiveForSuffix(suffix)
  if (removed === 0) {
    toast.info('没有可清理的预览器（其余均为固定预览器）')
  }
}

const handleKeepAllActive = () => {
  if (conflictSummary.value.length === 0) return
  MessageBox.confirm(
    `将清理全部 ${conflictSummary.value.length} 项后缀的非首位预览器，仅保留每项中优先级最高的，是否继续？`,
    '批量清理确认',
    {
      confirmButtonText: '确认清理',
      cancelButtonText: '取消',
      type: 'warning',
    }
  )
    .then(() => {
      const removed = draftPreviewer.keepOnlyActiveForAll()
      if (removed === 0) {
        toast.info('没有可清理的预览器（其余均为固定预览器）')
      } else {
        toast.success(`已清理 ${removed} 项预览器配置`)
      }
    })
    .catch(() => {})
}

const handleApply = () => {
  if (!draftSettings.value) return
  props.previewer.applySettings(draftSettings.value, draftPreviewer.previewerOrder.value)
  visible.value = false
}

watch(
  visible,
  (value) => {
    if (value) {
      draftSettings.value = props.previewer.getSettings()
      draftPreviewer.initPreviewerOrder()
    } else {
      nextTick(() => destroyAllChainSortables())
    }
  },
  { flush: 'sync' }
)

watch(conflictSummary, () => {
  const activeSuffixes = new Set(conflictSummary.value.map((r) => r.suffix))
  chainSortableMap.forEach((_, suffix) => {
    if (!activeSuffixes.has(suffix)) destroyChainSortable(suffix)
  })
})

onBeforeUnmount(() => {
  destroyAllChainSortables()
})
</script>

<style scoped lang="scss">
.conflict-dialog__title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 18px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.conflict-dialog__title-icon {
  font-size: 20px;
  color: rgb(var(--zf-text-zp-rgb));
  flex-shrink: 0;
}

.conflict-dialog__count {
  margin-left: auto;
  font-size: 12px;
  font-weight: 500;
  color: rgb(var(--zf-text-zp-rgb));
  background: var(--el-color-primary-light-9);
  border: 1px solid var(--el-color-primary-light-7);
  padding: 2px 10px;
  border-radius: 999px;
}

.conflict-dialog__intro {
  margin: 0 0 8px;
  font-size: 13px;
  line-height: 1.65;
  color: var(--el-text-color-secondary);
}

.zf-conflict-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--el-border-color-lighter);
}

.zf-conflict-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 4px 14px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  transition: background-color 0.18s ease;

  &:hover {
    background: var(--zf-hover-bg);
  }
}

.conflict-row__header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.conflict-row__bar {
  width: 3px;
  height: 16px;
  border-radius: 2px;
  background: var(--el-color-primary);
  flex-shrink: 0;
}

.conflict-row__suffix {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 16px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  background: transparent;
  border: 0;
  padding: 0;
  flex-shrink: 0;
  letter-spacing: 0.2px;
}

.conflict-row__meta {
  margin-left: auto;
  font-size: 12px;
  color: var(--el-text-color-placeholder);
  flex-shrink: 0;
}

.conflict-row__chain {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding-left: 13px;
  min-width: 0;
}

.conflict-row__keep-first {
  margin-left: 8px;
  flex-shrink: 0;
}

.conflict-dialog__empty {
  margin: 16px 0 0;
  text-align: center;
  font-size: 13px;
  color: var(--el-text-color-placeholder);
}

.zf-conflict-tag {
  display: inline-flex;
  align-items: stretch;
  padding: 0;
  border-radius: var(--zf-radius-sm);
  font-size: 12px;
  line-height: 1.5;
  border: 1px solid var(--el-border-color);
  color: var(--el-text-color-regular);
  background: var(--el-bg-color);
  cursor: grab;
  user-select: none;
  overflow: hidden;
  transition:
    border-color 0.18s ease,
    background-color 0.18s ease,
    box-shadow 0.18s ease;

  &:hover {
    border-color: var(--el-color-primary-light-5);
  }

  &:active {
    cursor: grabbing;
  }
}

.zf-conflict-tag.is-fixed {
  cursor: default;

  &:hover {
    border-color: var(--el-border-color);
  }

  &:active {
    cursor: default;
  }
}

.zf-conflict-tag.is-active {
  background: var(--el-color-primary-light-9);
  color: rgb(var(--zf-text-zp-rgb));
  border-color: var(--el-color-primary-light-5);
  font-weight: 500;
}

.zf-conflict-tag__seq {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  padding: 0 6px;
  background: var(--el-fill-color);
  color: var(--el-text-color-regular);
  font-weight: 600;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  border-right: 1px solid var(--el-border-color);
  flex-shrink: 0;
}

.zf-conflict-tag__seq.is-active {
  background: var(--el-color-primary);
  color: var(--el-color-white);
  font-size: 10px;
  letter-spacing: 0.4px;
  padding: 0 8px;
  border-right-color: var(--el-color-primary);
}

.zf-conflict-tag__name {
  display: inline-flex;
  align-items: center;
  padding: 3px 8px;
}

.zf-conflict-tag.is-fixed .zf-conflict-tag__name {
  padding-right: 10px;
}

.zf-conflict-tag--ghost {
  opacity: 0.4;
  background: var(--el-color-primary-light-9);
  border-style: dashed;
}

.zf-conflict-tag--chosen {
  box-shadow: 0 2px 8px rgb(var(--zfile-primary-rgb) / 0.18);
}

.zf-conflict-tag--drag {
  cursor: grabbing;
}

.zf-conflict-tag__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  margin-right: 4px;
  padding: 0;
  border: 0;
  border-radius: var(--zf-radius-sm);
  background: transparent;
  color: var(--el-text-color-placeholder);
  cursor: pointer;
  font-size: 12px;
  flex-shrink: 0;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;

  &:hover {
    background: var(--el-color-danger-light-9);
    color: var(--el-color-danger);
  }

  &:focus-visible {
    outline: 2px solid var(--el-color-primary-light-5);
    outline-offset: 1px;
  }
}

.zf-conflict-tag.is-active .zf-conflict-tag__close:hover {
  background: var(--el-color-danger-light-9);
}

@media (max-width: 640px) {
  .zf-conflict-row {
    padding: 10px 4px 12px;
  }

  .conflict-row__suffix {
    font-size: 15px;
  }

  .conflict-row__meta {
    font-size: 11px;
  }
}
</style>
