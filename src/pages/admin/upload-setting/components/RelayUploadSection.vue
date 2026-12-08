<template>
  <AdminSettingGroup
    id="upload-setting-relay"
    variant="card"
    :hue="UPLOAD_SECTION_HUES['upload-setting-relay']"
    :icon="ServerStackIcon"
    title="本地存储与代理上传"
    :changed-count="changes.sectionChanged('upload-setting-relay')"
  >
    <AdminSettingRow
      title="上传大小"
      description="每片不要超过反向代理的单次请求上限，如宝塔默认 50 MB、Cloudflare 100 MB。"
      control-width="lg"
      v-bind="changes.rowBinding('relaySize')"
    >
      <div class="grid w-full grid-cols-2 gap-2">
        <div
          class="min-w-0"
          :class="{
            'zf-admin-setting-row__field--invalid': !!changes.errorOf('tusChunkSizeMB'),
          }"
        >
          <label for="upload-setting-tus-chunk" class="mb-1 block text-xs text-secondary">
            每片大小
          </label>
          <el-input-number
            id="upload-setting-tus-chunk"
            v-model="config.tusChunkSizeMB"
            :min="1"
            :precision="0"
            :controls="false"
            align="left"
            class="!w-full"
          >
            <template #suffix>MB</template>
          </el-input-number>
        </div>
        <div
          class="min-w-0"
          :class="{
            'zf-admin-setting-row__field--invalid': !!changes.errorOf('tusMaxUploadSizeMB'),
          }"
        >
          <label
            for="upload-setting-tus-max-size"
            class="mb-1 block text-xs text-secondary"
            data-admin-search-keywords="文件大小限制 上传限制"
          >
            单文件上限
          </label>
          <el-input-number
            id="upload-setting-tus-max-size"
            v-model="config.tusMaxUploadSizeMB"
            :min="1"
            :precision="0"
            :controls="false"
            align="left"
            class="!w-full"
          >
            <template #suffix>MB</template>
          </el-input-number>
        </div>
      </div>
    </AdminSettingRow>

    <AdminSettingRow
      title="缓存存储路径"
      description="留空使用运行账户的系统临时目录。Docker 部署请映射到宿主机。"
      label-for="upload-setting-tus-path"
      control-width="lg"
      v-bind="changes.rowBinding('storagePath')"
    >
      <el-input
        id="upload-setting-tus-path"
        v-model="config.tusStoragePath"
        :placeholder="storagePathPlaceholder"
        clearable
      />
      <template #extra>
        <p v-if="storagePathModified" class="mb-1 text-xs text-warning sm:text-right">
          更换路径后，未完成的上传需要重新开始。
        </p>
        <p
          class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-secondary sm:justify-end"
          aria-live="polite"
        >
          <template v-if="storageSize !== null">
            <span>已占用 {{ formatBytes(storageSize) }}</span>
            <span v-if="storageStatus?.usableSpace != null" aria-hidden="true">·</span>
          </template>
          <span v-if="storageStatus?.usableSpace != null">
            剩余可用 {{ formatBytes(storageStatus.usableSpace) }}
          </span>
          <el-button
            link
            type="primary"
            size="small"
            :loading="storageSizeLoading"
            @click="countStorageSize"
          >
            {{ storageSize === null ? '统计占用' : '重新统计' }}
          </el-button>
          <span v-if="storagePathModified">（按已保存的路径统计）</span>
        </p>
      </template>
      <template v-if="storageStatus && !storageStatus.available" #sub>
        <ZInfoCard type="warning" size="sm" title="上传缓存目录不可用，本地及代理上传会失败">
          <div class="space-y-1">
            <div class="break-all">{{ storageStatus.reason }}</div>
            <div>
              运行账户：<code class="code">{{ storageStatus.runAsUser }}</code>
            </div>
            <div v-if="storageStatus.usingDefault">请填写该账户可写的缓存路径后保存。</div>
            <div v-else class="break-all">
              请改用该账户可写的路径，或清空路径以使用默认目录
              <code class="code">{{ storageStatus.defaultStoragePath }}</code
              >，然后保存。
            </div>
          </div>
        </ZInfoCard>
      </template>
    </AdminSettingRow>

    <AdminSettingRow
      title="缓存过期时间"
      description="未完成的上传超过此时间会被清理。"
      control-width="md"
      v-bind="changes.rowBinding('expiration')"
    >
      <TimeDurationInput v-model="config.tusUploadExpiration" value-unit="ms" />
    </AdminSettingRow>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import ServerStackIcon from '~icons/heroicons/server-stack'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import ZInfoCard from '~/components/ZInfoCard.vue'
import TimeDurationInput from '~/components/TimeDurationInput.vue'
import { getTusStorageSizeReq } from '~/api/admin/admin-setting'
import { fileSizeFormat } from '~/utils'
import {
  UPLOAD_SECTION_HUES,
  useUploadFieldChanges,
  type UploadSettingForm,
} from '../upload-fields'
import type { TusStorageStatusVO } from '~/types/admin-setting'

const props = defineProps<{
  storageStatus: TusStorageStatusVO | null
}>()

const config = defineModel<UploadSettingForm>('config', { required: true })
const changes = useUploadFieldChanges()

const storagePathModified = computed(() => changes.rowBinding('storagePath').modified)

const storageSize = ref<number | null>(null)
const storageSizeLoading = ref(false)

const storagePathPlaceholder = computed(() =>
  props.storageStatus?.defaultStoragePath
    ? `留空使用默认目录：${props.storageStatus.defaultStoragePath}`
    : '留空使用系统临时目录下的 tus 目录'
)

const formatBytes = (bytes: number) => fileSizeFormat(bytes, { zeroLabel: '0 B' })

watch(
  () => props.storageStatus?.storagePath,
  () => {
    storageSize.value = null
  }
)

const countStorageSize = async () => {
  storageSizeLoading.value = true
  try {
    const res = await getTusStorageSizeReq()
    storageSize.value = Number(res.data)
  } catch (err) {
    console.error('[UploadSetting] 统计缓存占用失败:', err)
  } finally {
    storageSizeLoading.value = false
  }
}
</script>
