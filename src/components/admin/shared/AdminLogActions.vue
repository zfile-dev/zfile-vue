<template>
  <el-button
    type="danger"
    plain
    :icon="TrashIcon"
    :loading="deleting"
    :disabled="!selection"
    @click="open"
  >
    {{ selection?.canExpand ? '删除' : '删除所选' }}
  </el-button>

  <ZDialog
    v-model="visible"
    :title="`删除${entityName}`"
    size="xs"
    :auto-full-screen="false"
    append-to-body
  >
    <template v-if="pending">
      <template v-if="pending.canExpand">
        <p class="mb-3 text-sm text-regular">已选中本页全部记录，请选择删除范围。</p>
        <AdminRadioCardGroup
          v-model="scope"
          label="删除范围"
          :options="options"
          class="gap-2"
          card-class="gap-1 rounded-zf-lg p-3"
        />
      </template>
      <p v-else class="text-sm text-regular">
        确定删除选中的 {{ pending.ids.length }} 条{{ entityName }}？
      </p>
      <p class="mt-3 text-sm text-danger">删除后无法恢复。</p>
    </template>
    <template #footer="{ close }">
      <el-button @click="close">取消</el-button>
      <el-button type="danger" :loading="deleting" @click="confirm">
        删除 {{ scope === 'query' ? pending?.target.total : pending?.ids.length }} 条
      </el-button>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import TrashIcon from '~icons/heroicons/trash'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import AdminRadioCardGroup from './AdminRadioCardGroup.vue'
import {
  useAdminLogDelete,
  type AdminLogDeleteOptions,
} from '~/composables/admin/useAdminBatchDelete'

const props = defineProps<AdminLogDeleteOptions>()
const { selection, pending, scope, visible, deleting, open, confirm } = useAdminLogDelete(props)

const options = computed(() => {
  const snapshot = pending.value
  if (!snapshot) return []
  return [
    {
      value: 'page',
      title: `仅本页（${snapshot.ids.length} 条）`,
      description: '只删除本页勾选的记录，保留其他页。',
    },
    {
      value: 'query',
      title: `全部页（${snapshot.target.total} 条）`,
      description: snapshot.target.all
        ? `删除所有页面的全部${props.entityName}。`
        : '删除所有页面中符合当前筛选条件的记录。',
    },
  ] as const
})
</script>
