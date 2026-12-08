<template>
  <div class="mb-2">
    <el-button :icon="MagnifyingGlassIcon" :loading="loading" size="default" @click="detect">
      自动检测
    </el-button>
    <ZInfoCard v-if="result" :type="cardType" size="sm" class="mt-2">
      <div>{{ result.message }}</div>
      <ul v-if="result.candidates.length" class="mt-2 space-y-2">
        <li
          v-for="candidate in result.candidates"
          :key="candidate.encoding"
          class="flex items-start justify-between gap-3"
        >
          <div class="min-w-0">
            <div class="font-medium">
              {{ candidate.encoding }}
              <span class="ml-1 text-xs font-normal text-secondary">
                {{ candidate.decodedCount }}/{{ result.sampleCount }} 个文件名可正确解码
              </span>
            </div>
            <div
              v-for="(name, index) in candidate.sampleNames"
              :key="index"
              class="truncate text-xs text-secondary"
            >
              {{ name }}
            </div>
          </div>
          <span v-if="candidate.encoding === encoding" class="shrink-0 text-xs text-secondary">
            已选用
          </span>
          <el-button
            v-else
            link
            type="primary"
            class="shrink-0"
            @click="encoding = candidate.encoding"
          >
            使用
          </el-button>
        </li>
      </ul>
    </ZInfoCard>
  </div>
</template>

<script setup lang="ts">
import { detectFilenameEncodingReq } from '~/api/admin/admin-storage'
import type { FilenameEncodingDetectResult } from '~/types/admin/storage'
import type { StorageItem } from '../types'
import ZInfoCard from '~/components/ZInfoCard.vue'
import MagnifyingGlassIcon from '~icons/heroicons/magnifying-glass'

const storageItem = defineModel<StorageItem>('storageItem', { required: true })

const loading = ref(false)
const result = ref<FilenameEncodingDetectResult | null>(null)

const encoding = computed({
  get: () => storageItem.value.storageSourceAllParam.encoding,
  set: (value: string) => {
    storageItem.value.storageSourceAllParam.encoding = value
  },
})

const cardType = computed(() => {
  if (!result.value?.success) return 'danger'
  return result.value.recommendedEncoding ? 'success' : 'warning'
})

const detect = async () => {
  loading.value = true
  try {
    const res = await detectFilenameEncodingReq({
      type: storageItem.value.type,
      storageSourceAllParam: storageItem.value.storageSourceAllParam,
    })
    result.value = res.data
    if (res.data.recommendedEncoding) {
      encoding.value = res.data.recommendedEncoding
    }
  } catch {
    result.value = null
  } finally {
    loading.value = false
  }
}
</script>
