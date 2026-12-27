<template>
  <div class="zf-cors">
    <el-button type="primary" @click="openDrawer('add', null)">新增配置</el-button>
    <el-tooltip
      content="检测到当前跨域配置异常，可能会影响在线预览、上传等功能，请点击添加推荐配置"
      placement="top"
    >
      <el-button v-show="!isRecommendConfig" type="success" @click="addRecommendConfig"
        >添加推荐配置</el-button
      >
    </el-tooltip>
    <el-table :data="corsConfig" width="100%">
      <template #empty>
        <ZEmptyState illustration="rule" label="尚未配置跨域规则" compact />
      </template>
      <el-table-column
        prop="allowedOrigins"
        label="允许来源"
        show-overflow-tooltip
      ></el-table-column>
      <el-table-column
        prop="allowedMethods"
        label="允许方法"
        show-overflow-tooltip
      ></el-table-column>
      <el-table-column
        prop="allowedHeaders"
        label="允许 Headers"
        show-overflow-tooltip
      ></el-table-column>
      <el-table-column
        prop="exposeHeaders"
        label="暴露 Headers"
        show-overflow-tooltip
      ></el-table-column>
      <el-table-column
        prop="maxAgeSeconds"
        width="110"
        label="缓存时间（秒）"
        show-overflow-tooltip
      ></el-table-column>
      <el-table-column label="操作" align="right" width="148">
        <template #default="{ row }">
          <div class="zf-admin-row-actions gap-1">
            <button
              type="button"
              class="zf-btn-action zf-admin-row-action zf-admin-row-action--primary"
              aria-label="编辑跨域配置"
              @click="openDrawer('edit', row)"
            >
              <PencilSquareIcon aria-hidden="true" />编辑
            </button>
            <el-popconfirm
              title="确定删除该跨域配置？"
              confirm-button-text="删除"
              confirm-button-type="danger"
              cancel-button-text="取消"
              @confirm="deleteConfig(row)"
            >
              <template #reference>
                <button
                  type="button"
                  class="zf-btn-action zf-admin-row-action zf-admin-row-action--danger"
                  aria-label="删除跨域配置"
                >
                  <TrashIcon aria-hidden="true" />删除
                </button>
              </template>
            </el-popconfirm>
          </div>
        </template>
      </el-table-column>
    </el-table>

    <ZDrawer
      v-model="drawerVisible"
      :form-data="form"
      class="zf-cors__drawer"
      append-to-body
      title="跨域规则配置"
      size="md"
      :destroy-on-close="true"
      @opened="focusFirstInput"
    >
      <template #header>
        <div class="flex min-w-0 items-baseline gap-2">
          <span class="zf-drawer__title-text">跨域规则配置</span>
          <a
            target="_blank"
            class="link shrink-0 text-xs"
            href="https://docs.aws.amazon.com/zh_cn/AmazonS3/latest/userguide/ManageCorsUsing.html"
          >
            参考文档
          </a>
        </div>
      </template>
      <el-form
        ref="corsFormRef"
        :model="form"
        label-position="top"
        status-icon
        class="zf-dialog-form"
        :rules="rules"
      >
        <el-form-item label="来源" prop="allowedOriginsStr">
          <el-input
            ref="originsInputRef"
            v-model="form.allowedOriginsStr"
            type="textarea"
            placeholder="请输入允许来源，如 https://xxx.com 或 http://192.168.0.1"
            :autosize="{ minRows: 3, maxRows: 6 }"
          />
          <div class="el-form-item-tips">
            <ul class="ml-4 list-disc">
              <li>
                来源可以设置多个，每行一个，每行最多能有一个通配符 *，每行首尾不要有空格，末尾不要加
                /
              </li>
              <li>
                如果通过多个地址或域名访问
                ZFile（例如同时使用内网和公网地址），都需要在此配置，否则可能影响上传、下载和预览。新增访问地址后请同步更新。更详细的配置请参考存储源官方文档。
              </li>
              <li>
                当前环境推荐配置：
                <span class="select-all">{{ currentOrigin }}</span>
              </li>
            </ul>
          </div>
        </el-form-item>
        <el-form-item label="允许方法" prop="allowedMethods">
          <el-checkbox-group v-model="form.allowedMethods">
            <el-checkbox v-for="method in allowMethods" :key="method" :value="method">
              {{ method }}
            </el-checkbox>
          </el-checkbox-group>
          <div class="el-form-item-tips">
            ZFile 需要用 GET 和 PUT 方法，其他方法请根据需求添加。
          </div>
        </el-form-item>
        <el-form-item label="允许 Headers" prop="allowedHeadersStr">
          <el-input
            v-model="form.allowedHeadersStr"
            type="textarea"
            placeholder="请输入允许 Headers"
            :autosize="{ minRows: 3, maxRows: 6 }"
          />
          <div class="el-form-item-tips">
            允许 Headers 可以设置多个，每行一个，每行最多能有一个通配符 *。
            <br />
            ZFile 需要使用
            <span class="select-all">content-type</span>，其他的根据需求添加。
          </div>
        </el-form-item>
        <el-form-item label="暴露 Headers" prop="exposeHeadersStr">
          <el-input
            v-model="form.exposeHeadersStr"
            type="textarea"
            placeholder="请输入暴露 Headers"
            :autosize="{ minRows: 3, maxRows: 6 }"
          />
          <div class="el-form-item-tips">
            暴露 Headers 可以设置多个，每行一个，不允许出现通配符 *，ZFile 一般无需设置。
          </div>
        </el-form-item>
        <el-form-item label="缓存时间（秒）" prop="maxAgeSeconds">
          <el-input-number
            v-model="form.maxAgeSeconds"
            :min="0"
            label="缓存时间（秒）"
            :step="1"
            step-strictly
          ></el-input-number>
          <div class="el-form-item-tips">
            浏览器缓存预检（OPTIONS）响应的时长，期间不再重复发送预检请求。
          </div>
        </el-form-item>
      </el-form>
      <template #footer="{ close }">
        <el-button @click="close">取消</el-button>
        <el-button type="primary" @click="saveConfig">保存设置</el-button>
      </template>
    </ZDrawer>
  </div>
</template>

<script setup lang="ts">
import { ElTableColumn as TableColumn } from 'element-plus'
import type { InputInstance } from 'element-plus'
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import ZDrawer from '~/components/common/dialog/ZDrawer.vue'
import ZEmptyState from '~/components/ZEmptyState.vue'
import { ref } from 'vue'
import type { PropType } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'

import PencilSquareIcon from '~icons/heroicons/pencil-square'
import TrashIcon from '~icons/heroicons/trash'

interface CorsConfigItem {
  id?: number
  allowedOrigins: string[]
  allowedMethods: string[]
  allowedHeaders: string[]
  exposeHeaders: string[]
  maxAgeSeconds: number
}

interface CorsConfigForm {
  id?: number
  allowedOrigins?: string[] | string
  allowedHeaders?: string[] | string
  exposeHeaders?: string[] | string
  allowedMethods: string[]
  maxAgeSeconds: number
  allowedOriginsStr: string
  allowedHeadersStr: string
  exposeHeadersStr: string
}

const props = defineProps({
  modelValue: {
    type: Object as PropType<CorsConfigItem[]>,
    required: true,
  },
})

const emit = defineEmits(['update:modelValue'])
const updateCorsConfig = (newConfig: CorsConfigItem[]) => {
  emit('update:modelValue', newConfig)
}

watch(
  () => props.modelValue,
  (newVal) => {
    corsConfig.value = newVal
  }
)

const corsConfig = ref(props.modelValue || [])

corsConfig.value.forEach((config, index) => {
  if (!config.id) {
    config.id = Date.now() + index
  }
  if (!config.allowedOrigins) {
    config.allowedOrigins = []
  }
  if (!config.allowedMethods) {
    config.allowedMethods = []
  }
  if (!config.allowedHeaders) {
    config.allowedHeaders = []
  }
  if (!config.exposeHeaders) {
    config.exposeHeaders = []
  }
  if (!config.maxAgeSeconds) {
    config.maxAgeSeconds = 0
  }
})

const originsInputRef = ref<InputInstance>()
const focusFirstInput = useInputAutofocus(
  () => originsInputRef.value,
  () => drawerVisible.value
)

const drawerVisible = ref(false)

const form = ref<CorsConfigForm>({
  allowedOrigins: '',
  allowedMethods: ['GET', 'PUT'],
  allowedHeaders: '',
  exposeHeaders: '',
  maxAgeSeconds: 0,
  allowedOriginsStr: '',
  allowedHeadersStr: '',
  exposeHeadersStr: '',
})

const allowMethods = ['GET', 'POST', 'PUT', 'DELETE', 'HEAD']

function openDrawer(action: string, data: CorsConfigItem | null) {
  if (action === 'edit' && data) {
    form.value = {
      ...data,
      allowedOriginsStr: data.allowedOrigins.join('\n').trim(),
      allowedHeadersStr: data.allowedHeaders ? data.allowedHeaders.join('\n').trim() : '',
      exposeHeadersStr: data.exposeHeaders ? data.exposeHeaders.join('\n').trim() : '',
    }
  } else {
    form.value = {
      allowedOriginsStr: '',
      allowedMethods: ['GET', 'PUT'],
      allowedHeadersStr: 'content-type',
      exposeHeadersStr: '',
      maxAgeSeconds: 0,
    }
  }
  drawerVisible.value = true
}

function saveConfig() {
  corsFormRef.value?.validate((checked) => {
    if (checked) {
      const newConfig: CorsConfigItem = {
        ...form.value,
        allowedOrigins: form.value.allowedOriginsStr.split('\n').filter((x) => x.trim()),
        allowedHeaders: form.value.allowedHeadersStr.split('\n').filter((x) => x.trim()),
        exposeHeaders: form.value.exposeHeadersStr.split('\n').filter((x) => x.trim()),
      }
      if (newConfig.id) {
        const index = corsConfig.value.findIndex((config) => config.id === newConfig.id)
        corsConfig.value[index] = newConfig
      } else {
        corsConfig.value.push({ ...newConfig, id: Date.now() })
      }
      drawerVisible.value = false
      updateCorsConfig(corsConfig.value)
    }
  })
}

function deleteConfig(config: CorsConfigItem) {
  corsConfig.value = corsConfig.value.filter((item) => item !== config)
  updateCorsConfig(corsConfig.value)
}

const corsFormRef = ref<FormInstance>()

const rules: FormRules = {
  allowedOriginsStr: [{ required: true, message: '请输入允许来源', trigger: 'blur' }],
  allowedMethods: [
    {
      type: 'array',
      required: true,
      message: '请选择允许方法',
      trigger: 'change',
    },
  ],
}

const currentOrigin = window.location.origin

const isRecommendConfig = computed(() => {
  return corsConfig.value.some((config) => {
    return (
      config.allowedOrigins.includes(currentOrigin) &&
      config.allowedMethods.includes('GET') &&
      config.allowedMethods.includes('PUT')
    )
  })
})

const addRecommendConfig = () => {
  if (!isRecommendConfig.value) {
    corsConfig.value.push({
      id: Date.now(),
      allowedOrigins: [currentOrigin],
      allowedMethods: ['GET', 'PUT'],
      allowedHeaders: ['content-type'],
      exposeHeaders: [],
      maxAgeSeconds: 0,
    })
    updateCorsConfig(corsConfig.value)
  }
}

const ElTableColumn = TableColumn<CorsConfigItem>
</script>

<style>
.zf-cors {
  @apply w-full;
}

.zf-cors__drawer .el-form-item-tips {
  @apply text-xs;
}
</style>
