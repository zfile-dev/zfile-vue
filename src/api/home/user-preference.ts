import { checkLoginReq } from '~/api/home/user'
import { resolveDemoMode } from '~/api/home/site-config'
import { readDemoValue, writeDemoValue } from '~/utils/demo-site'
import { getToken } from '~/utils/auth'
import axios from '~/http/request'

export const DIALOG_FULLSCREEN_KEY = 'zfile-dialog-fullscreen'

async function demoFullscreenKey() {
  const { data } = await checkLoginReq()
  if (!data.isLogin || !data.username) throw new Error('读取弹窗全屏偏好需要登录')
  return `preferences:${encodeURIComponent(data.username)}:${DIALOG_FULLSCREEN_KEY}`
}

export type UserPreferenceValue = unknown
export type UserPreferenceMap = Record<string, UserPreferenceValue>

export const listUserPreferencesReq = async (): Promise<ApiResponse<UserPreferenceMap>> => {
  if (await resolveDemoMode()) {
    const data = readDemoValue<UserPreferenceMap>('preferences', {})
    const fullscreen = readDemoValue<boolean | null>(await demoFullscreenKey(), null)
    if (fullscreen !== null) data[DIALOG_FULLSCREEN_KEY] = fullscreen
    return { code: '0', msg: '', data }
  }
  return axios({
    url: '/user/preference/list',
    method: 'get',
    config: {
      showDefaultMsg: false,
    },
  })
}

export const batchSaveUserPreferencesReq = async (
  preferences: UserPreferenceMap
): Promise<ApiResponse<void>> => {
  const token = getToken()
  const demo = await resolveDemoMode()
  if (!token || token !== getToken()) return { code: '0', msg: '', data: undefined }
  if (demo) {
    const { [DIALOG_FULLSCREEN_KEY]: fullscreen, ...other } = preferences
    if (typeof fullscreen === 'boolean') {
      const key = await demoFullscreenKey()
      if (token !== getToken()) return { code: '0', msg: '', data: undefined }
      writeDemoValue(key, fullscreen)
    }
    if (Object.keys(other).length) {
      writeDemoValue('preferences', {
        ...readDemoValue<UserPreferenceMap>('preferences', {}),
        ...other,
      })
    }
    return { code: '0', msg: '', data: undefined }
  }
  return axios({
    url: '/user/preference/batch',
    method: 'post',
    data: {
      preferences,
    },
    config: {
      showDefaultMsg: false,
    },
  })
}
