import NProgress from 'nprogress'
import { router } from './router'
import { prefersReducedMotion } from '~/utils/motion'

export default () => {
  router.beforeEach(() => {
    if (!prefersReducedMotion()) NProgress.start()
  })
  router.afterEach(() => {
    NProgress.done()
  })
  router.onError(() => {
    NProgress.done()
  })
}
