<template>
  <svg
    class="zf-share-flight"
    viewBox="0 0 360 212"
    fill="none"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient :id="id + '-paper'" x1=".15" y1="0" x2=".75" y2="1">
        <stop stop-color="var(--paper)" />
        <stop offset="1" stop-color="var(--ice)" />
      </linearGradient>
      <linearGradient :id="id + '-crease'" x1=".5" y1=".18" x2=".5" y2="1">
        <stop stop-color="var(--sky)" />
        <stop offset="1" stop-color="var(--fold)" />
      </linearGradient>
      <linearGradient :id="id + '-blue'" x1="0" y1="0" x2="1" y2=".6">
        <stop stop-color="var(--light)" />
        <stop offset="1" stop-color="var(--blue)" />
      </linearGradient>
    </defs>
    <ellipse v-bind="frame.shadow" cy="189" ry="5" fill="var(--base)" />
    <path
      v-for="(part, i) in frame.trail"
      :key="i"
      :d="part.d"
      stroke="var(--edge)"
      :stroke-width="part.width"
      :opacity="part.opacity"
    />
    <g :transform="frame.transform" stroke="var(--edge)" :stroke-width="frame.lineWidth">
      <g :opacity="frame.sideOpacity" :fill="paper">
        <polygon v-for="(flap, i) in frame.flaps" :key="i" :points="flap.sidePoints" />
      </g>
      <polygon :points="frame.paper" :fill="paper" :opacity="frame.paperOpacity" />
      <g :opacity="frame.panelOpacity">
        <polygon :points="frame.keel" :fill="blue" stroke="var(--deep)" />
        <polygon :points="frame.leftWing" :fill="paper" />
        <polygon :points="frame.valley" :fill="crease" />
        <polygon :points="frame.rightWing" :fill="paper" />
        <path :d="frame.rib" :opacity="frame.ribOpacity" stroke="var(--deep)" />
      </g>
      <rect x="-54" y="-65" width="108" height="130" rx="9" :fill="paper" :opacity="frame.reveal" />
      <g :opacity="frame.detailOpacity">
        <path d="M-32 -21h65m-65 12h43" stroke="var(--line)" stroke-width="4.5" />
        <path
          transform="translate(0 23) rotate(-28)"
          d="M-5-10h-8a10 10 0 0 0 0 20h8M5 10h8a10 10 0 0 0 0-20H5M-8 0H8"
          stroke="var(--deep)"
          stroke-width="3.6"
        />
      </g>
      <g :opacity="frame.cornerOpacity">
        <g v-for="(flap, i) in frame.flaps" :key="i">
          <path :d="flap.cornerPath" :fill="flap.folded ? crease : paper" />
          <path
            :d="flap.seam"
            stroke-dasharray="3 5"
            stroke-width="1.25"
            :opacity="flap.seamOpacity"
          />
        </g>
      </g>
      <path
        d="M-32 -37H-9"
        stroke="var(--deep)"
        stroke-width="5"
        stroke-dasharray="24"
        :stroke-dashoffset="frame.inkOffset"
        :opacity="frame.inkOpacity"
      />
      <circle
        :cx="frame.dotX"
        :cy="frame.dotY"
        :r="3.9 + frame.beat * 1.5"
        fill="var(--gold)"
        stroke="none"
      />
      <circle
        :cx="frame.dotX"
        :cy="frame.dotY"
        :r="6 + frame.beat * 5"
        stroke="var(--gold)"
        :opacity="frame.beat * 0.6"
      />
    </g>
    <path
      d="M0-9Q1-1 8 0Q1 1 0 9Q-1 1-8 0Q-1-1 0-9"
      fill="var(--gold)"
      :transform="frame.spark"
      :opacity="frame.sparkOpacity"
    />
    <path
      d="M-82-13l-18 0M-82 0l-25 0M-82 13l-14 0"
      stroke="var(--edge)"
      stroke-width="2.15"
      :transform="frame.speedLines"
      :opacity="frame.speedOpacity"
    />
  </svg>
</template>

<script setup lang="ts">
import { useDocumentVisibility, usePreferredReducedMotion, useRafFn } from '@vueuse/core'
import { shareFlightFrame } from './shareFlight'

const id = useId()
const paper = `url(#${id}-paper)`
const crease = `url(#${id}-crease)`
const blue = `url(#${id}-blue)`

const motion = usePreferredReducedMotion()
const visibility = useDocumentVisibility()
const frame = shallowRef(shareFlightFrame(0))
let elapsed = 0
let lastPulse = -Infinity

const { pause, resume } = useRafFn(
  ({ delta }) => {
    elapsed += Math.min(delta, 64) / 1000
    frame.value = shareFlightFrame(elapsed, elapsed - lastPulse)
  },
  { immediate: false, fpsLimit: 60 }
)

watchEffect(() => {
  if (motion.value === 'reduce') {
    pause()
    elapsed = 0
    lastPulse = -Infinity
    frame.value = shareFlightFrame(0)
  } else if (visibility.value === 'visible') {
    resume()
  } else {
    pause()
  }
})

function pulse() {
  if (motion.value !== 'reduce') lastPulse = elapsed
}

defineExpose({ pulse })
</script>

<style scoped>
.zf-share-flight {
  --paper: #fff;
  --edge: #74adf5;
  --deep: #3b82ef;
  --fold: #d8ebff;
  --ice: #f4f9ff;
  --line: #a5cbf9;
  --sky: #bfdfff;
  --blue: #2d76ee;
  --gold: #ffbd36;
  --base: #eaf3ff;
  --light: #80c3ff;
  width: clamp(264px, 40svh, 338px);
  max-width: 100%;
  margin: 0 auto 1rem;
  display: block;
}
:global(html.dark .zf-share-flight) {
  --paper: #22334e;
  --edge: #77b1f6;
  --deep: #75afff;
  --fold: #335a88;
  --ice: #263e5e;
  --line: #43699c;
  --sky: #3e689a;
  --blue: #619eff;
  --gold: #ffca57;
  --base: #213450;
}
@media (max-width: 700px) {
  .zf-share-flight {
    width: min(275px, 85vw);
  }
}
</style>
