import type { App } from 'vue'
import { vCount } from '~/directives/v-count'

export default (app: App) => {
  app.directive('count', vCount)
}
