<template>
  <div class="zf-oauth-browser" aria-hidden="true">
    <div class="zf-oauth-browser__bar">
      <div class="zf-oauth-browser__dots"><i></i><i></i><i></i></div>
      <div
        class="zf-oauth-browser__address"
        :class="{ 'zf-oauth-browser__address--active': active && !baidu && mode === 'url' }"
      >
        <InformationCircleIcon class="h-3.5 w-3.5 shrink-0" />
        <code class="truncate">{{ address }}</code>
      </div>
    </div>
    <div class="zf-oauth-browser__page">
      <div v-if="!baidu && mode === 'url'" class="zf-oauth-browser__message">
        <ComputerDesktopIcon class="mb-1 h-6 w-6" />
        <strong>{{ local ? '无法访问此网站' : '返回 ZFile 完成授权' }}</strong>
        <span>{{
          local ? 'localhost 拒绝了连接请求。' : '复制完整回调地址，返回授权弹窗粘贴。'
        }}</span>
      </div>
      <svg v-else class="zf-oauth-browser__canvas" viewBox="0 0 700 270">
        <foreignObject width="700" height="270">
          <div v-if="baidu" class="zf-oauth-browser__baidu">
            <div class="zf-oauth-browser__baidu-header">
              <span class="zf-oauth-browser__baidu-logo">Bai<b>du</b>百度</span>
              <span>切换账号 · 授权管理</span>
            </div>
            <div class="zf-oauth-browser__baidu-content">
              <p>您正要授权给 <i>ZFile</i> 拥有以下权限</p>
              <p>访问您的个人资料等基础信息</p>
              <p>在您的百度网盘创建文件夹并读写数据</p>
              <div class="zf-oauth-browser__code">
                <span>••••••••••••••••••••••••</span><b>复制授权码</b>
              </div>
              <p>本授权码一次性有效并将在10分钟后过期</p>
              <p>将授权码加入到ZFile中，将视为你允许ZFile访问相关授权权限</p>
            </div>
          </div>
          <div v-else class="zf-oauth-browser__token-page">
            <div class="zf-oauth-browser__token-card">
              <h4>{{ resultName }}令牌获取结果</h4>
              <div class="zf-oauth-browser__success">获取成功</div>
              <div
                v-for="label in ['Access Token', 'Refresh Token']"
                :key="label"
                class="zf-oauth-browser__token-field"
              >
                <b>{{ label }}</b>
                <div>
                  <code>••••••••••••••••••••••••••••••••</code
                  ><DocumentDuplicateIcon class="h-4 w-4" />
                </div>
              </div>
              <div class="zf-oauth-browser__bundle">复制完整授权结果</div>
              <div class="zf-oauth-browser__details">
                高级详情 / 调试信息 <ChevronDownIcon class="h-3 w-3" />
              </div>
            </div>
          </div>
        </foreignObject>
      </svg>
    </div>
  </div>
</template>

<script setup lang="ts">
import InformationCircleIcon from '~icons/heroicons/information-circle'
import ComputerDesktopIcon from '~icons/heroicons/computer-desktop'
import DocumentDuplicateIcon from '~icons/heroicons/document-duplicate'
import ChevronDownIcon from '~icons/heroicons/chevron-down'

const props = defineProps<{
  baidu: boolean
  mode: string | number
  redirectUri: string
  resultName: string
  active: boolean
  local: boolean
}>()
const address = computed(() =>
  props.baidu
    ? 'https://openapi.baidu.com/oauth/2.0/authorize'
    : `${props.redirectUri}${props.redirectUri.includes('?') ? '&' : '?'}code=···&state=···`
)
</script>

<style scoped>
.zf-oauth-browser {
  @apply flex min-h-0 flex-1 flex-col overflow-hidden rounded-zf-md border border-border-light bg-zf-tile;
}
.zf-oauth-browser__bar {
  @apply flex shrink-0 items-center gap-3 p-2;
}
.zf-oauth-browser__dots {
  @apply flex gap-1;
}
.zf-oauth-browser__dots i {
  @apply h-1.5 w-1.5 rounded-full bg-border;
}
.zf-oauth-browser__address {
  @apply flex min-w-0 flex-1 items-center gap-2 rounded-zf-sm border border-border-light bg-surface px-2 py-1.5 text-xs text-secondary;
}
.zf-oauth-browser__address--active {
  @apply border-zp ring-2 ring-zp/15;
}
.zf-oauth-browser__page {
  @apply mx-1.5 mb-1.5 min-h-0 flex-1 overflow-hidden rounded-zf-sm bg-surface;
}
.zf-oauth-browser__message {
  @apply flex h-full flex-col items-center justify-center gap-1 text-xs text-secondary;
}
.zf-oauth-browser__message strong {
  @apply text-sm;
}
.zf-oauth-browser__canvas {
  width: 100%;
  height: 100%;
  display: block;
}
.zf-oauth-browser__token-page {
  height: 270px;
  display: grid;
  place-items: center;
  background: #f3f4f6;
  color: #1f2937;
}
.zf-oauth-browser__token-card {
  width: 500px;
  padding: 12px 24px 4px;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 5px 12px #00000012;
  font-size: 14px;
}
.zf-oauth-browser__token-card h4 {
  text-align: center;
  font-size: 20px;
  font-weight: 700;
}
.zf-oauth-browser__success {
  color: #10b981;
  text-align: center;
  margin: 4px 0 10px;
  font-weight: 600;
}
.zf-oauth-browser__token-field {
  margin-bottom: 8px;
}
.zf-oauth-browser__token-field > div {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 4px;
  padding: 6px 10px;
  border-radius: 5px;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
}
.zf-oauth-browser__bundle {
  font-size: 13px;
  color: #3b82f6;
  margin-bottom: 4px;
}
.zf-oauth-browser__details {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 6px;
  border-top: 1px dashed #e5e7eb;
  padding: 6px 0;
  color: #6b7280;
}
.zf-oauth-browser__baidu {
  height: 270px;
  color: #111;
  background: #fff;
  font:
    13px/1.5 Arial,
    sans-serif;
}
.zf-oauth-browser__baidu-header {
  display: flex;
  height: 48px;
  align-items: center;
  justify-content: space-between;
  padding: 0 45px;
  background: #f5f5f5;
  border-bottom: 1px solid #e4e4e4;
}
.zf-oauth-browser__baidu-header > span:last-child {
  color: #00e;
  font-size: 12px;
  text-decoration: underline;
}
.zf-oauth-browser__baidu-logo {
  color: #de1818;
  font-weight: 750;
  font-size: 25px;
}
.zf-oauth-browser__baidu-logo b {
  color: #fff;
  background: #3034d0;
  border-radius: 9px 9px 5px 5px;
  padding: 2px;
  margin: 0 2px;
  font-size: 18px;
}
.zf-oauth-browser__baidu-content {
  padding: 30px 16px 0;
  text-align: center;
}
.zf-oauth-browser__code {
  display: flex;
  width: 390px;
  height: 34px;
  margin: 2px auto;
  text-align: left;
}
.zf-oauth-browser__code span {
  flex: 1;
  padding: 6px;
  border: 1px solid #d8d8d8;
}
.zf-oauth-browser__code b {
  background: #397ced;
  color: #fff;
  padding: 6px 16px;
  font-weight: 400;
}
@media (max-width: 640px) {
  .zf-oauth-browser__bar {
    gap: 6px;
  }
  .zf-oauth-browser__address {
    font-size: 11px;
  }
}
</style>
