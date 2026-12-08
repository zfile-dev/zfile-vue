<template>
  <el-col :xs="24" :sm="12" :lg="span">
    <el-form-item :label="label" :prop="prop">
      <slot></slot>
    </el-form-item>
  </el-col>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string
    prop?: string
    span?: number
  }>(),
  {
    prop: undefined,
    span: 8,
  }
)
</script>
