import { getDefaultSections } from '~/composables/admin/dashboard/useDashboardSort'

const getExpectedSections = () => getDefaultSections().map((section) => section.id)

const loadedSections = reactive(new Set<string>())

function markSectionLoaded(id: string) {
  loadedSections.add(id)
}

function markAllSectionsLoaded() {
  getExpectedSections().forEach((id) => loadedSections.add(id))
}

export default function useDashboardFirstLoad() {
  const expectedSections = getExpectedSections()
  const firstLoading = computed(() => expectedSections.some((id) => !loadedSections.has(id)))
  return { firstLoading, markSectionLoaded, markAllSectionsLoaded }
}
