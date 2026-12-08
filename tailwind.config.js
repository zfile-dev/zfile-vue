const withOpacity =
  (baseColor, formatColor) =>
  ({ opacityVariable, opacityValue }) =>
    opacityVariable || opacityValue === undefined ? baseColor : formatColor(opacityValue)

const withZfOpacity = (baseVariable, rgbVariable) =>
  withOpacity(
    `var(${baseVariable})`,
    (opacityValue) => `rgb(var(${rgbVariable}) / ${opacityValue})`
  )

const withElementOpacity = (colorName) =>
  withOpacity(
    `var(--el-color-${colorName})`,
    (opacityValue) => `rgba(var(--el-color-${colorName}-rgb), ${opacityValue})`
  )

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      borderRadius: {
        'zf-sm': 'var(--zf-radius-sm)',
        'zf-md': 'var(--zf-radius-md)',
        'zf-lg': 'var(--zf-radius-lg)',
        'zf-xl': 'var(--zf-radius-xl)',
        'zf-2xl': 'var(--zf-radius-2xl)',
      },
      boxShadow: {
        'zf-card': 'var(--zf-shadow-card)',
        'zf-card-hover': 'var(--zf-shadow-card-hover)',
        'zf-popover': 'var(--zf-shadow-popover)',
        'zf-modal': 'var(--zf-shadow-modal)',
        'zf-frame': 'var(--zf-shadow-frame)',
      },
      fontSize: {
        '3xs': ['0.625rem', { lineHeight: '0.875rem' }],
      },
      scale: {
        98: '0.98',
      },
      zIndex: {
        modal: '2000',
        'modal-top': '2005',
        'modal-stack': '2100',
        popover: '2010',
      },
      screens: {
        '3xl': '1920px',
      },
      colors: {
        'zfile-sidebar': 'var(--zfile-sidebar-bg)',
        'zfile-sidebar-primary': 'var(--zfile-sidebar-text-primary)',
        'zfile-sidebar-secondary': 'var(--zfile-sidebar-text-secondary)',
        'zfile-sidebar-muted': 'var(--zfile-sidebar-text-muted)',

        page: withZfOpacity('--el-bg-color-page', '--zf-page-rgb'),
        surface: withZfOpacity('--el-bg-color', '--zf-surface-rgb'),
        overlay: 'var(--el-bg-color-overlay)',

        primary: 'var(--el-text-color-primary)',
        regular: 'var(--el-text-color-regular)',
        secondary: 'var(--el-text-color-secondary)',
        placeholder: 'var(--el-text-color-placeholder)',

        success: withElementOpacity('success'),
        'success-soft': 'var(--el-color-success-light-9)',
        warning: withElementOpacity('warning'),
        'warning-soft': 'var(--el-color-warning-light-9)',
        danger: withElementOpacity('danger'),
        'danger-soft': 'var(--el-color-danger-light-9)',
        info: withElementOpacity('info'),
        'info-soft': 'var(--el-color-info-light-9)',

        border: {
          DEFAULT: withZfOpacity('--el-border-color', '--zf-border-rgb'),
          light: 'var(--el-border-color-light)',
          lighter: 'var(--el-border-color-lighter)',
          'extra-light': 'var(--el-border-color-extra-light)',
          dark: 'var(--el-border-color-dark)',
        },

        'zf-hover': 'var(--zf-hover-bg)',
        'zf-tile': 'var(--zf-tile-bg)',
        'zf-edge': 'var(--zf-card-edge)',
        'zf-pro-from': 'var(--zf-pro-badge-from)',
        'zf-pro-to': 'var(--zf-pro-badge-to)',
        'zf-pro-ink': 'var(--zf-pro-badge-ink)',
        'zf-pro-ring': 'var(--zf-pro-badge-ring)',
        'zf-pro-locked': 'var(--zf-pro-badge-locked)',
        'zf-pro-locked-ring': 'var(--zf-pro-badge-locked-ring)',
        'zf-theme-sun': 'var(--zf-theme-sun)',
        'zf-favorite': 'var(--zf-favorite)',
        'zf-favorite-hover': 'var(--zf-favorite-hover)',

        zp: 'rgb(var(--zfile-primary-rgb) / <alpha-value>)',
        'zp-dark': 'rgb(var(--zfile-primary-dark-rgb) / <alpha-value>)',
      },
      textColor: {
        'on-zp': 'var(--el-color-white)',
        zp: 'rgb(var(--zf-text-zp-rgb) / <alpha-value>)',
        success: 'rgb(var(--zf-text-success-rgb) / <alpha-value>)',
        warning: 'rgb(var(--zf-text-warning-rgb) / <alpha-value>)',
        danger: 'rgb(var(--zf-text-danger-rgb) / <alpha-value>)',
      },
    },
  },
}
