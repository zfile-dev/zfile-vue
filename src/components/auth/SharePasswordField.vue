<template>
  <div>
    <label :for="inputId" class="zf-field-label">访问密码</label>
    <el-input
      :id="inputId"
      ref="inputRef"
      v-model="password"
      type="password"
      placeholder="请输入访问密码"
      show-password
      size="large"
      :disabled="disabled"
      @keyup.enter="emit('submit')"
    />
  </div>
</template>

<script setup lang="ts">
import type { InputInstance } from 'element-plus'
withDefaults(defineProps<{ disabled?: boolean }>(), { disabled: false })

const password = defineModel<string>({ required: true })
const emit = defineEmits<{ (e: 'submit'): void }>()

const inputId = useId()
const inputRef = ref<InputInstance>()

defineExpose({ focus: () => inputRef.value?.focus() })
</script>
