<template>
  <AdminSettingGroup
    id="link-setting-active-content"
    variant="card"
    :hue="LINK_SECTION_HUES['link-setting-active-content']"
    :icon="CodeBracketIcon"
    title="可执行内容预览"
    :changed-count="changes.sectionChanged('link-setting-active-content')"
  >
    <AdminSettingRow
      title="允许在线预览 HTML/SVG 等可执行内容"
      badge="有风险"
      badge-tone="warning"
      description="关闭时 HTML 文件强制下载，SVG 只作为图片显示、不执行脚本。仅对经 ZFile 中转的下载生效。"
      label-for="link-setting-allow-active-content"
      control-width="auto"
      v-bind="changes.rowBinding('activeContent')"
    >
      <el-switch
        id="link-setting-allow-active-content"
        v-model="config.allowActiveContentPreview"
        aria-label="允许在线预览可执行内容"
        :before-change="confirmPreviewChange"
      />
      <template v-if="config.allowActiveContentPreview" #sub>
        <ZInfoCard type="danger" size="sm">
          任何能上传 HTML/SVG
          文件的用户，都可能在文件里植入脚本：访问者打开下载链接时，脚本会在本站域名下运行，可窃取登录状态并冒充访问者操作。请确认所有可上传的用户都可信，并用「上传可执行内容」权限限制这类文件的上传和改名。
        </ZInfoCard>
      </template>
    </AdminSettingRow>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import CodeBracketIcon from '~icons/heroicons/code-bracket'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import MessageBox from '~/components/messageBox/messageBox'
import { LINK_SECTION_HUES, useLinkFieldChanges } from '../link-fields'

export interface ActiveContentPreviewConfigModel {
  allowActiveContentPreview: boolean
}

const config = defineModel<ActiveContentPreviewConfigModel>('config', { required: true })
const changes = useLinkFieldChanges()

const confirmPreviewChange = async () => {
  if (config.value.allowActiveContentPreview) return true
  try {
    await MessageBox.confirm(
      '开启后，用户上传的 HTML/SVG 文件将在本站域名下直接加载，文件中的脚本可窃取访问者的登录状态并冒充其操作。请确认所有具备上传权限的用户均可信，并已通过「上传可执行内容」权限限制此类文件的上传。',
      '安全风险确认',
      {
        type: 'warning',
        confirmButtonText: '我已了解风险，确认开启',
        cancelButtonText: '取消',
      }
    )
    return true
  } catch (error) {
    if (error === 'cancel' || error === 'close') return false
    throw error
  }
}
</script>
