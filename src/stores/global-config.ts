import { defineStore } from 'pinia'
import { isMobile, stripTrailingSlash } from '../utils'
import { FormProps } from 'element-plus/es/components/form/src/form'
import { galleryPreviewDefaults } from '~/utils/gallery-settings'

type ElementSize = '' | 'default' | 'small' | 'large'
type ElementLabelPosition = 'left' | 'right' | 'top'

type AdminSearchConfig = {
  size: ElementSize
  spanSize: number
  labelPosition?: ElementLabelPosition
}

type AdminTableConfig = {
  size: ElementSize
  pager: {
    size: ElementSize
    background: boolean
    layout: string
    pagerCount: number
  }
}

const normalizeElementSize = (size: unknown, fallback: ElementSize = 'default'): ElementSize => {
  if (size === '' || size === 'default' || size === 'small' || size === 'large') {
    return size
  }
  if (size === 'mini') {
    return 'small'
  }
  return fallback
}

const normalizeLabelPosition = (position: unknown): ElementLabelPosition | undefined => {
  if (position === 'left' || position === 'right' || position === 'top') {
    return position
  }
  return undefined
}

const useGlobalConfigStore = defineStore('globalConfigStore', {
  state: () => {
    return {
      zfileConfig: {
        baseUrl: '',
        env: '' as string | undefined,
        router: {
          mode: 'history',
        },
        skeleton: {
          enable: true,
          show: 'first',
          size: 20,
          delayMs: 200,
          minDurationMs: 400,
          showAfterFirst: true,
          showBasicLoading: false,
        },
        animation: {
          fileList: {
            enable: true,
            mode: 'light',
            durationMs: 140,
            maxAnimatedItems: 20,
          },
        },
        breadcrumbSpacing: 8,
        gallery: {
          ...galleryPreviewDefaults,
          mobileColumn: 5,
          column: 3,
          columnSpacing: 50,
          rowSpacing: 10,
          showInfo: true,
          showInfoMode: 'hover',
          roundedBorder: true,
          showBackTop: true,
          showNonImageFile: false,
          cropLongImage: true,
        },
        imagePreview: {
          mode: 'full',
          gallery: true,
          enableDownload: true,
          enableFullscreen: true,
          enableKeyboard: true,
          showThumbnails: true,
          preloadAdjacent: 1,
        },
        officePreview: {} as Record<string, unknown>,
        admin: {
          form: {
            mobile: {
              size: 'default',
              labelWidth: '120px',
              labelPosition: 'left',
            },
            pc: {
              size: 'mini',
              labelWidth: '120px',
              labelPosition: 'left',
            },
          },
          search: {
            mobile: {
              size: 'mini',
              spanSize: 16,
            },
            pc: {
              size: 'mini',
              spanSize: 8,
            },
          },
          table: {
            mobile: {
              size: 'default',
              pager: {
                size: 'small',
                background: true,
                layout: 'prev, pager, next',
                pagerCount: 5,
              },
            },
            pc: {
              size: 'default',
              pager: {
                size: 'default',
                background: true,
                layout: 'total, sizes, prev, pager, next, jumper',
                pagerCount: 5,
              },
            },
          },
        },
      },
    }
  },
  actions: {
    updateZfileConfig(val: typeof this.zfileConfig) {
      this.zfileConfig = val
    },
  },
  getters: {
    serverAddress(): string {
      return stripTrailingSlash(this.zfileConfig.baseUrl || window.location.origin)
    },
    frontAddress() {
      return window.location.origin
    },
    adminForm(): FormProps {
      return isMobile.value
        ? (this.zfileConfig.admin.form.mobile as FormProps)
        : (this.zfileConfig.admin.form.pc as FormProps)
    },
    adminSearch(): AdminSearchConfig {
      const rawConfig = isMobile.value
        ? this.zfileConfig.admin.search.mobile
        : this.zfileConfig.admin.search.pc
      return {
        size: normalizeElementSize(rawConfig.size, 'default'),
        spanSize: Number(rawConfig.spanSize) || 8,
        labelPosition: normalizeLabelPosition(
          (rawConfig as { labelPosition?: unknown })?.labelPosition
        ),
      }
    },
    adminTable(): AdminTableConfig {
      const rawConfig = isMobile.value
        ? this.zfileConfig.admin.table.mobile
        : this.zfileConfig.admin.table.pc
      return {
        size: normalizeElementSize(rawConfig.size, 'default'),
        pager: {
          size: normalizeElementSize(rawConfig.pager?.size, 'default'),
          background: rawConfig.pager?.background === true,
          layout:
            typeof rawConfig.pager?.layout === 'string'
              ? rawConfig.pager.layout
              : 'total, sizes, prev, pager, next, jumper',
          pagerCount: Number(rawConfig.pager?.pagerCount) || 5,
        },
      }
    },
  },
})

export default useGlobalConfigStore
