<template>
  <ZDialog
    v-model="visible"
    class="zf-dialog-max-w-95"
    dialog-class="zf-pwd-cache-dialog zf-dialog-max-h-80"
    :show-footer="false"
    size="md"
    top="6vh"
    destroy-on-close
    close-on-back
  >
    <template #header>
      <ZDialogHeader :icon="KeyIcon">
        <template #title>
          <span class="flex items-center gap-2">
            <span class="truncate">密码缓存管理</span>
            <el-tag v-if="cacheList.length > 0" size="small" type="info" effect="light" round>
              {{ cacheList.length }} 条
            </el-tag>
          </span>
        </template>
      </ZDialogHeader>
    </template>

    <div class="min-h-28">
      <div v-if="cacheList.length === 0" class="zf-state zf-state--compact py-10">
        <div class="zf-icon-tile zf-icon-tile--md">
          <i-heroicons-lock-open class="h-5 w-5" />
        </div>
        <div class="zf-state__title">暂无密码缓存</div>
        <p class="zf-state__desc">访问受密码保护的文件夹后，缓存记录会显示在这里。</p>
      </div>

      <template v-else>
        <div class="zf-pwd-cache-dialog__table-wrap">
          <el-table
            class="cache-table"
            :data="cacheList"
            size="small"
            max-height="340"
            table-layout="fixed"
          >
            <el-table-column label="来源" width="90" align="center">
              <template #default="{ row }">
                <el-tag size="small" :type="scopeTagType(row.scope)" effect="light" round>
                  {{ scopeLabel(row.scope) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="存储源" width="130" show-overflow-tooltip>
              <template #default="{ row }">
                {{ storageLabel(row) }}
              </template>
            </el-table-column>
            <el-table-column prop="pattern" label="路径规则" show-overflow-tooltip />
            <el-table-column width="90" align="center">
              <template #header>
                <div class="flex items-center justify-center gap-1">
                  <span>类型</span>
                  <el-tooltip placement="top">
                    <template #content>
                      <div class="space-y-1 text-xs">
                        <div><strong>持久</strong>：已勾选"记住密码"，下次访问自动使用</div>
                        <div><strong>临时</strong>：仅当前会话有效，用于预览文件等操作</div>
                      </div>
                    </template>
                    <i-mdi-information-outline class="h-3.5 w-3.5 cursor-help text-placeholder" />
                  </el-tooltip>
                </div>
              </template>
              <template #default="{ row }">
                <el-tag size="small" :type="typeTagType(row.type)" effect="light" round>
                  {{ typeLabel(row.type) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="70" align="center">
              <template #default="{ row }">
                <el-popconfirm
                  title="确定删除该缓存记录？"
                  confirm-button-text="删除"
                  confirm-button-type="danger"
                  cancel-button-text="取消"
                  @confirm="handleRemove(row)"
                >
                  <template #reference>
                    <el-button size="small" type="danger" text>删除</el-button>
                  </template>
                </el-popconfirm>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </template>
    </div>

    <template v-if="cacheList.length > 0" #footer>
      <div class="flex justify-end gap-3">
        <el-button class="min-w-24" @click="visible = false">关闭</el-button>
        <el-button type="danger" class="min-w-24" @click="handleClearAll">清除全部缓存</el-button>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import { ElTableColumn as TableColumn } from 'element-plus'
import { computed } from 'vue'
import { ElButton, ElTag } from 'element-plus'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import ZDialogHeader from '~/components/common/dialog/ZDialogHeader.vue'
import KeyIcon from '~icons/heroicons/key'
import MessageBox from '~/components/messageBox/messageBox'
import useFilePwd from '~/composables/file/useFilePwd'
import type { PwdCacheItem } from '~/composables/file/useFilePwd'
import useHeaderStorageList from '~/composables/header/useHeaderStorageList'
import useStorageConfigStore from '~/stores/storage-config'

const toast = useToast()

const { getPwdCacheList, removePwdCacheItem, clearPwdCache } = useFilePwd()
const { findStorageByKey } = useHeaderStorageList()
const storageConfigStore = useStorageConfigStore()

const props = defineProps({
  modelValue: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue'])

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
})

const cacheList = computed(() => getPwdCacheList())

const scopeLabel = (scope: PwdCacheItem['scope']) => (scope === 'share' ? '分享' : '存储源')
const scopeTagType = (scope: PwdCacheItem['scope']) => (scope === 'share' ? 'warning' : 'success')
const typeLabel = (type: PwdCacheItem['type']) => (type === 'persistent' ? '持久' : '临时')
const typeTagType = (type: PwdCacheItem['type']) => (type === 'persistent' ? 'primary' : 'info')
const storageLabel = (row: PwdCacheItem) => {
  let storageKey = row.storageKey

  if (row.scope === 'share') {
    if (storageConfigStore.shareRuntime.shareKey !== row.storageKey) {
      return row.storageKey
    }
    storageKey = storageConfigStore.shareRuntime.storageKey
  }

  return findStorageByKey(storageKey)?.name || storageKey || row.storageKey
}

const handleRemove = (row: PwdCacheItem) => {
  removePwdCacheItem(row.storageKey, row.pattern, row.scope)
  toast.success('已删除')
  if (cacheList.value.length === 0) {
    visible.value = false
  }
}

const handleClearAll = async () => {
  try {
    await MessageBox.confirm(
      `确定要清空所有 ${cacheList.value.length} 条密码缓存吗？`,
      '清空密码缓存',
      {
        type: 'warning',
        confirmButtonText: '清空',
        cancelButtonText: '取消',
        danger: true,
      }
    )
  } catch (reason) {
    if (reason === 'cancel' || reason === 'close') return
    throw reason
  }
  clearPwdCache()
  visible.value = false
}

const ElTableColumn = TableColumn<PwdCacheItem>
</script>

<style scoped>
.zf-pwd-cache-dialog__table-wrap {
  @apply overflow-hidden rounded-zf-lg border border-border-light;
}

:deep(.cache-table .el-table__header-wrapper .el-table__cell) {
  background: var(--zf-tile-bg);
  font-weight: 600;
}

:deep(.cache-table::before),
:deep(.cache-table .el-table__inner-wrapper::before) {
  display: none;
}
</style>
