export function usePwaInstallRegistration() {
  if (typeof window === 'undefined') return

  import('virtual:pwa-register/vue')
    .then(({ useRegisterSW }) => {
      useRegisterSW({
        immediate: true,
        onRegisterError(error: unknown) {
          console.error('[PWA] Service Worker register error:', error)
        },
      })
    })
    .catch((error) => {
      console.error('[PWA] Failed to load app registration module:', error)
    })
}
