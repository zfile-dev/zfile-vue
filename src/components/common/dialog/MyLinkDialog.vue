<template>
  <UserLinkManagerDialog
    v-model="visibleProxy"
    :title="title"
    :total="total"
    :show-total="status.firstLoadCompleted && !status.loading"
  >
    <ShareListTable
      v-if="kind === 'share'"
      mode="user"
      embedded-in-dialog
      :storage-list="storageList"
      :active-storage-key="activeStorageKey"
      :active="visibleProxy"
      @status-change="handleStatusChange"
      @total-change="handleTotalChange"
    />
    <UserShortLinkListTable
      v-else-if="kind === 'shortLink'"
      embedded-in-dialog
      :storage-list="storageList"
      :active-storage-key="activeStorageKey"
      :active="visibleProxy"
      @status-change="handleStatusChange"
      @total-change="handleTotalChange"
    />
    <FavoriteListTable
      v-else
      embedded-in-dialog
      :active="visibleProxy"
      @status-change="handleStatusChange"
      @total-change="handleTotalChange"
      @navigate="visibleProxy = false"
    />
  </UserLinkManagerDialog>
</template>

<script setup lang="ts">
import UserLinkManagerDialog from '~/components/common/dialog/UserLinkManagerDialog.vue'
import { useManagedListDialog } from '~/composables/useManagedListDialog'
import type { StorageOption } from '~/types/link-list-table'

const ShareListTable = defineAsyncComponent(() => import('~/components/share/ShareListTable.vue'))
const UserShortLinkListTable = defineAsyncComponent(
  () => import('~/components/short-link/UserShortLinkListTable.vue')
)
const FavoriteListTable = defineAsyncComponent(
  () => import('~/components/favorite/FavoriteListTable.vue')
)

const props = withDefaults(
  defineProps<{
    kind: 'share' | 'shortLink' | 'favorite'
    visible?: boolean
    storageList?: StorageOption[]
    activeStorageKey?: string
  }>(),
  {
    visible: false,
    storageList: () => [],
    activeStorageKey: '',
  }
)
const emit = defineEmits<{
  (_e: 'update:visible', _value: boolean): void
}>()

const TITLES = { share: '我的分享', shortLink: '我的短链', favorite: '我的收藏' }
const title = computed(() => TITLES[props.kind])
const { visibleProxy, status, total, handleStatusChange, handleTotalChange } = useManagedListDialog(
  props,
  emit
)
</script>
