import axios, { type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { ElMessage } from 'element-plus'
import { getExtension } from '~/extensions/registry'
import { pinia } from '~/modules/pinia'
import useGlobalConfigStore from '~/stores/global-config'
import MessageBox from '~/components/messageBox/messageBox'
import { getToken, getTokenKey, clearToken } from '~/utils/auth'
import DOMPurify from 'dompurify'

declare module 'axios' {
  interface AxiosRequestConfig {
    containToken?: boolean
    responseIntercept?: boolean
    showDefaultMsg?: boolean
  }
}

const getGlobalConfigStore = () => useGlobalConfigStore(pinia)

const redirectToForceChangePassword = () => {
  if (window.location.pathname === '/force-change-password') {
    return
  }
  const redirect = window.location.pathname + window.location.search + window.location.hash
  window.location.href = '/force-change-password?redirect=' + encodeURIComponent(redirect)
}

const showInvalidLicenseNotice = (code: string) => {
  if (code !== '20003') return false
  const showNotice = getExtension('showInvalidLicenseNotice')
  if (!showNotice) return false
  void showNotice()
  return true
}

let forbiddenPromptOpen = false

const loginUrlWithCurrentRedirect = () =>
  '/login?redirect=' +
  encodeURIComponent(window.location.pathname + window.location.search + window.location.hash)

const instance = axios.create({
  timeout: 0,
  headers: {
    'Content-Type': 'application/json;charset=UTF-8;',
  },
})

instance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const globalConfigStore = getGlobalConfigStore()
    const token = getToken()
    config.baseURL = globalConfigStore.zfileConfig.baseUrl
    if (!config.url?.startsWith('http') || config.containToken === true) {
      token && (config.headers[getTokenKey()] = token)
      config.headers['axios-request'] = true
      config.headers['axios-from'] = globalConfigStore.serverAddress
    }

    // 后端 GET 缓存键包含发布版本，避免更新后复用旧响应。
    if ((config.method || 'get').toLowerCase() === 'get' && !config.url?.startsWith('http')) {
      config.params = { ...config.params, _v: constant.zfileVersion }
    }

    console.time(config.url)

    return config
  },
  (error: unknown) => Promise.reject(error)
)

instance.interceptors.response.use(
  (response: AxiosResponse<ApiResponse>) => {
    console.timeEnd(response.config.url)
    if (response.config.responseIntercept === false) {
      return response
    }

    if (response.data.code !== constant.responseCode.SUCCESS) {
      if (response.data.code === constant.responseCode.PASSWORD_EXPIRED) {
        redirectToForceChangePassword()
        return Promise.reject(response)
      }
      if (
        response.config.showDefaultMsg !== false &&
        !showInvalidLicenseNotice(response.data.code)
      ) {
        ElMessage({
          type: 'error',
          dangerouslyUseHTMLString: true,
          grouping: true,
          message: DOMPurify.sanitize(response.data.msg),
        })
      }

      return Promise.reject(response)
    }
    return response.data as unknown as AxiosResponse<ApiResponse>
  },
  (error: unknown) => {
    const err = error as {
      response?: AxiosResponse<ApiResponse<Record<string, string>>> & {
        config: AxiosResponse['config']
      }
    }
    if (err.response && err.response.status) {
      const responseDataCode = err.response.data.code

      if (responseDataCode === constant.responseCode.BAD_REQUEST) {
        const errorObj = err.response.data.data

        let message: string
        if (errorObj) {
          const keys = Object.keys(errorObj)

          if (keys.length > 1) {
            message = '非法参数！<br>'
            keys.forEach((key) => {
              message += `字段「${key}」：${errorObj[key]}<br>`
            })
          } else {
            message = errorObj[keys[0]]
          }
        } else {
          message = err.response.data.msg
        }

        if (err.response.config.showDefaultMsg !== false) {
          ElMessage({
            type: 'error',
            dangerouslyUseHTMLString: true,
            grouping: true,
            message: DOMPurify.sanitize(message),
          })
        }
        return Promise.reject(error)
      }

      if (responseDataCode === constant.responseCode.PASSWORD_EXPIRED) {
        redirectToForceChangePassword()
        return Promise.reject(error)
      }

      if (responseDataCode === constant.responseCode.UNAUTHORIZED) {
        clearToken()
        window.location.href = loginUrlWithCurrentRedirect()
        return Promise.reject(error)
      }

      if (responseDataCode === constant.responseCode.FORBIDDEN) {
        if (forbiddenPromptOpen) return Promise.reject(error)
        forbiddenPromptOpen = true
        MessageBox.confirm('您没有权限访问此资源，是否前往登录？', '需要登录', {
          confirmButtonText: '前往登录',
          cancelButtonText: '取消',
          type: 'warning',
        })
          .then(() => {
            window.location.href = loginUrlWithCurrentRedirect()
          })
          .catch(() => {})
          .finally(() => {
            forbiddenPromptOpen = false
          })
        return Promise.reject(error)
      }

      if (
        err.response.config.showDefaultMsg !== false &&
        !showInvalidLicenseNotice(responseDataCode)
      ) {
        if (responseDataCode) {
          if (responseDataCode.startsWith(constant.responseCode.PRO_CHECK_PREFIX)) {
            const safeMsg = DOMPurify.sanitize(err.response.data.msg)
            if (getToken()) {
              MessageBox.confirm(
                `授权校验异常，错误信息：<font color="red">${safeMsg}</font>，是否前往后台查看授权设置？`,
                '授权校验异常',
                {
                  confirmButtonText: '查看授权设置',
                  cancelButtonText: '取消',
                  dangerouslyUseHTMLString: true,
                  type: 'info',
                }
              )
                .then(() => {
                  window.location.href = '/admin/license'
                })
                .catch(() => {})
            } else {
              MessageBox.alert(
                `授权校验异常，错误信息：<font color="red">${safeMsg}</font>，请联系站点管理员处理。`,
                '授权校验异常',
                {
                  confirmButtonText: '知道了',
                  dangerouslyUseHTMLString: true,
                  type: 'info',
                }
              ).catch(() => {})
            }
          } else {
            ElMessage({
              type: 'error',
              grouping: true,
              message: err.response.data.msg,
            })
          }
        } else {
          let msg = '请求失败，请联系管理员'
          if (err.response.status === 403) {
            msg = err.response.data as unknown as string
          }
          ElMessage({
            type: 'error',
            grouping: true,
            message: msg,
          })
        }
      }
      return Promise.reject(error)
    }
    return Promise.reject(error)
  }
)

export default instance
