import type { App } from 'vue'
import { createPinia } from 'pinia'

export const pinia = createPinia()

export const installPinia = (app: App) => {
  if (app.config.globalProperties.$pinia === pinia) {
    return
  }
  app.use(pinia)
}

export default installPinia
