<template>
  <div class="w-full max-w-md pt-4 text-center text-xs text-secondary sm:-mb-2 lg:-mb-8">
    <IcpLink v-if="showIcp" :icp="icp" :icp-link="icpLink" />
    <span v-if="showIcp && copyrightText" class="select-none px-1 text-placeholder">|</span>
    <CopyrightText v-if="copyrightText" :content="copyrightText" />
  </div>
</template>

<script setup lang="ts">
import CopyrightText from '~/components/layout/CopyrightText.vue'
import IcpLink from '~/components/layout/IcpLink.vue'
import useStorageConfigStore from '~/stores/storage-config'
import useEdition from '~/composables/useEdition'

const storageConfigStore = useStorageConfigStore()
const { proAuthorized } = useEdition()

const icp = computed(() => storageConfigStore.globalConfig?.icp || '')
const icpLink = computed(() => storageConfigStore.globalConfig?.icpLink || '')
const showIcp = computed(
  () => storageConfigStore.globalConfig?.loginShowIcp !== false && Boolean(icp.value)
)
const copyrightText = computed(() => {
  if (proAuthorized.value) {
    return storageConfigStore.globalConfig?.loginCopyright || ''
  }
  return '© {{year}} [ZFile](https://github.com/zfile-dev/zfile). All rights reserved.'
})
</script>
