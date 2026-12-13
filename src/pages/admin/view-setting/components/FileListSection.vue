<template>
  <fieldset
    v-if="area === 'sort'"
    class="zf-browse-sort grid min-w-0 gap-2"
    aria-label="默认排序"
    data-preview-control="sort"
    data-admin-search-field="默认排序"
    data-admin-search-keywords="文件列表 排序方式 文件夹优先"
  >
    <span data-preview-anchor class="justify-self-start text-sm font-semibold text-primary"
      >默认排序</span
    >
    <el-select
      v-model="compactSort"
      class="zf-browse-sort__select min-w-0"
      size="small"
      aria-label="排序字段和方向"
    >
      <el-option
        v-for="option in compactSortOptions"
        :key="option.value"
        :value="option.value"
        :label="option.label"
      />
    </el-select>
    <ZFilterSegment
      v-model="config.defaultSortField"
      class="zf-browse-sort__field"
      :options="sortFieldOptions"
      :responsive="false"
      aria-label="默认排序字段"
    />
    <div class="zf-browse-sort__order flex items-center gap-2 whitespace-nowrap">
      <ZFilterSegment
        v-model="config.defaultSortOrder"
        block
        class="zf-sort-direction min-w-0 flex-1"
        :options="sortOrderOptions"
        :responsive="false"
        aria-label="默认排序方向"
      />
      <el-checkbox
        v-model="config.folderFirst"
        size="small"
        class="!mr-0"
        data-testid="admin-view-folder-first"
      >
        文件夹优先
      </el-checkbox>
    </div>
  </fieldset>
  <fieldset
    v-else
    class="mx-auto w-fit min-w-0 max-w-full"
    aria-label="分批加载"
    data-preview-control="batch"
    data-admin-search-field="分批加载"
    data-admin-search-keywords="文件列表 首次显示 每次追加 加载更多 自动滚动 滚动到底部自动加载 触底"
  >
    <div
      class="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm leading-6 text-regular"
    >
      <div class="inline-flex items-center gap-1.5">
        首次显示
        <AdminSettingField
          label-for="view-setting-max-show-size"
          :error="changes.errorOf('maxShowSize')"
        >
          <el-input-number
            id="view-setting-max-show-size"
            v-model="config.maxShowSize"
            :min="1"
            :precision="0"
            :controls="false"
            align="left"
            size="small"
            class="!w-20"
            aria-label="首次显示条数"
          >
            <template #suffix>条</template>
          </el-input-number>
        </AdminSettingField>
      </div>
      <div class="inline-flex flex-wrap items-center gap-1.5">
        每次追加
        <AdminSettingField
          label-for="view-setting-load-more-size"
          :error="changes.errorOf('loadMoreSize')"
        >
          <el-input-number
            id="view-setting-load-more-size"
            v-model="config.loadMoreSize"
            :min="1"
            :precision="0"
            :controls="false"
            align="left"
            size="small"
            class="!w-20"
            aria-label="每次追加条数"
          >
            <template #suffix>条</template>
          </el-input-number>
        </AdminSettingField>
      </div>
      <div class="inline-flex items-center gap-1.5">
        <label for="view-setting-auto-load-more">滚动到底部自动加载</label>
        <el-switch id="view-setting-auto-load-more" v-model="config.autoLoadMore" size="small" />
      </div>
    </div>
  </fieldset>
</template>

<script setup lang="ts">
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import AdminSettingField from '~/components/admin/shared/AdminSettingField.vue'
import type { ViewConfigVO } from '~/types/admin-setting'
import { useViewFieldChanges } from '../view-fields'

defineProps<{ area: 'sort' | 'batch' }>()
const config = defineModel<ViewConfigVO>('config', { required: true })
const changes = useViewFieldChanges()

const sortFieldOptions = [
  { label: '名称', value: 'name' },
  { label: '大小', value: 'size' },
  { label: '修改时间', value: 'time' },
]

const sortOrderOptions = [
  { label: '升序', value: 'asc' },
  { label: '降序', value: 'desc' },
]
const compactSortOptions = sortFieldOptions.flatMap((field) =>
  sortOrderOptions.map((order) => ({
    value: field.value + '-' + order.value,
    label: field.label + ' · ' + order.label,
    field: field.value,
    order: order.value,
  }))
)
const compactSort = computed({
  get: () =>
    compactSortOptions.find(
      ({ field, order }) =>
        field === config.value.defaultSortField && order === config.value.defaultSortOrder
    )?.value,
  set: (value) => {
    const option = compactSortOptions.find((item) => item.value === value)
    if (option) {
      config.value.defaultSortField = option.field
      config.value.defaultSortOrder = option.order
    }
  },
})
</script>

<style scoped>
.zf-browse-sort__select {
  display: none;
}
@container (width < 52rem) {
  .zf-browse-sort {
    @apply items-center;
    grid-template-columns: auto minmax(0, 1fr) auto;
  }
  .zf-browse-sort__select {
    display: block;
  }
  .zf-browse-sort__field,
  .zf-sort-direction {
    display: none;
  }
  .zf-browse-sort__order {
    display: contents;
  }
}

[data-preview-control='sort'] .zf-sort-direction.zf-filter-segment :deep(.el-segmented__item) {
  padding-inline: 0.375rem;
}
</style>
