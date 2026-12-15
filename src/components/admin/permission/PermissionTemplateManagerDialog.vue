<template>
  <ZDialog
    v-model="visible"
    show-full-btn
    top="5vh"
    size="xl"
    title="权限模板"
    subtitle="常用的权限组合，可在编辑权限和批量设置时一键套用"
    :icon="ViewGridIcon"
    icon-tone="primary"
    dialog-class="zf-permission-template-dialog zf-dialog-max-w-95 zf-dialog-max-h-90 zf-dialog-content-flex-col"
    append-to-body
    :before-close="guardClose"
  >
    <div class="zf-template-manager">
      <aside class="zf-template-manager__aside">
        <el-input
          v-model="templateKeyword"
          size="default"
          placeholder="搜索模板"
          clearable
          aria-label="搜索模板"
          class="zf-input--comfortable mb-3"
        >
          <template #prefix>
            <i-heroicons-magnifying-glass class="h-4 w-4" />
          </template>
        </el-input>
        <ul class="zf-template-manager__list" aria-label="权限模板">
          <li
            v-for="item in visibleTemplates"
            :key="item.tpl.id ?? undefined"
            class="zf-template-manager__row"
          >
            <button
              type="button"
              class="zf-template-manager__item zf-template-manager__item--saved"
              :class="{ 'zf-template-manager__item--active': isEditing(item.tpl) }"
              :aria-current="isEditing(item.tpl) ? 'true' : undefined"
              @click="selectTemplate(item.tpl)"
            >
              <span
                class="zf-template-manager__initial zf-hue-tile"
                :class="TEMPLATE_HUES[item.index % TEMPLATE_HUES.length]"
                aria-hidden="true"
              >
                {{ initialOf(isEditing(item.tpl) ? editingTemplate?.name : item.tpl.name) }}
              </span>
              <span class="min-w-0 flex-1">
                <span class="zf-template-manager__name">
                  {{ isEditing(item.tpl) ? editingTemplate?.name || '未命名' : item.tpl.name }}
                </span>
                <span class="block text-xs tabular-nums text-secondary">
                  {{ itemCount(item.tpl) }} 项
                </span>
              </span>
              <span v-if="isEditing(item.tpl) && isEditingDirty" class="zf-template-manager__dot">
                <span class="sr-only">有未保存的修改</span>
              </span>
            </button>
            <div class="zf-template-manager__actions">
              <el-tooltip
                content="复制为新模板"
                placement="top"
                :enterable="false"
                popper-style="pointer-events: none"
              >
                <button
                  type="button"
                  class="zf-icon-btn zf-icon-btn--sm"
                  :aria-label="`复制模板「${item.tpl.name}」为新模板`"
                  :disabled="templateSaving"
                  @click="duplicateTemplate(item.tpl)"
                >
                  <i-heroicons-document-duplicate class="h-4 w-4" />
                </button>
              </el-tooltip>
              <el-tooltip
                content="删除模板"
                placement="top"
                :enterable="false"
                popper-style="pointer-events: none"
              >
                <button
                  type="button"
                  class="zf-icon-btn zf-icon-btn--sm zf-icon-btn--danger"
                  :aria-label="`删除模板「${item.tpl.name}」`"
                  :disabled="templateSaving"
                  @click="deleteTemplate(item.tpl)"
                >
                  <i-heroicons-trash class="h-4 w-4" />
                </button>
              </el-tooltip>
            </div>
          </li>
          <li v-if="isCreating">
            <div class="zf-template-manager__item zf-template-manager__item--active">
              <span
                class="zf-template-manager__initial zf-hue--blue zf-hue-tile"
                aria-hidden="true"
              >
                {{ initialOf(editingTemplate?.name) }}
              </span>
              <span class="min-w-0 flex-1">
                <span class="zf-template-manager__name">
                  {{ editingTemplate?.name || '未命名' }}
                </span>
                <span class="block text-xs text-secondary">未保存</span>
              </span>
              <span class="zf-template-manager__dot" aria-hidden="true"></span>
            </div>
          </li>
          <li
            v-if="templateKeyword && visibleTemplates.length === 0"
            class="px-2.5 py-2 text-xs text-secondary"
          >
            没有名称包含「{{ templateKeyword }}」的模板
          </li>
        </ul>
        <el-button type="primary" plain class="zf-template-manager__add" @click="createTemplate">
          <i-heroicons-plus class="mr-1.5 h-4 w-4" />
          新建模板
        </el-button>
      </aside>

      <section v-if="editingTemplate" class="min-w-0">
        <div class="flex flex-wrap items-center gap-2.5">
          <input
            ref="nameInputRef"
            v-model="editingTemplate.name"
            class="zf-template-manager__name-input"
            placeholder="模板名称"
            aria-label="模板名称"
            maxlength="50"
          />
          <span v-if="isEditingDirty || isCreating" class="zf-template-manager__dirty">
            <span class="zf-template-manager__dot" aria-hidden="true"></span>
            未保存
          </span>
        </div>
        <div class="zf-template-manager__editor" data-dialog-scroll>
          <PermissionSelector
            v-model="editingTemplate.permissions"
            variant="pills"
            :permission-groups="permissionGroups"
            :baseline="isCreating ? null : editingBaseline"
            sticky-toolbar
          />
        </div>
      </section>
      <div v-else class="flex min-h-[16rem] items-center justify-center text-sm text-secondary">
        {{ templates.length ? '选择左侧模板，或新建一个' : '还没有模板，点「新建模板」创建第一个' }}
      </div>
    </div>
    <template #footer>
      <div class="flex w-full flex-wrap items-center gap-2">
        <span class="zf-template-manager__diff" :title="diffTitle">
          <template v-if="editingTemplate && isCreating">
            新模板，已勾选 {{ editingTemplate.permissions.length }} 项
          </template>
          <template v-else-if="diff.added.length || diff.removed.length">
            <template v-if="diff.added.length">
              <b>新增 {{ diff.added.length }} 项</b>：{{ diff.added.join('、') }}
            </template>
            <template v-if="diff.removed.length">
              <span v-if="diff.added.length" class="mx-1.5"></span>
              <b>移除 {{ diff.removed.length }} 项</b>：{{ diff.removed.join('、') }}
            </template>
          </template>
          <template v-else-if="isEditingDirty">改了名称</template>
          <template v-else-if="editingTemplate">没有改动</template>
        </span>
        <el-button @click="requestClose">关闭</el-button>
        <el-button
          type="primary"
          :loading="templateSaving"
          :disabled="!editingTemplate || (!isEditingDirty && !isCreating)"
          @click="saveTemplate"
        >
          保存模板
        </el-button>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import type { PropType } from 'vue'
import PermissionSelector from '~/components/admin/permission/PermissionSelector.vue'
import ViewGridIcon from '~icons/mdi/view-grid-outline'
import type { PermissionTemplate } from '~/composables/admin/usePermissionTemplate'
import type { PermissionGroup } from '~/types/admin/permission-group'
import MessageBox from '~/components/messageBox/messageBox'
import {
  listPermissionTemplateReq,
  savePermissionTemplateReq,
  deletePermissionTemplateReq,
} from '~/api/admin/admin-permission-template'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  permissionGroups: { type: Array as PropType<PermissionGroup[]>, default: () => [] },
})
const emit = defineEmits(['update:modelValue', 'change'])

const toast = useToast()
const visible = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v),
})
const clone = (v: PermissionTemplate): PermissionTemplate => JSON.parse(JSON.stringify(v))

const templates = ref<PermissionTemplate[]>([])
const editingTemplate = ref<PermissionTemplate | null>(null)
const nameInputRef = ref<HTMLInputElement>()
const focusTemplateName = useInputAutofocus(
  () => nameInputRef.value,
  () => visible.value && isCreating.value
)
const templateSaving = ref(false)
const editingSnapshot = ref('')
const serialize = (tpl: PermissionTemplate | null) =>
  JSON.stringify(tpl ? { ...tpl, permissions: [...(tpl.permissions || [])].sort() } : null)

const isEditingDirty = computed(
  () => editingTemplate.value !== null && serialize(editingTemplate.value) !== editingSnapshot.value
)

const editingBaseline = computed<string[] | null>(() => {
  if (!editingSnapshot.value) return null
  const snapshot = JSON.parse(editingSnapshot.value) as PermissionTemplate | null
  return snapshot ? snapshot.permissions || [] : null
})

const TEMPLATE_HUES = [
  'zf-hue--sky',
  'zf-hue--emerald',
  'zf-hue--violet',
  'zf-hue--amber',
  'zf-hue--rose',
  'zf-hue--indigo',
]

const NEW_TEMPLATE_NAME = '新模板'
const templateKeyword = ref('')
const visibleTemplates = computed(() => {
  const keyword = templateKeyword.value.trim().toLowerCase()
  return templates.value
    .map((tpl, index) => ({ tpl, index }))
    .filter(({ tpl }) => !keyword || tpl.name.toLowerCase().includes(keyword))
})

const isCreating = computed(
  () => editingTemplate.value !== null && editingTemplate.value.id === null
)
const hasUnsavedChanges = computed(
  () =>
    isEditingDirty.value ||
    (isCreating.value &&
      ((editingTemplate.value?.permissions.length ?? 0) > 0 ||
        editingTemplate.value?.name !== NEW_TEMPLATE_NAME))
)
const isEditing = (tpl: PermissionTemplate) =>
  editingTemplate.value !== null && editingTemplate.value.id === tpl.id
const initialOf = (name?: string | null) => (name || '').trim().charAt(0) || '新'
const itemCount = (tpl: PermissionTemplate) =>
  (isEditing(tpl) ? editingTemplate.value?.permissions : tpl.permissions)?.length ?? 0

const nameMap = computed(() => {
  const map: Record<string, string> = {}
  props.permissionGroups.forEach((group) =>
    group.permissions.forEach((perm) => (map[perm.value] = perm.name))
  )
  return map
})

const diff = computed(() => {
  const current = editingTemplate.value?.permissions ?? []
  const base = editingBaseline.value ?? []
  const toNames = (values: string[]) => values.map((v) => nameMap.value[v] ?? v)
  return {
    added: toNames(current.filter((v) => !base.includes(v))),
    removed: toNames(base.filter((v) => !current.includes(v))),
  }
})

const diffTitle = computed(() =>
  [
    diff.value.added.length ? `新增：${diff.value.added.join('、')}` : '',
    diff.value.removed.length ? `移除：${diff.value.removed.join('、')}` : '',
  ]
    .filter(Boolean)
    .join('\n')
)

const setEditing = (tpl?: PermissionTemplate | null) => {
  editingTemplate.value = tpl ? clone(tpl) : null
  editingSnapshot.value = serialize(editingTemplate.value)
}

const loadTemplates = () => {
  return listPermissionTemplateReq().then((res) => {
    templates.value = (res.data || []).map((t: PermissionTemplate) => ({
      id: t.id,
      name: t.name,
      permissions: t.permissions || [],
    }))
  })
}

watch(visible, (val) => {
  if (val) {
    templateKeyword.value = ''
    loadTemplates().then(() => {
      if (!editingTemplate.value && templates.value.length > 0) {
        setEditing(templates.value[0])
      }
    })
  }
})

let confirmingDiscard = false
const guardEditingChanges = (action: () => void) => {
  if (confirmingDiscard) return
  if (!hasUnsavedChanges.value) {
    action()
    return
  }
  confirmingDiscard = true
  MessageBox.confirm('当前模板有未保存的修改，放弃后无法恢复。', '放弃未保存的修改？', {
    danger: true,
    confirmButtonText: '放弃修改',
    cancelButtonText: '继续编辑',
    type: 'warning',
  })
    .then(action)
    .catch((error) => {
      if (error !== 'cancel' && error !== 'close') console.error('确认放弃权限模板修改失败', error)
    })
    .finally(() => {
      confirmingDiscard = false
    })
}

const selectTemplate = (tpl: PermissionTemplate) => {
  if (editingTemplate.value && editingTemplate.value.id === tpl.id) return
  guardEditingChanges(() => setEditing(tpl))
}
const createTemplate = () => {
  guardEditingChanges(() => {
    setEditing({ id: null, name: NEW_TEMPLATE_NAME, permissions: [] })
    void focusTemplateName()
  })
}
const duplicateTemplate = (tpl: PermissionTemplate) => {
  const duplicate = () => {
    const source = isEditing(tpl) ? editingTemplate.value! : tpl
    const carried = isEditing(tpl) && isEditingDirty.value
    setEditing({
      id: null,
      name: `${source.name || '未命名'} 副本`,
      permissions: [...source.permissions],
    })
    void focusTemplateName()
    if (carried) toast.info('未保存的修改已带到副本，原模板保持不变')
  }
  if (isEditing(tpl)) duplicate()
  else guardEditingChanges(duplicate)
}

const guardClose = (done: () => void) => {
  guardEditingChanges(() => {
    setEditing(null)
    done()
  })
}
const requestClose = () => {
  guardClose(() => {
    visible.value = false
  })
}

const saveTemplate = () => {
  const tpl = editingTemplate.value
  if (!tpl || !tpl.name || !tpl.name.trim()) {
    toast.error('模板名称不能为空')
    return
  }
  templateSaving.value = true
  savePermissionTemplateReq({
    id: tpl.id,
    name: tpl.name.trim(),
    permissions: tpl.permissions || [],
  })
    .then((res) => {
      const savedId = res.data
      toast.success('模板已保存')
      emit('change')
      return loadTemplates().then(() => {
        const matched = templates.value.find((t) => t.id === savedId)
        setEditing(matched)
      })
    })
    .finally(() => {
      templateSaving.value = false
    })
}
const deleteTemplate = (tpl: PermissionTemplate) => {
  MessageBox.confirm(`确认删除模板「${tpl.name}」？`, '删除模板', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'warning',
    danger: true,
    callback: (action) => {
      if (action !== 'confirm' || tpl.id === null) return
      deletePermissionTemplateReq(tpl.id).then(() => {
        toast.success(`已删除模板「${tpl.name}」`)
        emit('change')
        const wasEditing = editingTemplate.value?.id === tpl.id
        loadTemplates().then(() => {
          if (wasEditing) setEditing(templates.value[0])
        })
      })
    },
  })
}
</script>

<style scoped>
.zf-template-manager {
  @apply grid grid-cols-1 gap-5 sm:grid-cols-[280px_minmax(0,1fr)];
}

.zf-template-manager__aside {
  @apply flex min-w-0 flex-col sm:border-r sm:border-zf-edge sm:pr-3.5;
}

.zf-template-manager__list {
  @apply flex max-h-[50vh] flex-col gap-0.5 overflow-y-auto;
}

.zf-template-manager__item {
  @apply flex w-full items-center gap-2.5 rounded-zf-md px-2.5 py-2 text-left transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

.zf-template-manager__item--active,
.zf-template-manager__item--active:hover {
  @apply bg-zp/10;
}

.zf-template-manager__row {
  @apply relative;
}

.zf-template-manager__item--saved {
  @apply pr-20;
}

.zf-template-manager__actions {
  @apply pointer-events-none absolute right-2 top-1/2 flex -translate-y-1/2 gap-0.5 opacity-0 transition-opacity;
}

.zf-template-manager__row:hover .zf-template-manager__actions,
.zf-template-manager__row:focus-within .zf-template-manager__actions {
  @apply pointer-events-auto opacity-100;
}

@media (hover: none) {
  .zf-template-manager__actions {
    @apply pointer-events-auto opacity-100;
  }
}

.zf-template-manager__initial {
  @apply flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-zf-sm text-xs font-semibold;
}

.zf-template-manager__name {
  @apply block truncate text-[13.5px] font-medium text-primary;
}

.zf-template-manager__item--active .zf-template-manager__name {
  @apply text-zp;
}

.zf-template-manager__dot {
  @apply inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-zp;
}

.zf-template-manager__add {
  @apply mt-1.5 w-full;
}

.zf-template-manager__name-input {
  @apply w-64 max-w-full border-0 border-b border-dashed border-border bg-transparent py-0.5 text-lg font-semibold text-primary outline-none transition-colors placeholder:font-normal placeholder:text-placeholder focus:border-solid focus:border-zp;
}

.zf-template-manager__dirty {
  @apply inline-flex h-[22px] items-center gap-1.5 rounded-full bg-zp/10 px-2 text-xs font-medium text-zp;
}

.zf-template-manager__editor {
  @apply mt-1 max-h-[58vh] overflow-y-auto;
}

.zf-template-manager__diff {
  @apply mr-auto min-w-0 flex-1 truncate text-left text-[13px] text-secondary;
}

.zf-template-manager__diff b {
  @apply font-medium text-primary;
}

:global(.zf-permission-template-dialog.zf-dialog--fullscreen .zf-template-manager__list) {
  max-height: 25vh;
}

:global(.zf-permission-template-dialog.zf-dialog--fullscreen .zf-template-manager__editor) {
  max-height: none;
}

@screen sm {
  :global(.zf-permission-template-dialog.zf-dialog--fullscreen .zf-template-manager) {
    @apply min-h-0 flex-1;
  }

  :global(.zf-permission-template-dialog.zf-dialog--fullscreen .zf-template-manager__aside),
  :global(.zf-permission-template-dialog.zf-dialog--fullscreen .zf-template-manager > section) {
    @apply flex min-h-0 flex-col;
  }

  :global(.zf-permission-template-dialog.zf-dialog--fullscreen .zf-template-manager__list),
  :global(.zf-permission-template-dialog.zf-dialog--fullscreen .zf-template-manager__editor) {
    @apply min-h-0 flex-1;
    max-height: none;
  }
}
</style>
