<template>
  <ZInfoCard type="warning" size="sm" :title="`站点地址是环回地址（${currentHostname}）`">
    如果 {{ serviceName }} 运行在独立网络的 Docker 容器或其他机器上，这个地址会指向它自身，无法访问
    ZFile 所在主机。
  </ZInfoCard>
</template>

<script setup lang="ts">
import ZInfoCard from '~/components/ZInfoCard.vue'

withDefaults(
  defineProps<{
    serviceName?: string
    currentHostname?: string
  }>(),
  {
    serviceName: '预览服务',
    currentHostname: 'localhost',
  }
)
</script>
