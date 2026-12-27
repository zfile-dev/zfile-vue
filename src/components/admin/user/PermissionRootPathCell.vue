<template>
  <el-input
    v-model="rootPath"
    size="default"
    :placeholder="placeholder"
    class="[--el-input-bg-color:var(--el-bg-color)]"
  >
    <template #suffix>
      <RootPathVariableDialog v-if="allowVariables" v-model="rootPath" />
      <button
        type="button"
        class="zf-btn-action zf-permission-root-path-button"
        aria-label="选择授予根目录"
        @click="emit('pick')"
      >
        <i-heroicons-folder-open class="h-4 w-4" />
      </button>
    </template>
  </el-input>
  <p v-if="dateWarning" class="mt-1 text-xs text-warning">
    {{ dateWarning }}
  </p>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import RootPathVariableDialog from '~/components/admin/user/RootPathVariableDialog.vue'
import { rootPathDateWarning } from '~/utils/user-root-path-template'

const props = withDefaults(
  defineProps<{
    userId: number | null | undefined
    placeholder?: string
  }>(),
  {
    placeholder: '/',
  }
)

const emit = defineEmits<{
  pick: []
}>()

const rootPath = defineModel<string>({ default: '' })

const allowVariables = computed(() => props.userId === 0)
const dateWarning = computed(() => rootPathDateWarning(rootPath.value, props.userId))
</script>
