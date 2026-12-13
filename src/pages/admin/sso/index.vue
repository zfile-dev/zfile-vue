<template>
  <div class="zf-admin-sso-setting flex h-full flex-col">
    <AdminSettingLayout>
      <AdminPageHeader title="单点登录" />

      <AdminNoticeBanner
        v-if="createdItem"
        tone="info"
        :icon="CheckCircleIcon"
        :title="`${createdItem.name} 已创建`"
        data-testid="sso-created-banner"
      >
        {{
          createdItem.enabled
            ? '已在登录页显示，但还没测试过。用你自己的账号测试授权一次，确认取到的昵称、用户名和邮箱无误。'
            : '还没有在登录页显示。开启显示后，用你自己的账号测试授权一次，确认取到的昵称、用户名和邮箱无误。'
        }}
        <template #actions>
          <el-button
            v-if="createdItem.enabled"
            type="primary"
            :icon="PlayIcon"
            :loading="testingId === createdItem.id"
            @click="startTest(createdItem)"
          >
            测试授权
          </el-button>
          <el-button @click="createdId = null">稍后再说</el-button>
        </template>
      </AdminNoticeBanner>

      <div class="grid items-start gap-5 md:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section
          class="min-w-0 rounded-zf-xl border border-zf-edge bg-surface shadow-zf-card"
          aria-label="登录方式"
        >
          <div
            class="flex min-h-16 flex-wrap items-center justify-between gap-2 border-b border-border-light px-4 py-3"
          >
            <h2 class="flex items-center gap-2 text-base font-semibold text-primary">
              <span
                class="zf-hue-tile zf-hue--blue flex h-8 w-8 items-center justify-center rounded-zf-md"
                ><i-heroicons-key class="h-4 w-4" aria-hidden="true" /></span
              >登录方式
            </h2>
            <SsoCreateDropdown :templates="templateOptions" @select="openCreate" />
          </div>
          <SsoConfigSkeleton v-if="!loaded" />
          <SsoEmptyState
            v-else-if="!ssoConfigList.length"
            :templates="templateOptions"
            @select="openCreate"
          />
          <SsoConfigTable
            v-else
            :items="ssoConfigList"
            :sorting="sorting"
            :toggling-id="togglingId"
            :testing-id="testingId"
            @edit="openEdit"
            @test="startTest"
            @remove="(item) => removeItem(item)"
            @toggle="toggleEnabled"
            @reorder="handleReorder"
          />
        </section>
        <SsoLoginPreview :items="visibleProviders" :loading="!loaded" />
      </div>
    </AdminSettingLayout>

    <SsoCreateDialog
      v-model="createVisible"
      :provider="createProvider"
      :server-address="serverAddress"
      :creating="creating"
      @create="handleCreate"
    />

    <SsoEditDialog
      v-model="editVisible"
      :item="editingItem"
      :server-address="serverAddress"
      :saving="saving"
      @save="handleSave"
      @test="editingItem && startTest(editingItem)"
      @remove="editingItem && confirmRemove(editingItem)"
    />

    <SsoTestResultDialog
      v-model="testResultVisible"
      :loading="testResultLoading || !testItem"
      :item="testItem"
      :profile="testProfile"
      :saving="savingMapping"
      @save="handleSaveMapping"
      @retest="testItem && startTest(testItem)"
    />
  </div>
</template>

<script setup lang="ts">
import AdminNoticeBanner from '~/components/admin/shared/AdminNoticeBanner.vue'
import MessageBox from '~/components/messageBox/messageBox'
import useAdminConfigPage from '~/composables/admin/useAdminConfigPage'
import { loadSiteConfigReq } from '~/api/admin/admin-setting'
import { exchangeSsoTestReq, startSsoTestReq } from '~/api/admin/admin-sso'
import { baseSsoConfig } from '~/composables/admin/sso/baseSsoConfig'
import useSsoConfig from '~/composables/admin/sso/useSsoConfig'
import type { SsoConfigDraft, SsoConfigItem } from '~/composables/admin/sso/types'
import useGlobalConfigStore from '~/stores/global-config'
import SsoConfigSkeleton from './components/SsoConfigSkeleton.vue'
import SsoLoginPreview from './components/SsoLoginPreview.vue'
import SsoConfigTable from './components/SsoConfigTable.vue'
import SsoCreateDialog from './components/SsoCreateDialog.vue'
import SsoCreateDropdown from './components/SsoCreateDropdown.vue'
import SsoEditDialog from './components/SsoEditDialog.vue'
import SsoEmptyState from './components/SsoEmptyState.vue'
import SsoTestResultDialog from './components/SsoTestResultDialog.vue'
import { SSO_PROTOCOL_LABEL, SSO_TEMPLATE_ORDER, type SsoMappingKey } from './ssoMeta'
import type { SsoTemplateOption } from './types'
import CheckCircleIcon from '~icons/heroicons/check-circle'
import PlayIcon from '~icons/heroicons/play'

const toast = useToast()
const route = useRoute()
const globalConfigStore = useGlobalConfigStore()

const { configData: siteSetting } = useAdminConfigPage(loadSiteConfigReq, undefined, undefined, {
  cacheKey: 'admin-config-site',
})

const {
  ssoConfigList,
  loaded,
  saveItem,
  setEnabled,
  createSsoConfig,
  updateOrder,
  removeSsoConfig,
} = useSsoConfig()

const visibleProviders = computed(() =>
  ssoConfigList.value.filter((item) => item.enabled && item.identityConfigConfirmed !== false)
)

const serverAddress = computed(
  () => siteSetting.value?.forceBackendAddress || globalConfigStore.serverAddress
)

const templateOptions = computed<SsoTemplateOption[]>(() =>
  SSO_TEMPLATE_ORDER.map((provider) => {
    const template = baseSsoConfig[provider]
    return {
      provider,
      name: template.name,
      icon: template.icon,
      protocolLabel: SSO_PROTOCOL_LABEL[template.protocolType as SsoConfigItem['protocolType']],
      configured: ssoConfigList.value.some((item) => item.provider === provider),
    }
  })
)

const findItem = (id: number | string | null | undefined) =>
  id === null || id === undefined
    ? null
    : ssoConfigList.value.find((item) => String(item.id) === String(id)) || null

const createVisible = ref(false)
const createProvider = ref<string | null>(null)
const creating = ref(false)
const createdId = ref<number | string | null>(null)
const createdItem = computed(() => findItem(createdId.value))

const openCreate = (provider: string) => {
  createProvider.value = provider
  createVisible.value = true
}

const handleCreate = async (draft: SsoConfigDraft) => {
  creating.value = true
  try {
    createdId.value = await createSsoConfig(draft)
    createVisible.value = false
    toast.success('登录方式已创建')
  } finally {
    creating.value = false
  }
}

const editVisible = ref(false)
const editingId = ref<number | string | null>(null)
const editingItem = computed(() => findItem(editingId.value))
const saving = ref(false)

const openEdit = (item: SsoConfigItem) => {
  editingId.value = item.id
  editVisible.value = true
}

const handleSave = async (item: SsoConfigItem) => {
  saving.value = true
  try {
    await saveItem(item)
    editVisible.value = false
    toast.success('保存成功')
  } finally {
    saving.value = false
  }
}

const togglingId = ref<number | string | null>(null)

const toggleEnabled = async (item: SsoConfigItem, enabled: boolean) => {
  togglingId.value = item.id
  try {
    await setEnabled(item, enabled)
    toast.success(enabled ? `登录页已显示 ${item.name}` : `登录页不再显示 ${item.name}`)
  } finally {
    togglingId.value = null
  }
}

const sorting = ref(false)

const handleReorder = async (orderedItems: SsoConfigItem[]) => {
  sorting.value = true
  try {
    await updateOrder(orderedItems)
    toast.success('登录方式顺序已保存')
  } catch (_error) {
    toast.error('保存顺序失败，已恢复原顺序')
  } finally {
    sorting.value = false
  }
}

const removeItem = async (item: SsoConfigItem) => {
  if (item.id === null) return
  await removeSsoConfig(item.id)
  if (String(createdId.value) === String(item.id)) createdId.value = null
  toast.success('删除成功')
}

const confirmRemove = (item: SsoConfigItem) => {
  MessageBox.confirm(
    `删除后，登录页不再显示 ${item.name}，已绑定的外部账号也无法再用它登录。`,
    '删除登录方式',
    {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
      danger: true,
    }
  )
    .then(async () => {
      await removeItem(item)
      editVisible.value = false
    })
    .catch(() => undefined)
}

const testingId = ref<number | string | null>(null)

const startTest = async (item: SsoConfigItem) => {
  if (item.id === null || testingId.value !== null) return
  testingId.value = item.id
  try {
    const response = await startSsoTestReq(Number(item.id))
    window.location.assign(response.data)
  } catch (_error) {
    testingId.value = null
  }
}

const testResultVisible = ref(false)
const testResultLoading = ref(false)
const testConfigId = ref<number | string | null>(null)
const testProfile = ref<Record<string, unknown>>({})
const testItem = computed(() => findItem(testConfigId.value))
const savingMapping = ref(false)

type SsoTestExchangeResult = {
  identity?: { ssoConfigId?: number | string }
  resolvedProfile?: unknown
}

const loadTestResult = async () => {
  const code = route.query.testCode
  if (typeof code !== 'string' || !code) return
  window.history.replaceState({}, '', window.location.pathname)
  testResultVisible.value = true
  testResultLoading.value = true
  try {
    const response = await exchangeSsoTestReq(code)
    const result = response.data as SsoTestExchangeResult
    const profile = result.resolvedProfile
    testProfile.value =
      profile && typeof profile === 'object' ? (profile as Record<string, unknown>) : {}
    testConfigId.value = result.identity?.ssoConfigId ?? null
  } catch (_error) {
    testResultVisible.value = false
  } finally {
    testResultLoading.value = false
  }
}

onMounted(loadTestResult)

const handleSaveMapping = async (mapping: Record<SsoMappingKey, string>) => {
  const item = testItem.value
  if (!item) return
  savingMapping.value = true
  try {
    await saveItem({ ...item, ...mapping })
    testResultVisible.value = false
    toast.success('用户信息映射已保存')
  } finally {
    savingMapping.value = false
  }
}
</script>

<route lang="yaml">
meta:
  layout: admin
  name: 单点登录
</route>
