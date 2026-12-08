<template>
  <iframe
    class="h-full w-full border-0"
    :title="fileName"
    :srcdoc="previewDocument"
    sandbox="allow-scripts"
    referrerpolicy="no-referrer"
  />
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getFileTextReq } from '~/api/home/common'

const props = defineProps<{
  fileName: string
  fileUrl: string
  textContent?: string
}>()

const toast = useToast()
const fileContent = ref('')

onMounted(() => {
  if (props.textContent !== undefined) return
  getFileTextReq(props.fileUrl, 'text')
    .then((res) => {
      fileContent.value = res.data
    })
    .catch(() => {
      toast.error('文件加载失败，请检查文件地址是否有效，或服务器是否限制了访问。', {
        duration: 0,
        grouping: true,
      })
    })
})

const previewDocument = computed(() => {
  const document = new DOMParser().parseFromString(
    props.textContent !== undefined ? props.textContent : fileContent.value,
    'text/html'
  )
  // srcdoc 默认以宿主页面解析相对路径；文件资源应相对于原文件地址解析。
  const fileUrl = new URL(props.fileUrl, window.location.href)
  const base = document.querySelector('base[href]')
  if (base) {
    base.setAttribute('href', new URL(base.getAttribute('href')!, fileUrl).href)
  } else {
    const fileBase = document.createElement('base')
    fileBase.href = fileUrl.href
    document.head.prepend(fileBase)
  }
  // 不授予 allow-same-origin，阻止文件脚本访问宿主 DOM、Cookie 和本地存储。
  return `<!DOCTYPE html>\n${document.documentElement.outerHTML}`
})
</script>
