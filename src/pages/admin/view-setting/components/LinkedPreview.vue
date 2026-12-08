<template>
  <div ref="canvas" class="zf-linked-preview">
    <div
      ref="content"
      class="grid gap-5"
      @pointerover="hover"
      @pointerleave="hovered = ''"
      @focusin="focus"
      @focusout="focused = ''"
      @scroll.capture="schedule"
    >
      <slot :active-control="active" />
    </div>
    <svg
      class="zf-linked-preview__lines pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      aria-hidden="true"
    >
      <g v-for="line in lines" :key="line.key" :class="{ 'is-active': active === line.key }">
        <polyline v-if="line.points" :points="line.points" />
        <line v-else :x1="line.startX" :y1="line.startY" :x2="line.x" :y2="line.y" />
        <circle :cx="line.x" :cy="line.y" r="3" />
        <template v-if="line.branch && active === line.key">
          <polyline :points="line.branch.points" />
          <circle :cx="line.branch.x" :cy="line.branch.y" r="3" />
        </template>
        <rect
          v-if="active === line.key"
          :x="line.left"
          :y="line.top"
          :width="line.width"
          :height="line.height"
          rx="4"
        />
      </g>
    </svg>
  </div>
</template>
<script setup lang="ts">
import { useResizeObserver, useMutationObserver } from '@vueuse/core'
const canvas = useTemplateRef('canvas')
const content = useTemplateRef('content')
const hovered = ref('')
const focused = ref('')
const active = computed(() => hovered.value || focused.value)
const controlKey = (event: Event) =>
  (event.target as Element).closest<HTMLElement>('[data-preview-control]')?.dataset
    .previewControl ?? ''
const hover = (event: Event) => {
  hovered.value = controlKey(event)
}
const focus = (event: Event) => {
  focused.value = controlKey(event)
}
interface Connector {
  key: string
  startX: number
  startY: number
  x: number
  y: number
  left: number
  top: number
  width: number
  height: number
  points?: string
  branch?: {
    points: string
    x: number
    y: number
  }
}
const lines = ref<Connector[]>([])
let frame = 0
function alignedCenters(start: number, end: number, targetStart: number, targetEnd: number) {
  const middle = (start + end) / 2
  const overlapStart = Math.max(start, targetStart)
  const overlapEnd = Math.min(end, targetEnd)
  if (overlapStart > overlapEnd) return [middle, (targetStart + targetEnd) / 2] as const
  const shared = Math.max(overlapStart, Math.min(middle, overlapEnd))
  return [shared, shared] as const
}
function isVisibleTarget(el: Element) {
  const box = el.getBoundingClientRect()
  const viewport = el.closest('[data-preview-viewport]')?.getBoundingClientRect()
  return (
    box.width &&
    box.height &&
    (!viewport || (box.top >= viewport.top && box.bottom <= viewport.bottom))
  )
}
function measureFavoriteConnections(
  root: HTMLElement,
  origin: DOMRect,
  control: DOMRect,
  target: Element,
  anchor: DOMRect,
  line: Connector
) {
  const boundary = target.closest('[data-preview-branch-boundary]')?.getBoundingClientRect()
  if (!boundary) return
  const bendX = boundary.right + 6 - origin.left
  const fromRight = control.left > boundary.right + 6
  const sourceX = fromRight ? line.startX : control.right + 3 - origin.left
  const sourceY = fromRight ? line.startY : (control.top + control.bottom) / 2 - origin.top
  line.x = (anchor.left + anchor.right) / 2 - origin.left
  line.y = anchor.bottom + 3 - origin.top
  line.points = `${sourceX},${sourceY} ${line.x},${sourceY} ${line.x},${line.y}`
  if (active.value !== line.key) return

  const stars = Array.from(root.querySelectorAll(`[data-preview-branch="${line.key}"]`)).filter(
    isVisibleTarget
  )
  const star = stars.find((el) => el.hasAttribute('data-preview-branch-preferred')) ?? stars[0]
  if (!star) return
  const starBox = star.getBoundingClientRect()
  const x = (starBox.left + starBox.right) / 2 - origin.left
  const y = starBox.top - origin.top
  const rowTop = star.closest('[role="row"]')?.getBoundingClientRect().top ?? starBox.top
  const viewportTop = star.closest('[data-preview-viewport]')?.getBoundingClientRect().top ?? rowTop
  const turnY = Math.max(rowTop, viewportTop) - origin.top
  line.branch = {
    points: `${sourceX},${sourceY} ${bendX},${sourceY} ${bendX},${turnY} ${x},${turnY} ${x},${y}`,
    x,
    y,
  }
}
function measure() {
  const root = canvas.value
  if (!root) return
  const origin = root.getBoundingClientRect()
  const result: Connector[] = []
  for (const control of Array.from(root.querySelectorAll<HTMLElement>('[data-preview-control]'))) {
    const key = control.dataset.previewControl!
    const targets = root.querySelectorAll<HTMLElement>(`[data-preview-target~="${key}"]`)
    const visibleTarget = Array.from(targets).find(isVisibleTarget)
    const target =
      visibleTarget ?? root.querySelector<HTMLElement>(`[data-preview-fallback~="${key}"]`)
    if (!target) continue
    const box = control.getBoundingClientRect()
    const t = target.getBoundingClientRect()
    const beside = box.right <= t.left || box.left >= t.right
    const sourceLabel = control.querySelector<HTMLElement>('[data-preview-anchor]')
    const targetLabel = target.querySelector('[data-preview-anchor]')
    const anchorDirection = targetLabel?.getAttribute('data-preview-anchor')
    const targetLabelBox = targetLabel?.getBoundingClientRect()
    const sourceAnchor = sourceLabel?.getBoundingClientRect() ?? box
    const targetAnchor = targetLabelBox?.width && targetLabelBox.height ? targetLabelBox : t
    let startX: number, startY: number, x: number, y: number
    if (beside) {
      const fromLeft = box.right <= t.left
      const gap = 3
      startX = fromLeft ? sourceAnchor.right + gap : sourceAnchor.left - gap
      x = fromLeft ? targetAnchor.left - gap : targetAnchor.right + gap
      startY = (sourceAnchor.top + sourceAnchor.bottom) / 2
      if (
        anchorDirection === 'horizontal' &&
        startY >= targetAnchor.top &&
        startY <= targetAnchor.bottom
      ) {
        y = startY
      } else {
        y =
          targetAnchor !== t
            ? (targetAnchor.top + targetAnchor.bottom) / 2
            : alignedCenters(sourceAnchor.top, sourceAnchor.bottom, t.top, t.bottom)[1]
      }
    } else {
      const fromAbove = box.top < t.top
      startY = fromAbove ? box.bottom : box.top
      y = fromAbove ? targetAnchor.top : targetAnchor.bottom
      if (targetAnchor !== t) {
        ;[x, startX] = alignedCenters(targetAnchor.left, targetAnchor.right, box.left, box.right)
      } else {
        ;[startX, x] = alignedCenters(box.left, box.right, t.left, t.right)
      }
    }
    const line: Connector = {
      key,
      startX: startX - origin.left,
      startY: startY - origin.top,
      x: x - origin.left,
      y: y - origin.top,
      top: t.top - origin.top,
      left: t.left - origin.left,
      width: t.width,
      height: t.height,
    }
    if (anchorDirection === 'bottom') {
      measureFavoriteConnections(root, origin, box, target, targetAnchor, line)
    } else if (beside && anchorDirection === 'horizontal' && Math.abs(line.startY - line.y) > 1) {
      const bendX = (line.startX + line.x) / 2
      line.points = `${line.startX},${line.startY} ${bendX},${line.startY} ${bendX},${line.y} ${line.x},${line.y}`
    }
    result.push(line)
  }
  lines.value = result
}
function schedule() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(measure)
}
useResizeObserver(content, schedule)
useMutationObserver(content, schedule, {
  subtree: true,
  childList: true,
  characterData: true,
  attributes: true,
})
onMounted(schedule)
watch(active, schedule)
onScopeDispose(() => cancelAnimationFrame(frame))
</script>
<style scoped>
.zf-linked-preview {
  container-type: inline-size;
  @apply relative mx-auto w-full;
}
.zf-linked-preview:has(.zf-browse-preview-frame--tree-open) > .zf-linked-preview__lines {
  visibility: hidden;
}
.zf-linked-preview :deep([data-preview-control]) {
  @apply rounded-zf-md border border-border-dark bg-surface p-2.5;
  transition: border-color 0.16s ease;
}
.zf-linked-preview :deep([data-preview-control]:is(:hover, :focus-within)) {
  border-color: rgb(var(--zf-hue) / 0.7);
}
g {
  opacity: 0.46;
  transition: opacity 0.18s;
  color: rgb(var(--zf-hue-text));
}
g.is-active {
  opacity: 1;
}
line,
polyline,
rect {
  fill: none;
  stroke: currentColor;
  stroke-width: 1;
}
line,
polyline {
  stroke-dasharray: 5 3;
}
g.is-active :is(line, polyline) {
  stroke-width: 2;
  animation: trace 1s linear infinite;
}
circle {
  fill: currentColor;
}
rect {
  fill: rgb(var(--zf-hue) / 0.1);
}
@container (width < 52rem) {
  .zf-linked-preview__lines :is(polyline, line, circle) {
    display: none;
  }
}
@keyframes trace {
  to {
    stroke-dashoffset: -16;
  }
}
@media (prefers-reduced-motion: reduce) {
  g,
  g.is-active :is(line, polyline),
  .zf-linked-preview :deep([data-preview-control]) {
    animation: none;
    transition: none;
  }
}
</style>
