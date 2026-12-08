// Element Plus 亮暗样式必须保持 unlayered，避免 vendor 拆包后亮色规则覆盖暗色变量。
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import './styles/main.scss'
import './styles/tailwind/index.scss'

import App from './App.vue'
import axios from 'axios'
import { usePwaInstallRegistration } from '~/composables/usePwaInstallRegistration'
import { startUserPreferenceSync } from '~/composables/user-preference/useUserPreferenceSync'
import { installPinia } from '~/modules/pinia'
import { installTouchTooltipGuard } from '~/utils/touch-tooltip-guard'
import useGlobalConfigStore from '~/stores/global-config'

const app = createApp(App)
installPinia(app)
installTouchTooltipGuard()

const globalConfigStore = useGlobalConfigStore()

import { version } from '../package.json'
console.log(
  '\n %c ZFile ' +
    version +
    ' %c https://github.com/zfile-dev/zfile \n' +
    '%c build ' +
    __FRONT_BUILD_TIME__ +
    ' · ' +
    __FRONT_GIT_SHA__ +
    ' \n\n',
  'background: #35495e; padding: 1px; border-radius: 3px 0 0 3px; color: #fff',
  'background: #fadfa3; padding: 1px; border-radius: 0 3px 3px 0; color: #fff',
  'color: #888'
)

app.mount('#app')

usePwaInstallRegistration()

axios
  .get('/zfile.config.json')
  .then((res) => {
    globalConfigStore.updateZfileConfig(res.data)
  })
  .finally(() => {
    // 偏好同步必须等待 baseUrl 落库；配置加载失败时按同源地址启动。
    startUserPreferenceSync()
  })
