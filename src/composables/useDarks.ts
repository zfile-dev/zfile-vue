import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'

export type ColorMode = 'auto' | 'light' | 'dark'

const COLOR_MODE_STORAGE_KEY = 'vueuse-color-scheme'
const colorMode = useStorage<ColorMode>(COLOR_MODE_STORAGE_KEY, 'auto')
const displayedMode = useColorMode({
  storageRef: shallowRef(colorMode.value),
  emitAuto: true,
  modes: { dark: 'dark', light: '' },
})
const isDark = computed(() => displayedMode.state.value === 'dark')

function applyViewTransition(
  mutate: () => void,
  keyframes: PropertyIndexedKeyframes,
  duration: number
) {
  if (
    document.visibilityState !== 'visible' ||
    typeof document.startViewTransition !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    mutate()
    return
  }

  const transition = document.startViewTransition(async () => {
    mutate()
    await nextTick()
  })

  transition.ready.then(
    () => {
      document.documentElement.animate(keyframes, {
        duration,
        easing: 'ease-in-out',
        pseudoElement: '::view-transition-new(root)',
      })
    },
    () => {}
  )
}

watch(colorMode, (mode) => {
  if (mode === displayedMode.value) return
  const targetMode = mode === 'auto' ? displayedMode.system.value : mode
  if (targetMode === displayedMode.state.value) {
    displayedMode.value = mode
    return
  }
  applyViewTransition(
    () => {
      displayedMode.value = colorMode.value
    },
    { opacity: [0, 1] },
    200
  )
})
registerUserPreference({ key: COLOR_MODE_STORAGE_KEY, ref: colorMode, preferLocal: true })

function setColorMode(mode: ColorMode, event?: MouseEvent) {
  if (colorMode.value === mode) return
  const x = event?.clientX ?? innerWidth / 2
  const y = event?.clientY ?? innerHeight / 2
  const endRadius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  applyViewTransition(
    () => {
      displayedMode.value = mode
      colorMode.value = mode
    },
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`] },
    400
  )
}

function toggleDark(event?: MouseEvent) {
  setColorMode(isDark.value ? 'light' : 'dark', event)
}

function toggleDarkTransition(event: MouseEvent) {
  toggleDark(event)
}

const COLOR_MODE_CYCLE: ColorMode[] = ['light', 'dark', 'auto']

function cycleColorMode(event?: MouseEvent) {
  const idx = COLOR_MODE_CYCLE.indexOf(colorMode.value as ColorMode)
  const next = COLOR_MODE_CYCLE[(idx + 1) % COLOR_MODE_CYCLE.length]
  setColorMode(next, event)
}

export default () => ({
  isDark,
  colorMode,
  setColorMode,
  toggleDark,
  toggleDarkTransition,
  cycleColorMode,
})
