<template>
  <AdminSettingLayout>
    <ProxyPoolPanel />
  </AdminSettingLayout>
</template>

<script setup lang="ts">
import ProxyPoolPanel from '~/components/admin/proxy/ProxyPoolPanel.vue'
</script>

<route lang="yaml">
meta:
  layout: admin
  name: 代理池管理
</route>
