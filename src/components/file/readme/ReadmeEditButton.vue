<template>
  <div v-if="canEdit">
    <el-tooltip content="编辑目录文档" placement="top">
      <el-button type="primary" link :icon="PencilSquareIcon" size="small" @click.stop="editReadme">
        编辑
      </el-button>
    </el-tooltip>
  </div>
</template>

<script setup lang="ts">
import useStorageConfigStore from '~/stores/storage-config'
import PencilSquareIcon from '~icons/heroicons/pencil-square'

const router = useRouter()
const storageConfigStore = useStorageConfigStore()

const canEdit = computed(() => {
  const storageId = storageConfigStore.folderConfig.storageId
  const readmeConfigId = storageConfigStore.folderConfig.readmeConfigId
  return (
    storageConfigStore.loginInfo.isAdmin === true &&
    typeof storageId === 'number' &&
    Number.isInteger(storageId) &&
    storageId > 0 &&
    typeof readmeConfigId === 'number' &&
    Number.isInteger(readmeConfigId) &&
    readmeConfigId > 0
  )
})

const editReadme = () => {
  const storageId = storageConfigStore.folderConfig.storageId
  const readmeConfigId = storageConfigStore.folderConfig.readmeConfigId
  if (!canEdit.value || storageId === null || readmeConfigId === null) return

  void router.push({
    path: `/admin/storage-readme/${storageId}`,
    query: {
      readmeId: String(readmeConfigId),
    },
  })
}
</script>
