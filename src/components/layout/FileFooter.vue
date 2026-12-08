<template>
  <footer
    v-if="hasFooterContent"
    class="flex min-h-[36px] flex-wrap items-center justify-center gap-x-2.5 gap-y-1 border-t border-border-light bg-surface/80 px-4 py-2 text-center text-xs text-secondary backdrop-blur-sm"
  >
    <IcpLink v-if="icp" :icp="icp" :icp-link="icpLink" />
    <span v-if="icp && homeCopyrightText" class="select-none text-placeholder">|</span>
    <CopyrightText v-if="homeCopyrightText" :content="homeCopyrightText" />
  </footer>
</template>

<script setup lang="ts">
import useStorageConfigStore from '~/stores/storage-config'
import CopyrightText from '~/components/layout/CopyrightText.vue'
import IcpLink from '~/components/layout/IcpLink.vue'
import useEdition from '~/composables/useEdition'

const storageConfigStore = useStorageConfigStore()
const { proAuthorized } = useEdition()

const icp = computed(() => storageConfigStore.globalConfig?.icp || '')
const icpLink = computed(() => storageConfigStore.globalConfig?.icpLink || '')

const homeCopyrightText = computed(() => {
  if (proAuthorized.value) {
    return storageConfigStore.globalConfig?.homeCopyright || ''
  }
  return '© {{year}} [ZFile](https://github.com/zfile-dev/zfile). All rights reserved.'
})

const hasFooterContent = computed(() => {
  return Boolean(storageConfigStore.globalConfig?.icp || homeCopyrightText.value)
})
</script>
