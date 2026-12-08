<template>
  <div ref="canvas" class="zf-admin-setting-pad zf-site-preview-links mx-auto w-full max-w-7xl">
    <div
      ref="content"
      class="zf-site-preview-links__content"
      @pointerover="hovered = controlKey($event.target)"
      @pointerleave="hovered = ''"
      @focusin="focused = controlKey($event.target)"
      @click.capture="hovered = controlKey($event.target)"
      @focusout="focused = controlKey($event.relatedTarget)"
      @load.capture="schedule"
    >
      <div v-if="$slots.above" class="zf-site-preview-links__above" data-site-preview-side="above">
        <slot name="above" />
      </div>
      <div ref="preview" class="zf-site-preview-links__preview">
        <slot name="preview" :active="active" />
      </div>
      <div
        ref="left"
        class="zf-site-preview-links__side zf-site-preview-links__side--left"
        data-site-preview-side="left"
      >
        <slot name="left" />
      </div>
      <div
        class="zf-site-preview-links__side zf-site-preview-links__side--right"
        data-site-preview-side="right"
      >
        <slot name="right" />
      </div>
      <div
        v-if="$slots.default"
        class="zf-site-preview-links__below"
        data-site-preview-side="below"
      >
        <slot />
      </div>
    </div>

    <svg
      v-if="lines.length"
      class="zf-site-preview-links__lines"
      :data-active="Boolean(active) || undefined"
      aria-hidden="true"
    >
      <g
        v-for="line in lines"
        :key="line.id"
        :class="{ 'is-active': active === line.control }"
        :data-site-preview-line="line.control"
      >
        <path :d="line.path" />
        <circle :cx="line.endX" :cy="line.endY" r="2.5" />
      </g>
    </svg>
  </div>
</template>

<script setup lang="ts">
import { useMutationObserver, useResizeObserver } from '@vueuse/core'

interface PreviewLine {
  id: string
  control: string
  path: string
  endX: number
  endY: number
}

const canvas = useTemplateRef('canvas')
const content = useTemplateRef('content')
const preview = useTemplateRef('preview')
const left = useTemplateRef('left')
const hovered = ref('')
const focused = ref('')
const active = computed(() => focused.value || hovered.value)
const lines = shallowRef<PreviewLine[]>([])
let frame = 0

const controlKey = (target: EventTarget | null) =>
  target instanceof Element
    ? (target.closest<HTMLElement>('[data-site-preview-control]')?.dataset.sitePreviewControl ?? '')
    : ''

const midpoint = (a: number, b: number) => (a + b) / 2

const connect = (
  side: string | undefined,
  source: DOMRect,
  target: DOMRect,
  previewBox: DOMRect,
  origin: DOMRect,
  centered: boolean,
  straight: boolean
) => {
  if (side === 'above' || side === 'below') {
    const fromAbove = side === 'above'
    const startX = midpoint(source.left, source.right) - origin.left
    const startY = (fromAbove ? source.bottom : source.top) - origin.top
    const inset = Math.min(target.width / 2, 10)
    const anchorX = centered
      ? midpoint(target.left, target.right)
      : Math.max(target.left + inset, Math.min(startX + origin.left, target.right - inset))
    const endX = anchorX - origin.left
    const endY = (fromAbove ? target.top - 2 : target.bottom + 2) - origin.top
    const bend = midpoint(startY, endY)
    return {
      path: `M ${startX} ${startY} C ${startX} ${bend}, ${endX} ${bend}, ${endX} ${endY}`,
      endX,
      endY,
    }
  }

  const fromLeft = side === 'left'
  const startX = (fromLeft ? source.right : source.left) - origin.left
  const endX = (fromLeft ? target.left - 2 : target.right + 2) - origin.left
  const startY = midpoint(source.top, source.bottom) - origin.top
  const endY = midpoint(target.top, target.bottom) - origin.top
  const bend = midpoint(startX, (fromLeft ? previewBox.left : previewBox.right) - origin.left)
  return {
    path: straight
      ? `M ${startX} ${endY} H ${endX}`
      : `M ${startX} ${startY} C ${bend} ${startY}, ${bend} ${endY}, ${endX} ${endY}`,
    endX,
    endY,
  }
}

const measure = () => {
  const root = canvas.value
  const place = preview.value
  if (!root || !place || !left.value) return

  const previewBox = place.getBoundingClientRect()
  if (left.value.getBoundingClientRect().right >= previewBox.left || !left.value.clientWidth) {
    lines.value = []
    return
  }

  const origin = root.getBoundingClientRect()
  const controls = Array.from(root.querySelectorAll<HTMLElement>('[data-site-preview-control]'))
  const targets = Array.from(place.querySelectorAll<HTMLElement>('[data-site-preview-target]'))
  const nextLines: PreviewLine[] = []
  for (const control of controls) {
    const key = control.dataset.sitePreviewControl
    if (!key) continue
    const source = control.getBoundingClientRect()
    const straight = control.dataset.sitePreviewAlign === 'horizontal'
    const side = control.closest<HTMLElement>('[data-site-preview-side]')?.dataset.sitePreviewSide
    for (const [index, target] of targets.entries()) {
      if (!target.dataset.sitePreviewTarget?.split(' ').includes(key)) continue
      const box = target.getBoundingClientRect()
      if (!box.width || !box.height) continue
      const centered = target.dataset.sitePreviewAnchor === 'center'
      if (straight) {
        const previous = parseFloat(control.style.getPropertyValue('--zf-site-preview-shift')) || 0
        const shift = previous + midpoint(box.top, box.bottom) - midpoint(source.top, source.bottom)
        control.style.setProperty('--zf-site-preview-shift', `${shift}px`)
      }
      nextLines.push({
        id: key + '-' + index,
        control: key,
        ...connect(side, source, box, previewBox, origin, centered, straight),
      })
    }
  }
  lines.value = nextLines
}

const schedule = () => {
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    measure()
  })
}

useResizeObserver([content, preview], schedule)
useMutationObserver(content, schedule, {
  subtree: true,
  childList: true,
  characterData: true,
  attributes: true,
  attributeFilter: ['data-site-preview-target'],
})
watch(active, schedule)
onMounted(schedule)
onScopeDispose(() => cancelAnimationFrame(frame))
</script>

<style scoped>
.zf-site-preview-links {
  container-type: inline-size;
  @apply relative py-4;
}

.zf-site-preview-links__content,
.zf-site-preview-links__side,
.zf-site-preview-links__above {
  @apply grid min-w-0 gap-3;
}

.zf-site-preview-links__side:empty {
  display: none;
}

.zf-site-preview-links__preview,
.zf-site-preview-links__below {
  @apply min-w-0;
}

.zf-site-preview-links__content :deep([data-site-preview-control]) {
  @apply min-w-0 rounded-zf-md border border-border bg-surface px-2.5 py-1.5 transition-colors;
}

.zf-site-preview-links__content :deep(.zf-site-preview-fields) {
  --zf-site-preview-label-width: 4.5rem;
}

.zf-site-preview-links__content :deep(.zf-site-preview-field) {
  display: grid;
  grid-template-columns: minmax(var(--zf-site-preview-label-width, 0px), max-content) minmax(0, 1fr);
  align-items: center;
  column-gap: 0.5rem;
}

.zf-site-preview-links__content :deep(.zf-site-preview-segment .el-segmented__item) {
  @apply px-1.5;
}

.zf-site-preview-links__content :deep(.zf-site-preview-field > [role='alert']) {
  grid-column: 1 / -1;
}

.zf-site-preview-links__content :deep([data-site-preview-control]:is(:hover, :focus-within)) {
  @apply border-zp/40;
}

.zf-site-preview-links__lines {
  @apply pointer-events-none absolute inset-0 h-full w-full overflow-visible text-zp;
}

.zf-site-preview-links__lines g {
  opacity: 0.4;
}

.zf-site-preview-links__lines path {
  fill: none;
  stroke: currentColor;
  stroke-width: 1;
  stroke-dasharray: 5 3;
}

.zf-site-preview-links__lines circle {
  fill: currentColor;
}

.zf-site-preview-links__lines[data-active] g:not(.is-active) {
  opacity: 0.2;
}

.zf-site-preview-links__lines g.is-active {
  opacity: 1;
}

.zf-site-preview-links__lines g.is-active path {
  stroke-width: 1.7;
}

@container (min-width: 34rem) {
  .zf-site-preview-links__content {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-areas: 'above above' 'preview preview' 'left right' 'below below';
    align-items: start;
  }

  .zf-site-preview-links__content:not(:has(> [data-site-preview-side='above'])) {
    grid-template-areas: 'preview preview' 'left right';
  }

  .zf-site-preview-links__above {
    grid-area: above;
    @apply mx-auto w-full max-w-xl;
  }

  .zf-site-preview-links__preview {
    grid-area: preview;
  }

  .zf-site-preview-links__side--left {
    grid-area: left;
  }

  .zf-site-preview-links__side--right {
    grid-area: right;
  }

  .zf-site-preview-links__below {
    grid-area: below;
  }
}

@container (min-width: 52rem) {
  .zf-site-preview-links__content {
    grid-template-columns: minmax(15.5rem, 1fr) minmax(0, 2.5fr) minmax(15.5rem, 1fr);
    grid-template-areas: 'above above above' 'left preview right' 'below below below';
    @apply items-start gap-x-5 gap-y-6;
  }

  .zf-site-preview-links__content:not(:has(> [data-site-preview-side='above'])) {
    grid-template-areas: 'left preview right';
    align-items: center;
  }

  .zf-site-preview-links__side:empty {
    display: grid;
  }

  .zf-site-preview-links__content :deep([data-site-preview-align='horizontal']) {
    transform: translateY(var(--zf-site-preview-shift, 0px));
  }
}
</style>
