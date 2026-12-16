<template>
  <el-form-item
    v-if="fieldShow"
    ref="formItemRef"
    :class="{
      'zf-storage-oauth-field': isOAuthCredentialField,
      'zf-storage-oauth-filled': isOAuthCredentialField && storageItem.reauthorized,
    }"
    :tabindex="isOAuthTokenField ? -1 : undefined"
    :label="field.name"
    :required="field.required"
    :prop="'storageSourceAllParam.' + field.key"
  >
    <template #error="{ error }"><StorageFieldError :message="error" /></template>
    <template v-if="isOAuthCredentialField" #label>
      <span class="flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span>
          {{ field.name }}
          <ProBadge v-if="license.isProEdition && field.pro" :tier="field.proTier" />
        </span>
        <span
          v-if="storageItem.reauthorized"
          class="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-zf-sm bg-zp/10 px-1.5 py-0.5 text-xs font-normal leading-4 text-secondary"
          role="status"
        >
          <CheckCircleIcon class="h-3.5 w-3.5 text-success" aria-hidden="true" />
          已填入
        </span>
      </span>
    </template>
    <template v-else-if="license.isProEdition && field.pro" #label>
      {{ field.name }}
      <ProBadge :tier="field.proTier" />
    </template>

    <ZPinyinSelect
      v-if="field.key === 'endPoint' && constant.region.hasOwnProperty(storageItem.type)"
      v-model="storageItem.storageSourceAllParam.endPoint"
      :filterable="isNotMobile"
      allow-create
      default-first-option
      style="width: 100%"
    >
      <el-option
        v-for="endPoint in regionMap[storageItem.type]"
        :key="endPoint.name"
        :label="endPoint.name"
        :value="endPoint.val"
      >
        <span class="float-left">{{ endPoint.name }}</span>
        <span class="float-right text-sm text-secondary">{{ endPoint.val }}</span>
      </el-option>
    </ZPinyinSelect>

    <ZPinyinSelect
      v-else-if="field.key === 'siteId' && isSharePoint(storageItem.type)"
      v-model="storageItem.storageSourceAllParam.siteId"
      :filterable="isNotMobile"
      placeholder="请选择站点列表"
      class="input-with-select"
    >
      <el-option
        v-for="option in sharepointSites"
        :key="option.id"
        :label="option.displayName"
        :value="option.id"
      >
        <span style="float: left">
          {{ option.displayName }}
          <el-tag v-if="option.displayName === 'Communication site'" type="success"
            >默认网站</el-tag
          >
        </span>
        <el-popover placement="right" width="400" trigger="hover" :content="option.webUrl">
          <template #reference>
            <el-link
              target="_blank"
              :icon="LinkIcon"
              :href="option.webUrl"
              underline="never"
              class="float-right"
              type="primary"
              >查看网站</el-link
            >
          </template>
        </el-popover>
      </el-option>
    </ZPinyinSelect>

    <ZPinyinSelect
      v-else-if="field.key === 'listId' && isSharePoint(storageItem.type)"
      v-model="storageItem.storageSourceAllParam.listId"
      :filterable="isNotMobile"
      placeholder="请选择文档库"
      class="input-with-select"
    >
      <el-option
        v-for="option in sharepointSiteLists"
        :key="option.id"
        :label="option.displayName"
        :value="option.id"
      >
        <span style="float: left">
          {{ option.displayName }}
          <el-tag v-if="option.displayName === 'Communication site'" type="success"
            >默认网站</el-tag
          >
        </span>
        <el-popover placement="right" width="400" trigger="hover" :content="option.webUrl">
          <template #reference>
            <el-link
              target="_blank"
              :icon="LinkIcon"
              :href="option.webUrl"
              underline="never"
              class="float-right"
              type="primary"
              >查看网站</el-link
            >
          </template>
        </el-popover>
      </el-option>
    </ZPinyinSelect>

    <ZPinyinSelect
      v-else-if="field.key === 'driveId' && drivesList?.length > 0"
      v-model="storageItem.storageSourceAllParam.driveId"
      :filterable="isNotMobile"
      placeholder="请选择驱动器列表"
      class="input-with-select"
    >
      <el-option value="" label="默认空间">
        <span class="float-left"> 默认空间 </span>
        <span class="float-right">
          <el-tag type="primary" class="float-right"> 个人盘 </el-tag>
        </span>
      </el-option>
      <el-option
        v-for="option in drivesList"
        :key="option.id"
        :label="option.name"
        :value="option.id"
      >
        <span class="float-left">
          {{ option.name }}
        </span>
        <el-popover placement="left" width="400" trigger="hover" :content="option.id">
          <template #reference>
            <el-tag type="success" class="float-right"> 团队盘 </el-tag>
          </template>
        </el-popover>
      </el-option>
    </ZPinyinSelect>

    <div v-else-if="field.key === 'bucketName' && bucketList?.length > 0" class="w-full">
      <ZPinyinSelect
        v-model="storageItem.storageSourceAllParam.bucketName"
        allow-create
        :filterable="isNotMobile"
        placeholder="请选择存储器列表"
        class="input-with-select w-full"
      >
        <el-option
          v-for="option in bucketList"
          :key="option.name"
          :label="option.name"
          :value="option.name"
        >
          <span class="float-left">
            {{ option.name }}
            <el-tag v-if="option.isSameRegion" type="success" size="small" class="ml-1">
              当前区域
            </el-tag>
          </span>
          <span class="float-right text-placeholder">
            {{ option.regionName || option.region || option.date }}
          </span>
        </el-option>
      </ZPinyinSelect>
      <div v-if="bucketRegionTip" class="mt-1 text-sm" style="color: var(--el-color-warning)">
        {{ bucketRegionTip }}
      </div>
    </div>

    <div v-else-if="field.key === 'corsConfigList'" class="w-full">
      <StorageCorsConfigEditor v-model="storageItem.storageSourceAllParam['corsConfigList']" />
      <div class="text-sm text-placeholder" v-html="corsTips"></div>
    </div>

    <div v-else-if="field.key === 'proxyId'" class="w-full">
      <el-select
        v-model="storageItem.storageSourceAllParam[field.key]"
        class="w-full"
        clearable
        data-storage-field-control="proxyId"
        placeholder="不使用代理"
        :loading="proxyLoading"
        @visible-change="onProxySelectVisibleChange"
      >
        <el-option :value="NO_PROXY_VALUE" label="不使用代理" />
        <el-option
          v-for="option in proxyOptions"
          :key="option.id"
          :label="`${option.name} (${option.host}:${option.port})`"
          :value="option.id"
        >
          <span class="float-left">{{ option.name }} ({{ option.host }}:{{ option.port }})</span>
          <ZStatusBadge
            :type="proxyHealthBadgeType(option.id)"
            size="sm"
            dot
            class="float-right ml-3 mt-1.5"
          >
            {{ proxyHealthLabel(option.id) }}
          </ZStatusBadge>
        </el-option>
      </el-select>
      <div class="el-form-item-tips">
        <button type="button" class="text-zp hover:underline" @click="proxyDialogVisible = true">
          管理代理池
        </button>
      </div>
      <NetworkProxyManageDialog v-model:visible="proxyDialogVisible" @closed="loadProxyOptions" />
    </div>

    <template v-else-if="field.type === 'select'">
      <ZPinyinSelect
        v-model="storageItem.storageSourceAllParam[field.key]"
        :allow-create="field.optionAllowCreate"
        :filterable="isNotMobile"
        default-first-option
      >
        <el-option
          v-for="option in field.options"
          :key="option.value"
          :label="option.label"
          :value="option.value"
        ></el-option>
      </ZPinyinSelect>
    </template>

    <template v-else-if="field.type === 'switch'">
      <el-switch
        v-model="storageItem.storageSourceAllParam[field.key]"
        :disabled="proFieldDisabled"
        :before-change="isCloudDriveDirectDownload ? confirmDirectDownload : undefined"
      />
    </template>

    <StoragePathField
      v-else-if="
        field.key === 'basePath' || (field.key === 'filePath' && storageItem.type === 'local')
      "
      v-model:storage-item="storageItem"
      :field-key="field.key"
      :field-name="field.name"
    />

    <div v-else-if="field.key === 'redirectUri' && isOAuthRedirectUriField" class="w-full">
      <ZFilterSegment
        v-model="callbackMode"
        :options="CALLBACK_MODE_OPTIONS"
        aria-label="回调方式"
      />
      <el-input
        v-if="callbackMode === 'custom'"
        v-model.trim="storageItem.storageSourceAllParam.redirectUri"
        class="mt-2"
        placeholder="填写您在自建 OAuth 应用中配置的回调地址"
      />
      <div v-else class="mt-2 break-all text-sm text-secondary">
        本地回调地址：<code>{{ storageItem.storageSourceAllParam.redirectUri }}</code>
      </div>
    </div>

    <el-input
      v-else-if="isOAuthCredentialField"
      v-model.trim="storageItem.storageSourceAllParam[field.key]"
      class="zf-storage-oauth-input"
      type="password"
      show-password
      autocomplete="new-password"
      :readonly="inputIsReadOnly(field.key)"
    />

    <template v-else-if="field.type === 'input'">
      <el-input
        v-if="trimInputFields.includes(field.key)"
        v-model.trim="storageItem.storageSourceAllParam[field.key]"
        :disabled="inputIsReadOnly(field.key) || proFieldDisabled"
      />
      <el-input
        v-else
        v-model="storageItem.storageSourceAllParam[field.key]"
        :disabled="proFieldDisabled"
      />
    </template>

    <template v-else-if="field.type === 'number'">
      <el-input-number
        :model-value="toNumberOrNull(storageItem.storageSourceAllParam[field.key])"
        :disabled="proFieldDisabled"
        :controls="false"
        align="left"
        @update:model-value="storageItem.storageSourceAllParam[field.key] = $event"
      />
    </template>

    <template v-else-if="field.type === 'password'">
      <el-input
        v-model="storageItem.storageSourceAllParam[field.key]"
        type="password"
        show-password
        autocomplete="new-password"
      />
    </template>

    <template v-else-if="field.type === 'textarea'">
      <el-input v-model="storageItem.storageSourceAllParam[field.key]" type="textarea" />
    </template>

    <div v-else>字段 {{ field.key }} 的类型 {{ field.type }} 暂不支持。</div>

    <div class="el-form-item-tips order-last">
      <div v-if="isOAuthTokenField && storageItem.reauthorized" class="mb-1 text-xs text-secondary">
        保存存储源后生效
      </div>
      <div v-if="field.key === 'copyFallbackLevel'" class="mb-2">
        <el-button
          :icon="MagnifyingGlassIcon"
          :loading="webdavCopyProbeLoading"
          :disabled="webdavCopyProbeDisabled"
          size="default"
          @click="emit('probeWebdavCopyCapability')"
        >
          探测复制能力
        </el-button>
      </div>
      <FilenameEncodingDetect
        v-if="field.key === 'encoding' && ['ftp', 'sftp'].includes(storageItem.type)"
        v-model:storage-item="storageItem"
      />

      <div v-if="field.link || isOAuthTokenField">
        <template v-if="isBaiduNetdiskTokenField">
          <ZFilterSegment
            v-model="baiduAuthMethod"
            :options="BAIDU_AUTH_OPTIONS"
            :responsive="false"
            aria-label="授权方式"
          />
          <div class="mt-1 text-sm text-secondary">
            两种方式任选其一，授权成功后自动回填访问令牌与刷新令牌。
          </div>

          <div v-if="baiduAuthMethod === 'web'" class="mt-2">
            <el-button :icon="LinkIcon" type="primary" size="default" @click="onGetTokenClick">
              获取授权
            </el-button>
          </div>
          <div v-else class="mt-2">
            <BaiduNetdiskLogin
              :app-key="storageItem.storageSourceAllParam.appKey"
              :secret-key="storageItem.storageSourceAllParam.secretKey"
              :proxy-id="storageItem.storageSourceAllParam.proxyId"
              @success="onBaiduNetdiskSuccess"
            />
          </div>
        </template>

        <template v-else>
          <el-button
            v-if="field.key === 'accessToken'"
            :icon="LinkIcon"
            type="primary"
            size="default"
            @click="onGetTokenClick"
          >
            获取授权
          </el-button>
          <el-link v-else target="_blank" :icon="LinkIcon" :href="field.link">{{
            field.linkName
          }}</el-link>
        </template>
      </div>

      <ZInfoCard
        v-if="isCloudDriveDirectDownload && storageItem.storageSourceAllParam.redirectMode"
        type="danger"
        size="sm"
      >
        {{ field.description }}
      </ZInfoCard>
      <div v-else-if="field.description" v-html="field.description"></div>

      <div
        v-if="field.key === 'domain' && storageItem.storageSourceAllParam['domain']"
        class="font-bold"
      >
        注意：
        <ul>
          <li v-show="showSchemaTips" class="text-danger">
            如果 ZFile 使用 HTTPS，下载域名也需使用 HTTPS，否则可能影响打包和批量下载。
          </li>
          <li>下载域名需支持跨域，否则下载或预览可能失败。</li>
        </ul>
      </div>
      <div v-if="isOAuthRedirectUriField" class="mt-1 flex items-start gap-1 text-secondary">
        <span class="min-w-0 break-all"
          >自建应用推荐登记此回调地址：{{ recommendedRedirectUri }}</span
        >
        <ZCopyButton :text="recommendedRedirectUri" label="回调地址" class="mt-0.5" />
      </div>
      <div v-if="field.key === 'accessToken' && storageItem.type === 'open115'">
        <Open115Login
          :app-id="storageItem.storageSourceAllParam.clientId"
          :proxy-id="storageItem.storageSourceAllParam.proxyId"
          @success="onOpen115Success"
        />
      </div>

      <ContainerPathHint
        v-if="field.key === 'filePath' && storageItem.type === 'local'"
        :model-value="storageItem.storageSourceAllParam.filePath"
        @pick="storageItem.storageSourceAllParam.filePath = $event"
      />
    </div>
  </el-form-item>

  <OAuthCallbackPasteDialog
    v-if="fieldShow && isOAuthTokenField"
    v-model:visible="pasteDialogVisible"
    :type="storageItem.type"
    :client-id="oauthClientId"
    :client-secret="oauthClientSecret"
    :redirect-uri="storageItem.storageSourceAllParam.redirectUri"
    :callback-mode="callbackMode"
    :current-proxy-id="storageItem.storageSourceAllParam.proxyId"
    @success="onPasteSuccess"
    @closed="focusAuthorization"
  />
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import type { FormItemInstance } from 'element-plus'
import type { OAuthCredentialResult } from '~/types/admin/storage-oauth'
import { oauthProviders } from './oauth-authorization'
import StorageFieldError from './StorageFieldError.vue'
import CheckCircleIcon from '~icons/heroicons/check-circle'
import ZPinyinSelect from '~/components/ZPinyinSelect.vue'
import ZInfoCard from '~/components/ZInfoCard.vue'
import MessageBox from '~/components/messageBox/messageBox'
import ZFilterSegment, { type ZFilterSegmentOption } from '~/components/ZFilterSegment.vue'
import ProBadge from '~/components/admin/shared/ProBadge.vue'
import ContainerPathHint from '~/components/admin/storage/ContainerPathHint.vue'
import { isNotMobile, isSharePoint, toNumberOrNull } from '~/utils'
import ZCopyButton from '~/components/ZCopyButton.vue'
import { useNetworkProxySelect } from '~/composables/admin/storage/useNetworkProxySelect'
import LinkIcon from '~icons/heroicons/link-solid'
import MagnifyingGlassIcon from '~icons/heroicons/magnifying-glass'
import StoragePathField from './StoragePathField.vue'
import FilenameEncodingDetect from './FilenameEncodingDetect.vue'
import OAuthCallbackPasteDialog from './OAuthCallbackPasteDialog.vue'
import NetworkProxyManageDialog from '~/components/admin/proxy/NetworkProxyManageDialog.vue'

interface RegionOption {
  name: string
  val: string
}

interface SharepointSiteOption {
  id: string
  displayName: string
  webUrl: string
}

interface DriveOption {
  id: string
  name: string
}

interface BucketOption {
  name: string
  isSameRegion?: boolean
  regionName?: string
  region?: string
  date?: string
}

const regionMap: Record<string, RegionOption[]> = constant.region
const NO_PROXY_VALUE = undefined as unknown as string

const props = defineProps({
  field: { type: Object, required: true },
  fieldShow: { type: Boolean, default: true },
  bucketList: { type: Array as PropType<BucketOption[]>, default: () => [] },
  drivesList: { type: Array as PropType<DriveOption[]>, default: () => [] },
  sharepointSites: { type: Array as PropType<SharepointSiteOption[]>, default: () => [] },
  sharepointSiteLists: { type: Array as PropType<SharepointSiteOption[]>, default: () => [] },
  corsTips: { type: String, default: '' },
  bucketRegionTip: { type: String, default: '' },
  showSchemaTips: { type: Boolean, default: false },
  serverAddress: { type: String, default: '' },
  webdavCopyProbeLoading: { type: Boolean, default: false },
  webdavCopyProbeDisabled: { type: Boolean, default: false },
})

const storageItem = defineModel('storageItem', { type: Object, required: true })
const emit = defineEmits(['open115Login', 'baiduNetdiskLogin', 'probeWebdavCopyCapability'])

const license = useEdition()
const proFieldDisabled = computed(
  () =>
    Boolean(props.field.pro) &&
    !(props.field.proTier === 'max' ? license.maxAuthorized.value : license.proAuthorized.value)
)

const {
  proxyOptions,
  proxyLoading,
  loadProxyOptions,
  onProxySelectVisibleChange,
  proxyHealthBadgeType,
  proxyHealthLabel,
} = useNetworkProxySelect()

const proxyDialogVisible = ref(false)

// 已保存的 proxyId 需在挂载时加载候选，否则下拉框只显示原始 ID。
onMounted(() => {
  if (props.field.key === 'proxyId' && storageItem.value.storageSourceAllParam.proxyId != null) {
    loadProxyOptions()
  }
})

const isCloudDriveDirectDownload = computed(
  () => storageItem.value.type === 'clouddrive2' && props.field.key === 'redirectMode'
)

async function confirmDirectDownload() {
  const item = storageItem.value
  if (item.storageSourceAllParam.redirectMode) return true
  try {
    await MessageBox.confirm(props.field.description, '非中转下载会暴露 API 令牌', {
      type: 'warning',
      danger: true,
      confirmButtonText: '我已了解风险，开启非中转',
      cancelButtonText: '保持中转',
    })
    return storageItem.value === item && isCloudDriveDirectDownload.value
  } catch (error) {
    if (error === 'cancel' || error === 'close') return false
    throw error
  }
}

const isBaiduNetdisk = computed(() => storageItem.value.type === 'baidu-netdisk')

const oauthClientId = computed(() =>
  isBaiduNetdisk.value
    ? storageItem.value.storageSourceAllParam.appKey
    : storageItem.value.storageSourceAllParam.clientId
)
const oauthClientSecret = computed(() =>
  isBaiduNetdisk.value
    ? storageItem.value.storageSourceAllParam.secretKey
    : storageItem.value.storageSourceAllParam.clientSecret
)

const oauthTokenTypes = Object.keys(oauthProviders)
const recommendedRedirectUri = computed(
  () => `http://localhost:18998${oauthProviders[storageItem.value.type]?.callbackPath || ''}`
)
const isOAuthCredentialField = computed(
  () =>
    ['accessToken', 'refreshToken'].includes(props.field.key) &&
    oauthTokenTypes.includes(storageItem.value.type)
)
const formItemRef = ref<FormItemInstance>()
let focusAfterAuthorization = false

const isOAuthTokenField = computed(
  () => props.field.key === 'accessToken' && oauthTokenTypes.includes(storageItem.value.type)
)

// 百度网盘 accessToken 后端参数定义未带 link, 「获取令牌」入口需前端主动渲染
const isBaiduNetdiskTokenField = computed(
  () => props.field.key === 'accessToken' && isBaiduNetdisk.value
)

const pasteDialogVisible = ref(false)

const baiduAuthMethod = ref('web')
const BAIDU_AUTH_OPTIONS: ZFilterSegmentOption[] = [
  { label: '网页授权', value: 'web' },
  { label: '扫码授权', value: 'qrcode' },
]

const onPasteSuccess = (result: OAuthCredentialResult) => {
  Object.assign(storageItem.value.storageSourceAllParam, {
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
    refreshTokenExpiredAt: result.expiresIn ?? null,
  })
  if (result.method === 'exchange')
    storageItem.value.storageSourceAllParam.proxyId = result.proxyId ?? null
  storageItem.value.reauthorized = true
  focusAfterAuthorization = true
}

const focusAuthorization = () => {
  if (!focusAfterAuthorization) return
  focusAfterAuthorization = false
  const element = formItemRef.value?.$el as HTMLElement | undefined
  element?.focus({ preventScroll: true })
  element?.scrollIntoView({
    block: 'center',
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  })
}

const isOAuthRedirectUriField = computed(
  () => props.field.key === 'redirectUri' && oauthTokenTypes.includes(storageItem.value.type)
)

const isDefaultCallback = computed(() => {
  // 百度网盘固定使用官方授权页的 oob 回调，按默认模式处理。
  if (isBaiduNetdisk.value) {
    return true
  }
  try {
    const uri = new URL(storageItem.value.storageSourceAllParam.redirectUri)
    return ['localhost', '127.0.0.1', '[::1]'].includes(uri.hostname)
  } catch {
    return false
  }
})

const CALLBACK_MODE_OPTIONS: ZFilterSegmentOption[] = [
  { label: '本地回调（推荐）', value: 'localhost' },
  { label: '自定义地址', value: 'custom' },
]

const callbackMode = computed({
  get: () => (isDefaultCallback.value ? 'localhost' : 'custom'),
  set: (mode) => {
    if (mode === 'localhost') {
      storageItem.value.storageSourceAllParam.redirectUri = recommendedRedirectUri.value
    } else if (isDefaultCallback.value) {
      storageItem.value.storageSourceAllParam.redirectUri = ''
    }
  },
})

const onGetTokenClick = () => {
  pasteDialogVisible.value = true
}

const trimInputFields = [
  'endPoint',
  'accessKey',
  'secretKey',
  'accessToken',
  'refreshToken',
  'secretId',
  'clientId',
  'clientSecret',
]

const inputIsReadOnly = (key: string) => {
  if (storageItem.value.type === 'open115' && (key === 'accessToken' || key === 'refreshToken')) {
    return true
  }
  if (
    storageItem.value.type === 'baidu-netdisk' &&
    (key === 'accessToken' || key === 'refreshToken')
  ) {
    return true
  }
  // 编辑时令牌可能是脱敏占位符，必须经过重新授权才能替换。
  if (
    storageItem.value.id &&
    oauthTokenTypes.includes(storageItem.value.type) &&
    (key === 'accessToken' || key === 'refreshToken')
  ) {
    return true
  }
  return false
}

const onOpen115Success = (data: unknown) => {
  emit('open115Login', data)
}

const onBaiduNetdiskSuccess = (data: unknown) => {
  emit('baiduNetdiskLogin', data)
}
</script>

<style scoped>
.zf-storage-oauth-field :deep(.el-form-item__label) {
  height: auto;
}

.zf-storage-oauth-filled:focus {
  outline: none;
}

.zf-storage-oauth-filled :deep(.zf-storage-oauth-input) {
  --el-input-border-color: var(--el-color-primary-light-5);
  --el-input-hover-border-color: var(--el-color-primary);
}
</style>
