<template>
  <ShareHeroShell
    ref="shellRef"
    :title="needsPassword ? '访问受限' : '打开分享文件'"
    :description="needsPassword ? '此分享受密码保护，请输入访问密码' : ''"
  >
    <el-form class="mt-6" @submit.prevent="handleSubmit">
      <div
        ref="entryRowRef"
        class="zf-share-entry__row"
        :class="{ 'zf-share-entry__row--locked': needsPassword }"
      >
        <el-input
          v-if="code !== undefined"
          id="share-key-input"
          ref="shareKeyInputRef"
          v-model="code"
          class="zf-share-entry__code"
          aria-label="分享码或分享链接"
          placeholder="输入分享码或粘贴分享链接"
          size="large"
          autocomplete="off"
          :spellcheck="false"
          :disabled="busy"
          :aria-invalid="!!codeError"
          :aria-describedby="codeError ? 'share-code-error' : undefined"
          @input="handleInput"
        >
          <template #prefix><i-lucide-link-2 aria-hidden="true" /></template>
        </el-input>
        <SharePasswordField
          v-if="needsPassword"
          ref="passwordInputRef"
          v-model="passwordInput"
          class="min-w-0"
          :disabled="busy"
        />
        <el-button
          type="primary"
          size="large"
          native-type="submit"
          :loading="busy"
          class="zf-share-entry__submit group"
        >
          {{ submitLabel }}
          <i-lucide-arrow-right
            v-if="!busy"
            class="ml-2 h-4 w-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </el-button>
      </div>
      <p
        v-if="codeError"
        id="share-code-error"
        role="alert"
        class="mt-2 break-words text-sm text-danger"
      >
        {{ codeError }}
      </p>
    </el-form>
  </ShareHeroShell>
</template>

<script setup lang="ts">
import type { InputInstance } from 'element-plus'
import type { ShareAccessError } from '~/composables/share/shareAccessError'
import { prefersReducedMotion } from '~/utils/motion'
import ShareHeroShell from '~/components/share/ShareHeroShell.vue'
import SharePasswordField from './SharePasswordField.vue'

const props = defineProps<{
  needsPassword?: boolean
  busy: boolean
  submitLabel: string
  error?: ShareAccessError | null
}>()
const code = defineModel<string>('code')
const passwordInput = defineModel<string>('passwordInput', { default: '' })
const emit = defineEmits<{ submit: [] }>()

const shellRef = ref<InstanceType<typeof ShareHeroShell>>()
const entryRowRef = ref<HTMLDivElement>()
const shareKeyInputRef = ref<InputInstance>()
const passwordInputRef = ref<InstanceType<typeof SharePasswordField>>()
const emptyCode = ref(false)

const codeError = computed(() => {
  if (emptyCode.value) return '请输入分享码或分享链接'
  if (!props.error) return ''
  return props.error.title + '。' + props.error.description
})

onMounted(() => {
  if (!props.needsPassword) shareKeyInputRef.value?.focus()
})
watch(passwordInputRef, (input) => input?.focus(), { flush: 'post' })

const handleInput = () => {
  emptyCode.value = false
  shellRef.value?.pulse()
}

const handleSubmit = () => {
  if (props.busy) return
  if (code.value !== undefined && !code.value.trim()) {
    emptyCode.value = true
    shareKeyInputRef.value?.focus()
    if (!prefersReducedMotion()) {
      entryRowRef.value?.animate(
        [0, -4, 4, -2, 2, 0].map((x) => ({ transform: 'translateX(' + x + 'px)' })),
        { duration: 280 }
      )
    }
    return
  }
  shellRef.value?.pulse()
  emit('submit')
}
</script>

<style scoped>
.zf-share-entry__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 0.75rem;
}
.zf-share-entry__row--locked .zf-share-entry__code {
  grid-column: 1/-1;
}
.zf-share-entry__code {
  --el-input-text-color: var(--el-text-color-primary);
}
.zf-share-entry__code:focus-within {
  --el-input-icon-color: var(--zfile-primary);
}
@media (min-width: 446px) {
  .zf-share-entry__row:not(.zf-share-entry__row--locked) {
    @apply rounded-zf-lg border border-border bg-surface shadow-zf-card;
    padding: 6px;
    transition:
      border-color 0.2s,
      box-shadow 0.2s;
  }
  .zf-share-entry__row:not(.zf-share-entry__row--locked):focus-within {
    border-color: var(--zfile-primary);
    box-shadow: 0 0 0 3px var(--zf-input-focus-halo);
  }
  .zf-share-entry__row:not(.zf-share-entry__row--locked)
    .zf-share-entry__code
    :deep(.el-input__wrapper) {
    box-shadow: none;
    padding-inline: 11px 0;
  }
}
@media (max-width: 445px) {
  .zf-share-entry__row {
    grid-template-columns: minmax(0, 1fr);
  }
  .zf-share-entry__submit {
    height: 44px;
  }
  .zf-share-entry__row :deep(.el-input__inner) {
    font-size: 16px;
  }
}
</style>
