<template>
  <section :id="`step-${step.key}`" class="zf-storage-edit__step">
    <div class="storage-edit-step__body">
      <template v-if="step.key === 'basic'">
        <fieldset class="zf-storage-edit__subgroup">
          <legend class="storage-edit-subgroup__legend">
            <InformationCircleIcon class="storage-edit-subgroup__icon" />
            <span>基本信息</span>
          </legend>
          <div class="storage-edit-subgroup__body">
            <el-form-item label="存储源名称" prop="name">
              <template #error="{ error }"><StorageFieldError :message="error" /></template>
              <el-input ref="nameInputRef" v-model="storageItem.name" />
            </el-form-item>

            <el-form-item label="存储源别名" prop="key">
              <template #error="{ error }"><StorageFieldError :message="error" /></template>
              <el-input v-model="storageItem.key" placeholder="留空则自动使用存储源 ID" />
              <div class="el-form-item-tips order-last">
                用于 URL，如
                {{ concatPath(serverAddress, storageItem.key || '{存储源 ID}') }}；留空则使用存储源
                ID
              </div>
            </el-form-item>

            <el-form-item label="挂载路径" prop="mountPath">
              <template #error="{ error }"><StorageFieldError :message="error" /></template>
              <el-input
                v-model="storageItem.mountPath"
                data-storage-field-control
                clearable
                maxlength="512"
                placeholder="例如 /影视/电影"
              />
              <div class="el-form-item-tips order-last">
                留空时按存储源名称显示。填写 /
                可挂载到首页，填写多级路径会自动生成父目录。挂载点优先显示，同名文件或目录会被遮挡。原别名链接仍可用。
              </div>
            </el-form-item>

            <el-form-item label="存储源备注">
              <el-input
                v-model="storageItem.remark"
                type="textarea"
                :rows="3"
                placeholder="请输入存储源备注"
              />
              <div class="el-form-item-tips">仅管理员可见，用于区分不同存储源</div>
            </el-form-item>

            <el-form-item label="存储策略" prop="type">
              <template #error="{ error }"><StorageFieldError :message="error" /></template>
              <StorageTypePicker
                v-model="storageItem.type"
                :options="supportStorageType"
                :disabled="isEditMode"
              />
            </el-form-item>
          </div>
        </fieldset>

        <fieldset class="zf-storage-edit__subgroup">
          <legend class="storage-edit-subgroup__legend">
            <EyeIcon class="storage-edit-subgroup__icon" />
            <span>显示与访问</span>
          </legend>
          <div class="storage-edit-subgroup__body">
            <el-form-item label="是否启用">
              <el-switch v-model="storageItem.enable" />
              <div class="el-form-item-tips">停用后前台不显示且无法访问。</div>
            </el-form-item>

            <el-form-item label="画廊自动切换">
              <el-radio-group v-model="storageItem.galleryMode" class="flex flex-wrap gap-x-6">
                <el-radio :value="GALLERY_MODES.OFF">不自动切换</el-radio>
                <el-radio :value="GALLERY_MODES.STORAGE">进入存储源时打开</el-radio>
                <el-radio :value="GALLERY_MODES.DIRECTORY_RATIO"> 按当前目录图片占比 </el-radio>
              </el-radio-group>
              <div class="el-form-item-tips">仅在进入其他目录时自动判断，手动切换后不再覆盖。</div>
            </el-form-item>

            <template v-if="storageItem.galleryMode === GALLERY_MODES.DIRECTORY_RATIO">
              <el-form-item label="图片占比阈值">
                <el-input-number
                  v-model="storageItem.galleryAutoRatio"
                  :min="1"
                  :max="100"
                  :step="5"
                  :controls="false"
                  align="left"
                >
                  <template #suffix>%</template>
                </el-input-number>
                <div class="el-form-item-tips">
                  图片数占当前目录全部文件和文件夹的比例达到该值时，自动打开画廊模式。
                </div>
              </el-form-item>

              <el-form-item label="最少图片数量">
                <el-input-number
                  v-model="storageItem.galleryAutoMinImageCount"
                  :min="1"
                  :max="10000"
                  :controls="false"
                  align="left"
                />
                <div class="el-form-item-tips">
                  图片数量不足时保持列表或网格视图，避免只有少量图片的目录误触发。
                </div>
              </el-form-item>
            </template>
          </div>
        </fieldset>

        <fieldset v-if="hasStorageSearchFields" class="zf-storage-edit__subgroup">
          <legend class="storage-edit-subgroup__legend">
            <MagnifyingGlassIcon class="storage-edit-subgroup__icon" />
            <span>文件搜索</span>
          </legend>
          <div class="storage-edit-subgroup__body">
            <ExtensionSlot v-model:storage-item="storageItem" name="admin.storage-edit.search" />
          </div>
        </fieldset>
      </template>

      <template v-for="item in stepRenderItems" :key="item.key">
        <fieldset v-if="item.type === 'group'" class="zf-storage-edit__subgroup">
          <legend class="storage-edit-subgroup__legend">
            <component :is="groupMeta(item.key).icon" class="storage-edit-subgroup__icon" />
            <span>{{ item.title }}</span>
          </legend>
          <p v-if="groupMeta(item.key).desc" class="storage-edit-subgroup__desc">
            {{ groupMeta(item.key).desc }}
          </p>

          <div class="storage-edit-subgroup__body">
            <DynamicField
              v-for="field in item.fields"
              :key="field.key"
              v-model:storage-item="storageItem"
              :field="field"
              :field-show="!!fieldShowMap[field.key]"
              :bucket-list="bucketList"
              :drives-list="drivesList"
              :sharepoint-sites="sharepointSites"
              :sharepoint-site-lists="sharepointSiteLists"
              :cors-tips="corsTips"
              :bucket-region-tip="bucketRegionTip"
              :show-schema-tips="showSchemaTips"
              :server-address="serverAddress"
              :webdav-copy-probe-loading="webdavCopyProbeLoading"
              :webdav-copy-probe-disabled="webdavCopyProbeDisabled"
              @open115-login="emit('open115Login', $event)"
              @baidu-netdisk-login="emit('baiduNetdiskLogin', $event)"
              @probe-webdav-copy-capability="emit('probeWebdavCopyCapability')"
            />
          </div>
        </fieldset>

        <DynamicField
          v-else
          v-model:storage-item="storageItem"
          :field="item.field"
          :field-show="!!fieldShowMap[item.field.key]"
          :bucket-list="bucketList"
          :drives-list="drivesList"
          :sharepoint-sites="sharepointSites"
          :sharepoint-site-lists="sharepointSiteLists"
          :cors-tips="corsTips"
          :bucket-region-tip="bucketRegionTip"
          :show-schema-tips="showSchemaTips"
          :server-address="serverAddress"
          :webdav-copy-probe-loading="webdavCopyProbeLoading"
          :webdav-copy-probe-disabled="webdavCopyProbeDisabled"
          @open115-login="emit('open115Login', $event)"
          @baidu-netdisk-login="emit('baiduNetdiskLogin', $event)"
          @probe-webdav-copy-capability="emit('probeWebdavCopyCapability')"
        />
      </template>

      <div v-if="step.fields.length === 0 && step.key !== 'basic'" class="storage-edit-step__empty">
        当前存储类型在此步骤无需配置，请点击「下一步」继续。
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { InputInstance } from 'element-plus'
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import { computed } from 'vue'
import StorageFieldError from './StorageFieldError.vue'
import StorageTypePicker from './StorageTypePicker.vue'
import { concatPath } from '~/utils'
import GlobeAltIcon from '~icons/heroicons/globe-alt'
import CogIcon from '~icons/heroicons/cog-6-tooth'
import ArrowUpTrayIcon from '~icons/heroicons/arrow-up-tray'
import ArrowDownTrayIcon from '~icons/heroicons/arrow-down-tray'
import CheckBadgeIcon from '~icons/heroicons/check-badge'
import KeyIcon from '~icons/heroicons/key'
import ClockIcon from '~icons/heroicons/clock'
import LockClosedIcon from '~icons/heroicons/lock-closed'
import FingerPrintIcon from '~icons/heroicons/finger-print'
import BoltIcon from '~icons/heroicons/bolt'
import BuildingOffice2Icon from '~icons/heroicons/building-office-2'
import ShieldCheckIcon from '~icons/heroicons/shield-check'
import ServerIcon from '~icons/heroicons/server'
import ArrowsRightLeftIcon from '~icons/heroicons/arrows-right-left'
import AdjustmentsHorizontalIcon from '~icons/heroicons/adjustments-horizontal'
import LinkSlashIcon from '~icons/heroicons/link-slash'
import InformationCircleIcon from '~icons/heroicons/information-circle'
import EyeIcon from '~icons/heroicons/eye'
import MagnifyingGlassIcon from '~icons/heroicons/magnifying-glass'
import ArrowDownCircleIcon from '~icons/heroicons/arrow-down-circle'
import ArrowUpCircleIcon from '~icons/heroicons/arrow-up-circle'
import DynamicField from './DynamicField.vue'
import { GALLERY_MODES } from '~/utils/gallery-mode'
import ExtensionSlot from '~/components/common/ExtensionSlot.vue'
import { getSlotComponents } from '~/extensions/registry'
import { CONNECTION_BASIC_SUB_GROUP } from '../constants/storageEditGroups'
import type {
  FieldShowMap,
  StorageEditStep,
  StorageItem,
  StorageSourceParam,
  SupportStorageType,
} from '../types'

const hasStorageSearchFields = getSlotComponents('admin.storage-edit.search').length > 0

const NETWORK_PROXY_SUB_GROUP = 'networkProxy'

const SUB_GROUP_META: Record<string, { icon: any; desc?: string }> = {
  [NETWORK_PROXY_SUB_GROUP]: {
    icon: GlobeAltIcon,
  },
  [CONNECTION_BASIC_SUB_GROUP]: {
    icon: KeyIcon,
  },
  proxyUpload: {
    icon: ArrowUpTrayIcon,
  },
  proxyDownload: {
    icon: ArrowDownTrayIcon,
  },
  oauthApp: {
    icon: CheckBadgeIcon,
  },
  oauthToken: {
    icon: KeyIcon,
  },
  networkTimeout: {
    icon: ClockIcon,
  },
  s3Signature: {
    icon: LockClosedIcon,
  },
  loginAuth: {
    icon: FingerPrintIcon,
  },
  downloadAccel: {
    icon: BoltIcon,
  },
  site: {
    icon: BuildingOffice2Icon,
  },
  accessControl: {
    icon: ShieldCheckIcon,
  },
  serverAddr: {
    icon: ServerIcon,
  },
  cors: {
    icon: ArrowsRightLeftIcon,
  },
  transferLimit: {
    icon: AdjustmentsHorizontalIcon,
  },
  antiLeech: {
    icon: LinkSlashIcon,
  },
  downloadSettings: {
    icon: ArrowDownCircleIcon,
  },
  uploadSettings: {
    icon: ArrowUpCircleIcon,
  },
  transportSecurity: {
    icon: LockClosedIcon,
  },
}

const groupMeta = (key: string): { icon: any; desc?: string } =>
  SUB_GROUP_META[key] || { icon: CogIcon }

type StepRenderItem =
  | {
      type: 'field'
      key: string
      field: StorageSourceParam
    }
  | {
      type: 'group'
      key: string
      title: string
      fields: StorageSourceParam[]
    }

const props = defineProps<{
  step: StorageEditStep
  supportStorageType: SupportStorageType[]
  isEditMode: boolean
  fieldShowMap: FieldShowMap
  bucketList: any[]
  drivesList: any[]
  sharepointSites: any[]
  sharepointSiteLists: any[]
  corsTips: string
  bucketRegionTip: string
  showSchemaTips: boolean
  serverAddress: string
  webdavCopyProbeLoading: boolean
  webdavCopyProbeDisabled: boolean
}>()

const storageItem = defineModel<StorageItem>('storageItem', { required: true })
const nameInputRef = ref<InputInstance>()
const focusFirstInput = useInputAutofocus(
  () => nameInputRef.value,
  () => !props.isEditMode && props.step.key === 'basic'
)

const emit = defineEmits(['open115Login', 'baiduNetdiskLogin', 'probeWebdavCopyCapability'])

watch(nameInputRef, (input) => {
  if (input) void focusFirstInput()
})

const stepRenderItems = computed<StepRenderItem[]>(() => {
  const items: StepRenderItem[] = []
  const groupMap = new Map<string, Extract<StepRenderItem, { type: 'group' }>>()

  const { defaultSubGroup, defaultSubGroupName } = props.step

  for (const field of props.step.fields) {
    const subGroup = field.subGroup || defaultSubGroup
    if (!subGroup) {
      items.push({
        type: 'field',
        key: field.key,
        field,
      })
      continue
    }

    let group = groupMap.get(subGroup)
    if (!group) {
      const title = field.subGroup
        ? field.subGroupName || field.subGroup
        : defaultSubGroupName || subGroup
      group = {
        type: 'group',
        key: subGroup,
        title,
        fields: [],
      }
      groupMap.set(subGroup, group)
      items.push(group)
    }
    group.fields.push(field)
  }

  return items
})
</script>

<style scoped>
.zf-storage-edit__step {
  display: flex;
  flex-direction: column;
}

.storage-edit-step__body {
  padding-top: 4px;
}

.zf-storage-edit__subgroup {
  @apply mt-6 overflow-hidden rounded-zf-xl border border-zf-edge bg-surface px-5 pb-3 pt-4 shadow-zf-card;
  min-inline-size: 0;
}

.zf-storage-edit__subgroup:first-child {
  @apply mt-0;
}

.storage-edit-subgroup__legend {
  @apply float-left mb-4 flex w-full items-center gap-2 border-b border-zf-edge pb-3 text-sm font-semibold text-primary;
}

.storage-edit-subgroup__icon {
  @apply h-4 w-4 text-zp;
}

.storage-edit-subgroup__desc {
  @apply clear-both mb-3 text-xs leading-5 text-secondary;
}

.storage-edit-subgroup__body {
  @apply clear-both;
}

.storage-edit-subgroup__body :deep(.el-form-item:first-child) {
  margin-top: 0;
}

.zf-storage-edit__subgroup :deep(.el-form-item:last-child) {
  @apply border-b-0 pb-0;
}

.storage-edit-step__empty {
  padding: 24px 12px;
  color: var(--el-text-color-secondary);
  background: var(--zf-tile-bg);
  border-radius: var(--zf-radius-sm);
  text-align: center;
}
</style>
