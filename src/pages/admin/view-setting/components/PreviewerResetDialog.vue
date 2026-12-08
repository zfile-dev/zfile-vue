<template>
  <ZDialog
    v-model="visible"
    title="恢复默认预览配置"
    :subtitle="subtitle"
    :icon="ArrowPathIcon"
    icon-tone="warning"
    size="md"
    dialog-class="zf-dialog-max-h-90 zf-dialog-body-scroll"
    append-to-body
    data-testid="admin-previewer-reset-dialog"
  >
    <div v-if="data" class="space-y-3 pb-1">
      <section v-if="data.priorityChanged" class="rounded-zf-lg border border-border-light">
        <header class="flex items-center gap-3 px-4 py-3">
          <i-heroicons-arrows-up-down class="h-5 w-5 shrink-0 text-secondary" aria-hidden="true" />
          <div class="min-w-0 flex-1">
            <div class="text-sm font-medium text-primary">优先级排序</div>
            <div class="text-xs text-secondary">{{ movedCount }} 个预览器的位置会变化</div>
          </div>
          <el-button size="small" @click="emit('reset-priority')">恢复此项</el-button>
        </header>
        <div class="grid gap-2 border-t border-border-light px-4 py-3 text-xs">
          <div
            v-for="line in orderLines"
            :key="line.label"
            class="grid grid-cols-[2.5rem_minmax(0,1fr)] items-start gap-2"
          >
            <span class="pt-0.5 text-secondary">{{ line.label }}</span>
            <ol class="flex flex-wrap gap-1">
              <li
                v-for="(name, i) in line.names"
                :key="name"
                class="inline-flex items-center gap-1 rounded-zf-sm border px-1.5 leading-5"
                :class="
                  data.currentOrderNames[i] === data.defaultOrderNames[i]
                    ? 'border-transparent bg-zf-tile text-regular'
                    : line.tone
                "
              >
                <span class="tabular-nums opacity-60">{{ i + 1 }}</span>
                {{ name }}
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section
        v-for="change in suffixChanges"
        :key="change.key"
        class="rounded-zf-lg border border-border-light"
        :data-testid="`admin-previewer-reset-${change.key}`"
      >
        <header class="flex items-center gap-3 px-4 py-3">
          <FileTypeIcon
            :name="PREVIEWER_ICON[change.key] ?? 'file-type-file'"
            class="h-6 w-6 shrink-0"
            aria-hidden="true"
          />
          <div class="min-w-0 flex-1">
            <div class="text-sm font-medium text-primary">{{ change.name }}</div>
            <div class="text-xs text-secondary">{{ change.summary }}</div>
          </div>
          <el-button size="small" @click="emit('reset-suffix', change.key)">恢复此项</el-button>
        </header>
        <div class="space-y-2 border-t border-border-light px-4 py-3">
          <div v-if="change.removed.length" class="flex flex-wrap items-center gap-1">
            <span class="mr-1 text-xs text-secondary">将移除</span>
            <span
              v-for="suffix in change.removed"
              :key="suffix"
              class="zf-tone--danger rounded-zf-sm border px-1.5 font-mono text-xs leading-5 line-through"
            >
              {{ suffix }}
            </span>
          </div>
          <div v-if="change.added.length" class="flex flex-wrap items-center gap-1">
            <span class="mr-1 text-xs text-secondary">将加回</span>
            <span
              v-for="suffix in change.added"
              :key="suffix"
              class="zf-tone--success rounded-zf-sm border px-1.5 font-mono text-xs leading-5"
            >
              {{ suffix }}
            </span>
          </div>
        </div>
      </section>
    </div>

    <template #footer>
      <div class="flex w-full flex-wrap items-center justify-between gap-3">
        <span class="text-xs text-secondary">恢复后立即保存，其他设置的修改也会一起保存。</span>
        <div class="zf-btn-row ml-auto flex gap-2">
          <el-button @click="visible = false">取消</el-button>
          <el-button type="primary" :loading="saveLoading" @click="emit('confirm')">
            全部恢复并保存
          </el-button>
        </div>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import ArrowPathIcon from '~icons/heroicons/arrow-path'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import FileTypeIcon from '~/components/FileTypeIcon.vue'
import { PREVIEWER_ICON } from '~/components/admin/view-setting/previewer-icon'
import type usePreviewerConfig from '~/composables/admin/usePreviewerConfig'

type ResetPreview = ReturnType<ReturnType<typeof usePreviewerConfig>['getResetPreview']>

const visible = defineModel<boolean>({ required: true })

const props = defineProps<{
  data: ResetPreview | null
  saveLoading: boolean
}>()

const emit = defineEmits<{
  'reset-priority': []
  'reset-suffix': [key: string]
  confirm: []
}>()

const suffixChanges = computed(() =>
  (props.data?.suffixChanges ?? []).map((change) => {
    const removed = change.currentSuffixes.filter((s) => !change.defaultSuffixes.includes(s))
    const added = change.defaultSuffixes.filter((s) => !change.currentSuffixes.includes(s))
    const parts = [
      removed.length ? `移除 ${removed.length} 个` : '',
      added.length ? `加回 ${added.length} 个` : '',
    ].filter(Boolean)
    return {
      ...change,
      removed,
      added,
      summary: parts.length ? `后缀${parts.join('，')}` : '后缀顺序不同',
    }
  })
)

const movedCount = computed(() => {
  const data = props.data
  if (!data) return 0
  return data.currentOrderNames.filter((name, i) => name !== data.defaultOrderNames[i]).length
})

const orderLines = computed(() => [
  { label: '当前', names: props.data?.currentOrderNames ?? [], tone: 'zf-tone--danger' },
  { label: '默认', names: props.data?.defaultOrderNames ?? [], tone: 'zf-tone--success' },
])

const subtitle = computed(() => {
  const count = suffixChanges.value.length + (props.data?.priorityChanged ? 1 : 0)
  return `${count} 项与默认不同，可逐项恢复，或全部恢复并保存。`
})
</script>
