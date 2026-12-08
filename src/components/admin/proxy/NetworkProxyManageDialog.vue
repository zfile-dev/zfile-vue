<template>
  <ZDialog
    :model-value="visible"
    title="代理池管理"
    size="xxl"
    show-full-btn
    :show-footer="false"
    dialog-class="zf-dialog-max-h-80"
    destroy-on-close
    append-to-body
    @update:model-value="(v) => emit('update:visible', v)"
    @closed="emit('closed')"
  >
    <ProxyPoolPanel embedded />
  </ZDialog>
</template>

<script setup lang="ts">
import { isNavigationFailure, NavigationFailureType } from 'vue-router'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import ProxyPoolPanel from './ProxyPoolPanel.vue'

const props = defineProps({
  visible: { type: Boolean, default: false },
})

const emit = defineEmits(['update:visible', 'closed'])
const router = useRouter()
const removeAfterEach = router.afterEach((_to, _from, failure) => {
  if (
    props.visible &&
    (!failure || isNavigationFailure(failure, NavigationFailureType.duplicated))
  ) {
    emit('update:visible', false)
  }
})
onScopeDispose(removeAfterEach)
</script>
