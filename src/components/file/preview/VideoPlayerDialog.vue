<template>
  <ZDialog
    v-model="visible"
    :close-on-press-escape="false"
    layout="canvas"
    dialog-class="zf-video-player-dialog__dialog zf-dialog-content-flex-col"
    :show-header="false"
    :show-footer="false"
  >
    <div class="zf-video-player-dialog__layout">
      <VideoPlayer v-if="visible" v-model:sidebar-visible="showSidebar" :video-name="name" />
    </div>
  </ZDialog>
</template>

<script setup lang="ts">
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import VideoPlayerDialogAsyncLoading from '~/components/file/preview/VideoPlayerDialogAsyncLoading.vue'
import useVideoPlayerDialog from '~/composables/file/useVideoPlayerDialog'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'

const VideoPlayer = defineAsyncComponent({
  loader: () => import('~/components/file/preview/VideoPlayer.vue'),
  loadingComponent: VideoPlayerDialogAsyncLoading,
})

const { visible, name } = useVideoPlayerDialog()

// 侧栏偏好挂在弹窗层，避免播放器随开关反复卸载导致重复注册。
const showSidebar = useStorage<boolean>('zfile-video-sidebar-visible', true)
registerUserPreference({ key: 'zfile-video-sidebar-visible', ref: showSidebar })
</script>

<style scoped>
:global(.zf-video-player-dialog__dialog) {
  @apply overflow-hidden;
}

.zf-video-player-dialog__layout {
  flex: 1;
  min-height: 0;
  height: 100%;
}

@media (min-width: 768px) {
  :global(.zf-video-player-dialog__dialog) {
    width: 90%;
    margin-top: 4vh;
  }

  .zf-video-player-dialog__layout {
    flex: none;
    height: 92vh;
    height: 92dvh;
  }
}

@media (min-width: 1024px) {
  :global(.zf-video-player-dialog__dialog) {
    width: 90%;
    max-width: 1600px;
    margin-top: 3vh;
  }

  .zf-video-player-dialog__layout {
    height: 94vh;
    height: 94dvh;
  }
}

@media (min-width: 1280px) {
  :global(.zf-video-player-dialog__dialog) {
    width: 85%;
    max-width: 1800px;
  }
}
</style>
