<template>
  <div>
    <h4 v-if="!flat" class="mb-3 flex items-center gap-2 text-sm font-medium text-primary">
      <ClipboardDocumentCheckIcon class="h-4 w-4 text-zp" />
      挂载映射与关键路径
    </h4>
    <div
      v-if="flat"
      v-loading="loading"
      class="overflow-x-auto rounded-zf-lg border border-border-extra-light"
    >
      <table class="w-full text-xs">
        <thead>
          <tr class="bg-zf-tile/70 border-b border-border-light text-left text-xs text-placeholder">
            <th class="min-w-[180px] px-4 py-2.5 font-medium">容器路径 / 用途</th>
            <th class="min-w-[150px] px-4 py-2.5 font-medium">宿主源路径</th>
            <th class="min-w-[88px] px-4 py-2.5 font-medium">状态</th>
            <th class="min-w-[260px] px-4 py-2.5 font-medium">建议</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(row, index) in enhancedMountRows"
            :key="row.containerPath ?? `mount-${index}`"
            class="hover:bg-zf-tile/50 border-t border-border-extra-light align-top transition-colors"
          >
            <td class="px-4 py-3">
              <div class="font-mono text-regular">
                {{ row.containerPath ?? row.criticalTags[0]?.displayName ?? '-' }}
              </div>
              <div
                v-if="row.criticalTags.length || row.volumeType"
                class="mt-1.5 flex flex-wrap gap-1"
              >
                <span
                  v-for="tag in row.criticalTags"
                  :key="tag.key"
                  :class="[
                    'inline-flex rounded-zf-sm px-1.5 py-0.5 text-xs font-medium',
                    tagFlatToneClass(tag),
                  ]"
                >
                  {{ tag.displayName }}
                </span>
                <span
                  v-if="row.volumeType"
                  :class="[
                    'inline-flex rounded-zf-sm px-1.5 py-0.5 text-xs font-medium',
                    volumeTypeFlatToneClass(row),
                  ]"
                >
                  {{ volumeTypeText(row.volumeType) }}
                </span>
              </div>
            </td>
            <td class="px-4 py-3">
              <code v-if="row.hostPath" class="font-mono text-secondary">{{ row.hostPath }}</code>
              <span v-else class="text-placeholder">—</span>
              <div v-if="row.fsType" class="mt-0.5 font-mono text-xs text-placeholder">
                {{ row.fsType }}
              </div>
            </td>
            <td class="px-4 py-3">
              <span
                :title="mountStatusTag(row).title"
                :class="[
                  'inline-flex rounded-zf-sm px-1.5 py-0.5 text-xs font-medium',
                  statusFlatToneClass(row),
                ]"
              >
                {{ mountStatusTag(row).label }}
              </span>
            </td>
            <td class="px-4 py-3 text-xs">
              <div v-if="configDownloadTag(row)" class="space-y-1.5">
                <p class="font-medium text-regular">如需修改配置文件：</p>
                <div class="flex items-center gap-1.5">
                  <span class="text-placeholder">①</span>
                  <el-button
                    type="primary"
                    :icon="ArrowDownTrayIcon"
                    :loading="downloading"
                    :disabled="downloading"
                    @click="handleDownloadConfig"
                  >
                    下载当前配置文件
                  </el-button>
                </div>
                <div class="flex items-start gap-1.5">
                  <span class="text-placeholder">②</span>
                  <span class="text-secondary"
                    >放到宿主机固定路径，例如
                    <code class="rounded-zf-sm bg-zf-hover px-1 font-mono font-semibold text-zp">{{
                      HOST_CONFIG_EXAMPLE
                    }}</code></span
                  >
                </div>
                <div class="flex items-start gap-1.5">
                  <span class="text-placeholder">③</span>
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1.5">
                      <span class="text-secondary">重建容器时加挂载：</span>
                      <button
                        v-for="t in ['run', 'compose'] as const"
                        :key="t"
                        type="button"
                        :class="[
                          'rounded-zf-sm px-1.5 py-0.5 text-xs transition',
                          activeConfigCmdTab === t
                            ? 'bg-zp/10 text-zp'
                            : 'text-placeholder hover:text-regular',
                        ]"
                        @click="activeConfigCmdTab = t"
                      >
                        {{ t === 'run' ? 'docker run' : 'docker compose' }}
                      </button>
                    </div>
                    <div v-if="activeConfigCmdTab === 'run'" class="mt-1 flex items-center gap-2">
                      <code class="break-all rounded-zf-sm bg-zf-hover px-2 py-1 font-mono"
                        >-v <span class="font-semibold text-zp">{{ HOST_CONFIG_EXAMPLE }}</span
                        >:{{ configContainerPath(configDownloadTag(row)) }}</code
                      >
                      <ZCopyButton
                        :text="dockerVCommand(configDownloadTag(row))"
                        label="挂载命令"
                      />
                    </div>
                    <div v-else class="mt-1 flex items-start gap-2">
                      <pre
                        class="m-0 overflow-x-auto rounded-zf-sm bg-zf-hover px-2 py-1 font-mono"
                      >volumes:
  - <span class="font-semibold text-zp">{{ HOST_CONFIG_EXAMPLE }}</span>:{{ configContainerPath(configDownloadTag(row)) }}</pre>
                      <ZCopyButton
                        :text="composeVCommand(configDownloadTag(row))"
                        label="挂载命令"
                        class="mt-0.5"
                      />
                    </div>
                    <p class="mt-1 text-xs text-placeholder">
                      蓝色为宿主机路径，请按实际情况修改。
                    </p>
                  </div>
                </div>
              </div>
              <div v-else-if="thumbnailFixTag(row)" class="space-y-1.5">
                <p class="font-medium text-regular">重建容器后缩略图会丢失，如需保留：</p>
                <div class="flex items-center gap-1.5">
                  <span class="text-secondary">重建容器时加挂载：</span>
                  <button
                    v-for="t in ['run', 'compose'] as const"
                    :key="t"
                    type="button"
                    :class="[
                      'rounded-zf-sm px-1.5 py-0.5 text-xs transition',
                      activeThumbnailCmdTab === t
                        ? 'bg-zp/10 text-zp'
                        : 'text-placeholder hover:text-regular',
                    ]"
                    @click="activeThumbnailCmdTab = t"
                  >
                    {{ t === 'run' ? 'docker run' : 'docker compose' }}
                  </button>
                </div>
                <div class="flex items-start gap-2">
                  <pre
                    class="m-0 overflow-x-auto rounded-zf-sm bg-zf-hover px-2 py-1 font-mono"
                  ><template v-if="activeThumbnailCmdTab === 'run'">-v <span class="font-semibold text-zp">{{ HOST_THUMBNAIL_EXAMPLE }}</span>:{{ thumbnailContainerPath(row) }}</template><template v-else>volumes:
  - <span class="font-semibold text-zp">{{ HOST_THUMBNAIL_EXAMPLE }}</span>:{{ thumbnailContainerPath(row) }}</template></pre>
                  <ZCopyButton
                    :text="thumbnailCommand(row, activeThumbnailCmdTab)"
                    label="挂载命令"
                    class="mt-0.5"
                  />
                </div>
                <p class="text-xs text-placeholder">蓝色为宿主机路径，请按实际情况修改。</p>
              </div>
              <div
                v-else-if="row.suggestion"
                class="rounded-zf-sm bg-warning-soft px-2 py-1 leading-5 text-warning"
              >
                {{ row.suggestion }}
              </div>
              <div
                v-else-if="dockerSocketWriteSuggestion(row)"
                class="rounded-zf-sm bg-warning-soft px-2 py-1 leading-5 text-warning"
              >
                {{ dockerSocketWriteSuggestion(row) }}
              </div>
              <span v-else class="text-placeholder">无</span>
            </td>
          </tr>
          <tr v-if="!enhancedMountRows.length">
            <td colspan="4" class="py-6 text-center text-placeholder">未检测到关键路径与挂载</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="w-full overflow-x-auto">
      <el-table
        v-loading="loading"
        :data="enhancedMountRows"
        :border="false"
        empty-text="未检测到关键路径与挂载"
      >
        <el-table-column label="容器路径 / 用途" min-width="200">
          <template #default="{ row }">
            <div class="flex items-center gap-2">
              <component
                :is="iconForRow(row)"
                class="h-5 w-5 shrink-0"
                :class="iconColorForRow(row)"
              />
              <code
                class="block truncate font-mono text-xs"
                :class="pathTextClass(row)"
                :title="row.containerPath ?? row.criticalTags[0]?.displayName ?? ''"
                >{{ row.containerPath ?? row.criticalTags[0]?.displayName ?? '-' }}</code
              >
            </div>
            <div
              v-if="row.criticalTags.length > 0 || row.volumeType"
              class="mt-1 flex flex-wrap items-center gap-1"
            >
              <el-tag
                v-for="tag in row.criticalTags"
                :key="tag.key"
                :type="tagTypeForRow(tag)"
                size="small"
                effect="plain"
              >
                {{ tag.displayName }}
              </el-tag>
              <el-tag
                v-if="row.volumeType"
                :type="volumeTypeTagForRow(row)"
                size="small"
                effect="plain"
              >
                {{ volumeTypeText(row.volumeType) }}
              </el-tag>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="宿主源路径" min-width="200">
          <template #default="{ row }">
            <code
              v-if="row.hostPath"
              class="block truncate font-mono text-xs text-regular"
              :title="row.hostPath"
              >{{ row.hostPath }}</code
            >
            <span v-else class="text-xs text-placeholder">—</span>
            <div v-if="row.fsType" class="mt-0.5 font-mono text-xs text-placeholder">
              {{ row.fsType }}
            </div>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="150">
          <template #default="{ row }">
            <el-tag
              :type="mountStatusTag(row).type"
              size="small"
              effect="plain"
              :title="mountStatusTag(row).title"
            >
              {{ mountStatusTag(row).label }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="建议" min-width="300">
          <template #default="{ row }">
            <div v-if="configDownloadTag(row)" class="space-y-1.5">
              <p class="text-xs font-medium text-regular">如需修改配置文件：</p>
              <div class="flex items-center gap-2 text-xs text-regular">
                <span class="shrink-0 text-placeholder">①</span>
                <el-button
                  size="small"
                  type="primary"
                  :loading="downloading"
                  @click="handleDownloadConfig"
                >
                  <ArrowDownTrayIcon class="mr-1 h-4 w-4" />
                  下载当前配置文件
                </el-button>
              </div>
              <div class="flex items-start gap-2 text-xs text-regular">
                <span class="shrink-0 text-placeholder">②</span>
                <span
                  >放到宿主机固定路径，例如
                  <code class="rounded-zf-sm bg-zf-hover px-1 font-mono font-semibold text-zp">{{
                    HOST_CONFIG_EXAMPLE
                  }}</code></span
                >
              </div>
              <div class="flex items-start gap-2 text-xs text-regular">
                <span class="shrink-0 text-placeholder">③</span>
                <div class="min-w-0 flex-1">
                  <span>重建容器时加挂载：</span>
                  <el-tabs v-model="activeConfigCmdTab" class="config-cmd-tabs">
                    <el-tab-pane label="docker run" name="run">
                      <div class="flex flex-wrap items-center gap-2">
                        <code class="break-all rounded-zf-sm bg-zf-hover px-2 py-1 font-mono"
                          >-v <span class="font-semibold text-zp">{{ HOST_CONFIG_EXAMPLE }}</span
                          >:{{ configContainerPath(configDownloadTag(row)) }}</code
                        >
                        <ZCopyButton
                          :text="dockerVCommand(configDownloadTag(row))"
                          label="挂载命令"
                        />
                      </div>
                    </el-tab-pane>
                    <el-tab-pane label="docker compose" name="compose">
                      <div class="flex flex-wrap items-start gap-2">
                        <pre
                          class="m-0 overflow-x-auto whitespace-pre rounded-zf-sm bg-zf-hover px-2 py-1 font-mono text-xs text-regular"
                        >volumes:
  - <span class="font-semibold text-zp">{{ HOST_CONFIG_EXAMPLE }}</span>:{{ configContainerPath(configDownloadTag(row)) }}</pre>
                        <ZCopyButton
                          :text="composeVCommand(configDownloadTag(row))"
                          label="挂载命令"
                          class="mt-0.5"
                        />
                      </div>
                    </el-tab-pane>
                  </el-tabs>
                </div>
              </div>
              <p class="pl-6 text-xs text-placeholder">蓝色为宿主机路径，请按实际情况修改。</p>
            </div>
            <div v-else-if="thumbnailFixTag(row)" class="space-y-1.5 text-xs text-regular">
              <p class="font-medium">重建容器后缩略图会丢失，如需保留，重建容器时加挂载：</p>
              <el-tabs v-model="activeThumbnailCmdTab" class="config-cmd-tabs">
                <el-tab-pane label="docker run" name="run">
                  <div class="flex flex-wrap items-center gap-2">
                    <code class="break-all rounded-zf-sm bg-zf-hover px-2 py-1 font-mono"
                      >-v <span class="font-semibold text-zp">{{ HOST_THUMBNAIL_EXAMPLE }}</span
                      >:{{ thumbnailContainerPath(row) }}</code
                    >
                    <ZCopyButton :text="thumbnailCommand(row, 'run')" label="挂载命令" />
                  </div>
                </el-tab-pane>
                <el-tab-pane label="docker compose" name="compose">
                  <div class="flex flex-wrap items-start gap-2">
                    <pre
                      class="m-0 overflow-x-auto whitespace-pre rounded-zf-sm bg-zf-hover px-2 py-1 font-mono text-xs text-regular"
                    >volumes:
  - <span class="font-semibold text-zp">{{ HOST_THUMBNAIL_EXAMPLE }}</span>:{{ thumbnailContainerPath(row) }}</pre>
                    <ZCopyButton
                      :text="thumbnailCommand(row, 'compose')"
                      label="挂载命令"
                      class="mt-0.5"
                    />
                  </div>
                </el-tab-pane>
              </el-tabs>
              <p class="text-xs text-placeholder">蓝色为宿主机路径，请按实际情况修改。</p>
            </div>
            <code
              v-else-if="row.suggestion"
              class="block break-all rounded-zf-sm bg-zf-hover px-2 py-1 text-xs text-regular"
            >
              {{ row.suggestion }}
            </code>
            <div
              v-else-if="dockerSocketWriteSuggestion(row)"
              class="rounded-zf-sm bg-warning-soft px-2 py-1 text-xs leading-5 text-warning"
            >
              {{ dockerSocketWriteSuggestion(row) }}
            </div>
            <span v-else class="text-xs text-placeholder">无</span>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <p v-if="!dockerMeta?.available" class="mt-2 text-xs text-placeholder">
      单盘部署时为宿主机完整路径；多盘、独立分区或 NAS
      部署时为相对存储设备根目录的子路径，仅供定位参考。
    </p>
  </div>
</template>

<script setup lang="ts">
import { ElTableColumn as TableColumn } from 'element-plus'
import { downloadResponseBlob } from '~/utils/download'
import { computed, ref } from 'vue'

import type { RuntimeEnv, UnifiedMountRow, CriticalTag } from '~/api/admin/admin-system'
import { downloadConfigFileReq } from '~/api/admin/admin-system'
import type { DockerMetadata } from '~/api/admin/admin-monitor'
import { stripTrailingSlash } from '~/utils'
import ZCopyButton from '~/components/ZCopyButton.vue'
import { findDockerMountSource } from '~/utils/container-path'

import ExclamationTriangleIcon from '~icons/heroicons/exclamation-triangle'
import ClipboardDocumentCheckIcon from '~icons/heroicons/clipboard-document-check'
import CheckCircleIcon from '~icons/heroicons/check-circle'
import XCircleIcon from '~icons/heroicons/x-circle'
import InformationCircleIcon from '~icons/heroicons/information-circle'
import MinusCircleIcon from '~icons/heroicons/minus-circle'
import FolderIcon from '~icons/heroicons/folder'
import ServerStackIcon from '~icons/heroicons/server-stack'
import ArrowDownTrayIcon from '~icons/heroicons/arrow-down-tray'

const props = withDefaults(
  defineProps<{
    env: RuntimeEnv | null
    dockerMeta: DockerMetadata | null
    loading: boolean
    flat?: boolean
  }>(),
  { flat: false }
)

type Row = UnifiedMountRow & { isEnhanced?: boolean }

const DOCKER_SOCKET_PATH = '/var/run/docker.sock'

const isDockerSocketRow = (row: Row) => stripTrailingSlash(row.containerPath) === DOCKER_SOCKET_PATH

/** Docker Engine API 的 ReadWrite 为 false 时表示只读挂载；缺失时从 mode 兜底识别 ro. */
const resolveDockerMountReadOnly = (mount: { readWrite: boolean | null; mode: string | null }) => {
  if (mount.readWrite !== null) {
    return !mount.readWrite
  }
  if (!mount.mode) {
    return null
  }
  return mount.mode.split(',').includes('ro')
}

const dockerSocketWriteSuggestion = (row: Row) => {
  if (!isDockerSocketRow(row) || row.readOnly !== false) {
    return null
  }
  return 'docker.sock 当前为读写挂载，为了安全，建议改为 :ro'
}

const enhancedMountRows = computed<Row[]>(() => {
  const rows: Row[] = (props.env?.unifiedMountRows ?? []).map((r) => ({ ...r }))

  if (props.dockerMeta?.available) {
    const mounts = props.dockerMeta.mounts ?? []
    for (const row of rows) {
      if (!row.containerPath) continue
      const source = findDockerMountSource(row.containerPath, mounts)
      if (source) {
        row.hostPath = source
        row.isEnhanced = true
      }
    }

    const hasSocketRow = rows.some(isDockerSocketRow)
    if (!hasSocketRow) {
      const socketMount = (props.dockerMeta.mounts ?? []).find(
        (m) => stripTrailingSlash(m.destination) === DOCKER_SOCKET_PATH
      )
      if (socketMount) {
        rows.push({
          containerPath: DOCKER_SOCKET_PATH,
          hostPath: socketMount.source,
          volumeType: null,
          fsType: null,
          readOnly: resolveDockerMountReadOnly(socketMount),
          suggestion: null,
          virtual: true,
          criticalTags: [],
        })
      }
    }
  }

  return rows
})

const toast = useToast()

const downloading = ref(false)

const CONFIG_FILE_NAME = 'application.properties'

const HOST_CONFIG_EXAMPLE = '/opt/zfile/application.properties'

const activeConfigCmdTab = ref<'run' | 'compose'>('run')

const configDownloadTag = (row: Row): CriticalTag | null => {
  const tag = row.criticalTags.find((t) => t.key === 'config')
  if (!tag) return null
  return tag.status === 'UNMOUNTED' || tag.status === 'ANON_VOLUME' ? tag : null
}

const configContainerPath = (tag: CriticalTag | null) =>
  tag?.containerPath ?? '/root/application.properties'

const dockerVCommand = (tag: CriticalTag | null) => {
  return `-v ${HOST_CONFIG_EXAMPLE}:${configContainerPath(tag)}`
}

const composeVCommand = (tag: CriticalTag | null) => {
  return `volumes:\n  - ${HOST_CONFIG_EXAMPLE}:${configContainerPath(tag)}`
}

const HOST_THUMBNAIL_EXAMPLE = '/opt/zfile/thumbnail'

const activeThumbnailCmdTab = ref<'run' | 'compose'>('run')

const thumbnailFixTag = (row: Row): CriticalTag | null => {
  const tag = row.criticalTags.find((t) => t.key === 'thumbnail')
  if (!tag) return null
  return tag.status === 'UNMOUNTED' || tag.status === 'ANON_VOLUME' ? tag : null
}

const thumbnailContainerPath = (row: Row) =>
  thumbnailFixTag(row)?.containerPath ?? row.containerPath ?? ''

const thumbnailCommand = (row: Row, mode: 'run' | 'compose') => {
  const mapping = `${HOST_THUMBNAIL_EXAMPLE}:${thumbnailContainerPath(row)}`
  return mode === 'run' ? `-v ${mapping}` : `volumes:\n  - ${mapping}`
}

const handleDownloadConfig = async () => {
  if (downloading.value) return
  downloading.value = true
  try {
    const res = await downloadConfigFileReq()
    downloadResponseBlob(res, CONFIG_FILE_NAME)
    toast.success('配置文件已开始下载')
  } catch (error) {
    const message = error instanceof Error ? error.message : '未知错误'
    toast.error('配置文件下载失败：' + message)
  } finally {
    downloading.value = false
  }
}

const pathTextClass = (row: Row) => {
  if (isDockerSocketRow(row)) return 'text-regular'
  return row.virtual ? 'text-placeholder' : 'text-regular'
}

const iconForRow = (row: Row) => {
  if (isDockerSocketRow(row)) return ServerStackIcon
  const tag = row.criticalTags[0]
  if (!tag) return FolderIcon
  switch (tag.status) {
    case 'MOUNTED':
      return CheckCircleIcon
    case 'READ_ONLY':
      return ExclamationTriangleIcon
    case 'ANON_VOLUME':
      return ExclamationTriangleIcon
    case 'UNMOUNTED':
      if (tag.key === 'config') return InformationCircleIcon
      return tag.severity === 'HIGH' ? XCircleIcon : ExclamationTriangleIcon
    case 'EXTERNAL_DB':
      return InformationCircleIcon
    case 'NOT_APPLICABLE':
    default:
      return MinusCircleIcon
  }
}

const iconColorForRow = (row: Row) => {
  if (isDockerSocketRow(row)) return 'text-zp'
  const tag = row.criticalTags[0]
  if (!tag) return 'text-placeholder'
  switch (tag.status) {
    case 'MOUNTED':
      return 'text-success'
    case 'READ_ONLY':
      return 'text-warning'
    case 'ANON_VOLUME':
      return 'text-danger'
    case 'UNMOUNTED':
      if (tag.key === 'config') return 'text-zp'
      return tag.severity === 'HIGH' ? 'text-danger' : 'text-warning'
    case 'EXTERNAL_DB':
      return 'text-zp'
    case 'NOT_APPLICABLE':
    default:
      return 'text-placeholder'
  }
}

type BadgeType = 'success' | 'warning' | 'danger' | 'info' | 'primary'

const tagTypeForRow = (tag: CriticalTag): BadgeType => {
  switch (tag.status) {
    case 'MOUNTED':
      return 'success'
    case 'READ_ONLY':
      return 'warning'
    case 'ANON_VOLUME':
      return 'danger'
    case 'UNMOUNTED':
      if (tag.key === 'config') return 'primary'
      return tag.severity === 'HIGH' ? 'danger' : 'warning'
    case 'EXTERNAL_DB':
      return 'primary'
    case 'NOT_APPLICABLE':
    default:
      return 'info'
  }
}

const volumeTypeText = (volumeType: string | null | undefined) => {
  switch (volumeType) {
    case 'BIND':
      return '持久映射'
    case 'ANON_VOLUME':
      return '匿名卷'
    case 'NAMED_VOLUME':
      return '命名卷'
    default:
      return '未知'
  }
}

const volumeTypeTag = (volumeType: string | null | undefined): BadgeType => {
  switch (volumeType) {
    case 'BIND':
      return 'success'
    case 'ANON_VOLUME':
      return 'danger'
    case 'NAMED_VOLUME':
      return 'primary'
    default:
      return 'info'
  }
}

const volumeTypeTagForRow = (row: Row): BadgeType => {
  if (
    row.volumeType === 'ANON_VOLUME' &&
    row.criticalTags.some((t) => t.status === 'EXTERNAL_DB')
  ) {
    return 'info'
  }
  return volumeTypeTag(row.volumeType)
}

type MountStatusBadge = {
  label: string
  type: BadgeType
  title: string
}

const mountStatusTag = (row: Row): MountStatusBadge => {
  if (isDockerSocketRow(row)) {
    if (row.readOnly === true) {
      return {
        label: '只读',
        type: 'primary',
        title: 'docker.sock 已只读挂载，可用于反查容器元数据',
      }
    }
    if (row.readOnly === false) {
      return {
        label: '读写',
        type: 'warning',
        title: 'docker.sock 已挂载，但当前不是只读；建议使用 :ro 降低风险',
      }
    }
    return {
      label: 'Docker Socket',
      type: 'primary',
      title: 'docker.sock 已挂载，可用于反查容器元数据',
    }
  }
  if (row.virtual) {
    const tag = row.criticalTags[0]
    const status = tag?.status
    switch (status) {
      case 'UNMOUNTED':
        if (tag?.key === 'config') {
          return {
            label: '可选映射',
            type: 'primary',
            title: '配置文件在镜像内，未映射不丢数据；仅需持久化自定义配置时才 -v 映射',
          }
        }
        if (tag?.key === 'thumbnail') {
          return {
            label: '建议映射',
            type: 'warning',
            title: '未映射时容器重建后缩略图会丢失，浏览文件时会逐步重新生成，不丢失文件数据',
          }
        }
        return {
          label: '未映射',
          type: 'danger',
          title: '容器内路径未通过 -v 持久化到宿主，重启即丢',
        }
      case 'ANON_VOLUME':
        return {
          label: '匿名卷·重建即丢',
          type: 'danger',
          title: '当前命中 Docker 匿名卷，容器重建即丢，需显式 -v 映射',
        }
      case 'EXTERNAL_DB':
        return {
          label: '外部数据库',
          type: 'primary',
          title: '使用外部数据库，无需关心容器内文件映射',
        }
      case 'NOT_APPLICABLE':
        return { label: '不适用', type: 'info', title: '当前环境无需关注该路径' }
      default:
        return { label: '不适用', type: 'info', title: '该行无对应真实挂载' }
    }
  }
  // 外部数据库的匿名卷未存放数据，须先于卷类型判断。
  if (row.criticalTags.some((t) => t.status === 'EXTERNAL_DB')) {
    return {
      label: '外部数据库',
      type: 'primary',
      title: '使用外部数据库，该目录为镜像 VOLUME 自动建的匿名卷，未存放数据，无需映射',
    }
  }
  if (row.volumeType === 'ANON_VOLUME') {
    return {
      label: '匿名卷·重建即丢',
      type: 'danger',
      title: '该路径落到 Docker 匿名卷，容器重建即丢',
    }
  }
  if (row.volumeType === 'NAMED_VOLUME') {
    return row.readOnly
      ? { label: '命名卷·只读', type: 'warning', title: '命名卷已挂载，但当前为只读' }
      : { label: '命名卷', type: 'primary', title: '命名卷已挂载，可写' }
  }
  if (row.readOnly === true) {
    return { label: '只读', type: 'warning', title: '已映射到宿主，但当前为只读' }
  }
  return { label: '读写', type: 'success', title: '已映射到宿主且可读写' }
}

const flatToneClass: Record<BadgeType, string> = {
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  primary: 'bg-zp/10 text-zp',
  info: 'bg-info-soft text-info',
}

const tagFlatToneClass = (tag: CriticalTag) => flatToneClass[tagTypeForRow(tag)]

const volumeTypeFlatToneClass = (row: Row) => flatToneClass[volumeTypeTagForRow(row)]

const statusFlatToneClass = (row: Row) => flatToneClass[mountStatusTag(row).type]

const ElTableColumn = TableColumn<Row>
</script>

<style scoped>
.config-cmd-tabs :deep(.el-tabs__header) {
  @apply mb-2;
}
</style>
