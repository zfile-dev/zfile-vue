<template>
  <el-popover
    ref="popRef"
    trigger="click"
    :placement="placement"
    :width="width"
    popper-class="zf-mobile-drawer__more-popover"
  >
    <template #reference>
      <slot />
    </template>
    <div class="grid gap-1">
      <ActionBarSubMenuItem
        v-for="subItem in action.subItems || []"
        :key="subItem.key"
        :action="subItem"
        @click="onSelect(subItem)"
      />
    </div>
  </el-popover>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { PropType } from 'vue'
import type { Placement, PopoverInstance } from 'element-plus'
import ActionBarSubMenuItem from '~/components/file/ActionBarSubMenuItem.vue'
import type { ActionSubItem, FileAction } from '~/composables/file/useFileActions.types'

defineProps({
  action: {
    type: Object as PropType<Pick<FileAction, 'subItems'>>,
    required: true,
  },
  placement: {
    type: String as PropType<Placement>,
    default: 'top',
  },
  width: {
    type: [Number, String],
    default: 220,
  },
})

const emit = defineEmits(['select'])
const popRef = ref<PopoverInstance>()

const onSelect = (subItem: ActionSubItem) => {
  popRef.value?.hide()
  emit('select', subItem)
}
</script>
