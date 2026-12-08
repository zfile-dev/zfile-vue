<template>
  <ZInfoCard v-if="store.error && !env" type="warning" size="sm" class="mt-2">
    <span class="flex flex-wrap items-center justify-between gap-x-3">
      运行环境检测失败，暂时无法校验容器挂载路径。
      <el-button link type="primary" size="small" :loading="store.loading" @click="store.fetch()">
        重试
      </el-button>
    </span>
  </ZInfoCard>

  <div
    v-else-if="env?.inContainer"
    class="container-path-hint mt-2 w-full rounded-zf-md border border-border-light bg-surface text-xs leading-5"
  >
    <div v-if="status !== 'empty'" class="px-3 pt-3">
      <div class="flex items-center gap-2.5">
        <span class="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-border-dark bg-surface" />
        <span class="w-10 shrink-0 text-placeholder">容器内</span>
        <code class="min-w-0 break-all font-mono text-regular">{{ trimmedValue }}</code>
      </div>
      <div class="ml-[4px] h-4 w-0 border-l-2" :class="tone.connector" aria-hidden="true" />
      <div class="flex items-center gap-2.5">
        <span class="h-2.5 w-2.5 shrink-0 rounded-full border-2" :class="tone.hostNode" />
        <span class="w-10 shrink-0 text-placeholder">宿主机</span>
        <template v-if="hostPathOfValue">
          <code class="min-w-0 break-all font-mono font-medium text-primary">{{
            hostPathOfValue
          }}</code>
          <el-tooltip
            v-if="!matchedView?.exact"
            :content="APPROX_HOST_PATH_TIP"
            placement="top"
            :show-after="200"
          >
            <i-heroicons-information-circle
              class="h-3.5 w-3.5 shrink-0 cursor-help text-placeholder"
              aria-label="宿主机路径说明"
            />
          </el-tooltip>
          <ZCopyButton :text="hostPathOfValue" label="宿主机路径" class="ml-auto" />
        </template>
        <span v-else-if="status === 'unmatched'" class="text-danger">未映射</span>
        <span v-else class="text-placeholder">未能识别</span>
      </div>
    </div>

    <p class="px-3 pb-3" :class="[tone.text, status === 'empty' ? 'pt-2.5' : 'pt-2']">
      {{ statusText }}
      <template v-if="status === 'unmatched' || !mountViews.length">
        <code class="code whitespace-nowrap">-v 宿主机目录:{{ suggestedContainerPath }}</code
        >。
        <a
          class="link ml-1 whitespace-nowrap"
          target="_blank"
          rel="noopener noreferrer"
          href="https://docs.docker.com/engine/storage/bind-mounts#options-for---volume"
          >映射说明</a
        >
      </template>
    </p>

    <div v-if="showMountList" class="border-t border-border-light px-1.5 pb-1.5 pt-2">
      <div class="flex items-center gap-1 px-1.5 pb-1 text-placeholder">
        <span>已映射到宿主机的目录，点击填入</span>
        <el-tooltip
          v-if="mountViews.some((view) => view.hostPath && !view.exact)"
          :content="APPROX_HOST_PATH_TIP"
          placement="top"
          :show-after="200"
        >
          <i-heroicons-information-circle
            class="h-3.5 w-3.5 cursor-help"
            aria-label="宿主机路径说明"
          />
        </el-tooltip>
      </div>
      <button
        v-for="view in mountViews"
        :key="view.mount.path"
        type="button"
        class="flex w-full min-w-0 items-center gap-2 rounded-zf-sm px-1.5 py-1 text-left transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
        :class="view.mount.path === matchedMount?.path ? 'bg-zp/10' : ''"
        :aria-pressed="view.mount.path === matchedMount?.path"
        @click="onPick(view.mount.path)"
      >
        <code class="shrink-0 font-mono text-regular">{{ view.mount.path }}</code>
        <i-heroicons-arrow-long-right class="h-3.5 w-3.5 shrink-0 text-placeholder" />
        <code
          class="min-w-0 flex-1 truncate font-mono text-secondary"
          :title="view.hostPath ?? ''"
          >{{ view.hostPath || '宿主机路径未知' }}</code
        >
        <span
          v-for="tag in mountTags(view.mount)"
          :key="tag"
          class="zf-tone--warning shrink-0 rounded-zf-sm border px-1.5 leading-4"
          >{{ tag }}</span
        >
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import ZInfoCard from '~/components/ZInfoCard.vue'
import { computed, onMounted } from 'vue'
import type { MountItem } from '~/api/admin/admin-system'
import useRuntimeEnvStore from '~/stores/runtime-env'
import useDockerMetaStore from '~/stores/docker-meta'
import ZCopyButton from '~/components/ZCopyButton.vue'
import {
  filterSelectableMounts,
  findDockerMountSource,
  findMatchingMount,
  toHostPath,
} from '~/utils/container-path'

const props = defineProps<{
  modelValue?: string | null
}>()

const emit = defineEmits<{
  (e: 'pick', value: string): void
}>()

const APPROX_HOST_PATH_TIP =
  '根据容器挂载信息推断。宿主机目录位于独立分区或 NAS 时，这里只显示分区内的路径；挂载 Docker 套接字后可显示完整路径。'

const store = useRuntimeEnvStore()
const dockerMetaStore = useDockerMetaStore()
const env = computed(() => store.env)

onMounted(async () => {
  await store.ensureLoaded()
  if (store.env?.inContainer) {
    await dockerMetaStore.ensureLoaded()
  }
})

type MountView = {
  mount: MountItem
  hostPath: string | null
  exact: boolean
}

const dockerMounts = computed(() =>
  dockerMetaStore.meta?.available ? (dockerMetaStore.meta.mounts ?? []) : []
)

const describeMount = (mount: MountItem): MountView => {
  const dockerSource = findDockerMountSource(mount.path, dockerMounts.value)
  return {
    mount,
    hostPath: dockerSource ?? (mount.hostPath?.trim() || null),
    exact: !!dockerSource,
  }
}

const mountViews = computed(() =>
  filterSelectableMounts(env.value?.bindMounts, env.value?.criticalPaths).map(describeMount)
)

const trimmedValue = computed(() => (props.modelValue ?? '').trim())

const matchedMount = computed(() => {
  if (!trimmedValue.value) {
    return undefined
  }
  return findMatchingMount(trimmedValue.value, env.value?.bindMounts ?? [])
})

const matchedView = computed(() => (matchedMount.value ? describeMount(matchedMount.value) : null))

type Status = 'empty' | 'persisted' | 'named-volume' | 'anon-volume' | 'read-only' | 'unmatched'

const status = computed<Status>(() => {
  const value = trimmedValue.value
  if (!value || /^[a-zA-Z]:/.test(value)) {
    return 'empty'
  }
  const mount = matchedMount.value
  if (!mount) {
    return 'unmatched'
  }
  if (mount.readOnly) {
    return 'read-only'
  }
  if (mount.volumeType === 'ANON_VOLUME') {
    return 'anon-volume'
  }
  return mount.volumeType === 'NAMED_VOLUME' ? 'named-volume' : 'persisted'
})

const hostPathOfValue = computed(() => {
  const view = matchedView.value
  if (!view?.hostPath) {
    return null
  }
  return toHostPath(trimmedValue.value, view.mount.path, view.hostPath)
})

const TONES = {
  success: {
    text: 'text-success',
    connector: 'border-success',
    hostNode: 'border-success bg-success',
  },
  warning: {
    text: 'text-warning',
    connector: 'border-warning',
    hostNode: 'border-warning bg-warning',
  },
  danger: {
    text: 'text-danger',
    connector: 'border-dashed border-danger',
    hostNode: 'border-danger bg-surface',
  },
  neutral: {
    text: 'text-secondary',
    connector: 'border-border',
    hostNode: 'border-border bg-surface',
  },
} as const

const tone = computed(() => {
  switch (status.value) {
    case 'persisted':
    case 'named-volume':
      return TONES.success
    case 'read-only':
    case 'anon-volume':
      return TONES.warning
    case 'unmatched':
      return TONES.danger
    default:
      return TONES.neutral
  }
})

const runtimeLabel = computed(() => {
  const labelMap: Record<string, string> = {
    docker: 'Docker',
    podman: 'Podman',
    kubernetes: 'Kubernetes',
    containerd: 'containerd',
    lxc: 'LXC',
  }
  return labelMap[env.value?.runtime ?? ''] ?? '容器'
})

const statusText = computed(() => {
  switch (status.value) {
    case 'persisted':
      return '已映射到宿主机，重建容器后数据仍保留。'
    case 'named-volume':
      return '位于 Docker 命名卷，重建容器时挂回同一个卷即可保留数据。'
    case 'anon-volume':
      return '位于 Docker 匿名卷，重建容器后不会自动挂回，数据可能丢失。'
    case 'read-only':
      return '所在挂载为只读，上传、删除等写入操作会失败。'
    case 'unmatched':
      return mountViews.value.length
        ? '未映射到宿主机，重建容器后数据会丢失。请改用下方已映射的目录，或重建容器时添加'
        : '未映射到宿主机，重建容器后数据会丢失。请重建容器时添加'
    default:
      return mountViews.value.length
        ? `当前运行在 ${runtimeLabel.value} 容器中，请填写已映射到宿主机的目录，重建容器后数据仍保留。`
        : `当前运行在 ${runtimeLabel.value} 容器中，还没有映射宿主机目录，存储在容器内的数据会在重建容器后丢失。请重建容器时添加`
  }
})

const suggestedContainerPath = computed(() =>
  status.value === 'unmatched' ? trimmedValue.value : '/data'
)

const showMountList = computed(() => {
  if (!mountViews.value.length) {
    return false
  }
  if (status.value === 'empty' || status.value === 'unmatched') {
    return true
  }
  return mountViews.value.some((view) => view.mount.path !== matchedMount.value?.path)
})

const mountTags = (mount: MountItem) => {
  const tags: string[] = []
  if (mount.readOnly) tags.push('只读')
  if (mount.volumeType === 'ANON_VOLUME') tags.push('匿名卷')
  return tags
}

const onPick = (path: string) => {
  emit('pick', path)
}
</script>
