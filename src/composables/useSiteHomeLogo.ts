import useDarks from '~/composables/useDarks'
import zfileHorizontalLogo from '~/assets/icons/zfile-horizontal.svg'
import zfileHorizontalDarkLogo from '~/assets/icons/zfile-horizontal-dark.svg'

export default function useSiteHomeLogo(logo: () => string | null | undefined) {
  const { isDark } = useDarks()
  return computed(() => {
    const customLogo = logo()
    if (customLogo) return customLogo
    return isDark.value ? zfileHorizontalDarkLogo : zfileHorizontalLogo
  })
}
