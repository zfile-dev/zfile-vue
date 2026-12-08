<template>
  <el-backtop :bottom="90" target=".el-main">
    <el-tooltip placement="top" content="回到顶部">
      <span class="back-top-trigger" aria-label="回到顶部">
        <i-heroicons-arrow-up class="w-5" aria-hidden="true" focusable="false" />
      </span>
    </el-tooltip>
  </el-backtop>
</template>

<script setup lang="ts"></script>

<style scoped>
.el-backtop {
  z-index: 20;
}

.back-top-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  outline: none;
}

.back-top-trigger:focus {
  outline: none;
}

.back-top-trigger:focus-visible {
  outline: 2px solid rgb(var(--zfile-primary-rgb) / 55%);
  outline-offset: 2px;
}
</style>
