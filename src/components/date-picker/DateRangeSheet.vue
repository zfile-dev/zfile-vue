<template>
  <ZDrawer
    v-model="visible"
    title="选择时间范围"
    variant="sheet"
    destroy-on-close
    close-on-click-modal
    append-to-body
    class="zf-date-range__drawer"
  >
    <el-date-picker-panel
      v-model="draft"
      type="daterange"
      :value-format="valueFormat"
      :default-time="defaultTime"
      :shortcuts="shortcuts"
      :show-footer="false"
      class="zf-date-range__panel"
    />
    <template #footer>
      <div class="flex gap-3">
        <el-button class="flex-1" @click="draft = undefined">清除</el-button>
        <el-button type="primary" class="!ml-0 flex-1" @click="confirm">确定</el-button>
      </div>
    </template>
  </ZDrawer>
</template>

<script setup lang="ts">
import ZDrawer from '~/components/common/dialog/ZDrawer.vue'

const visible = defineModel<boolean>({ required: true })
const props = defineProps<{
  range?: string[]
  valueFormat: string
  defaultTime: [Date, Date]
  shortcuts: unknown[]
}>()
const emit = defineEmits<{ confirm: [range: string[]] }>()
const draft = ref<string[]>()

watch(visible, (opened) => {
  if (opened) draft.value = props.range?.[0] && props.range[1] ? [...props.range] : undefined
})

const confirm = () => {
  emit('confirm', draft.value ? [...draft.value] : [])
  visible.value = false
}
</script>

<style lang="scss">
.zf-date-range__panel {
  width: 100%;
  min-width: 0;

  &.el-picker-panel,
  &.el-date-range-picker {
    width: 100%;
    min-width: 0;
    border: 0;
    box-shadow: none;
  }

  .el-date-table td.today:not(.start-date):not(.end-date) .el-date-table-cell__text {
    color: rgb(var(--zf-text-zp-rgb));
  }

  .el-picker-panel__body-wrapper,
  .el-picker-panel__body {
    width: 100%;
    min-width: 0;
    margin-left: 0;
  }

  .el-picker-panel__sidebar {
    position: static;
    width: 100%;
    height: auto;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    border: 0;
    padding: 4px 0 12px;
  }

  .el-picker-panel__shortcut {
    width: auto;
    padding: 6px 12px;
    line-height: 1.6;
    border-radius: 9999px;
    background: var(--el-fill-color-light);

    &:focus-visible {
      @apply outline outline-2 -outline-offset-2 outline-zp;
    }
  }

  .el-date-range-picker__content {
    display: block;
    width: 100%;
    padding: 8px 0;
  }

  @media (min-width: 700px) {
    .el-picker-panel__body {
      display: flex;
    }
    .el-date-range-picker__content {
      width: 50%;
      padding-inline: 8px;
    }
  }

  .el-date-range-picker__content.is-left {
    border-right: none;
  }
}
</style>
