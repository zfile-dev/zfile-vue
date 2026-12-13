<template>
  <AuthSplitLayout :hero-title="'初始化 ZFile'">
    <template #rightHeader>
      <AuthHeading title="系统初始化" />
    </template>

    <el-form
      ref="installFormRef"
      :rules="formRules"
      :model="formData"
      class="space-y-6"
      size="large"
      @submit.prevent="submitForm"
    >
      <div class="space-y-5">
        <el-form-item prop="siteName">
          <div class="group relative w-full">
            <label class="zf-field-label" for="install-site-name">站点名称</label>
            <el-input
              id="install-site-name"
              ref="siteNameInputRef"
              v-model="formData.siteName"
              placeholder="例如：我的个人网盘"
            />
          </div>
        </el-form-item>

        <el-form-item prop="username">
          <div class="group relative w-full">
            <label class="zf-field-label" for="install-username">管理员账号</label>
            <el-input
              id="install-username"
              v-model.trim="formData.username"
              placeholder="设置您的管理员账号"
            />
          </div>
        </el-form-item>

        <el-form-item prop="password">
          <div class="group relative w-full">
            <label class="zf-field-label" for="install-password">管理员密码</label>
            <el-input
              id="install-password"
              v-model.trim="formData.password"
              type="password"
              show-password
              placeholder="设置您的管理员密码"
            />
          </div>
        </el-form-item>
      </div>

      <el-button native-type="submit" :loading="loading" class="zf-btn-hero" type="primary">
        开始安装
      </el-button>
    </el-form>
  </AuthSplitLayout>
</template>

<script setup lang="ts">
import { focusInvalidInput, useInputAutofocus } from '~/composables/useInputAutofocus'
import type { InputInstance } from 'element-plus'
import AuthHeading from '~/components/auth/AuthHeading.vue'
import { installReq, installStatusReq } from '~/api/home/install'
import MessageBox from '~/components/messageBox/messageBox'

let router = useRouter()

let formData = reactive({
  siteName: '',
  username: '',
  password: '',
})

let formRules = ref({
  siteName: [{ required: true, message: '请输入站点名称', trigger: ['change', 'blur'] }],
  username: [
    {
      required: true,
      message: '请输入管理员账号',
      trigger: ['change', 'blur'],
    },
  ],
  password: [
    {
      required: true,
      message: '请输入管理员密码',
      trigger: ['change', 'blur'],
    },
  ],
})

let loading = ref(false)
let installFormRef = ref()
const siteNameInputRef = ref<InputInstance>()

const submitForm = async () => {
  await installFormRef.value.validate((checked: boolean) => {
    if (checked) {
      loading.value = true
      installReq(formData)
        .then(() => {
          MessageBox.confirm('系统初始化成功，请前往登录。', '初始化完成', {
            confirmButtonText: '前往登录',
            showCancelButton: false,
            showCloseButton: false,
            closeOnClickModal: false,
            closeOnPressEscape: true,
            type: 'success',
          })
            .then(() => {
              router.push('/login')
            })
            .catch((error) => {
              if (error !== 'cancel' && error !== 'close')
                console.error('关闭初始化结果提示失败', error)
            })
        })
        .finally(() => {
          loading.value = false
        })
    } else {
      void focusInvalidInput(installFormRef.value)
    }
  })
}

const focusFirstInput = useInputAutofocus(() => siteNameInputRef.value)
onMounted(focusFirstInput)

onBeforeMount(() => {
  installStatusReq().then((response) => {
    if (response.data) {
      router.push('/')
    }
  })
})
</script>
