<template>
  <div
    class="zf-auth-visual pointer-events-none absolute inset-0 select-none overflow-hidden"
    aria-hidden="true"
  >
    <div class="zf-auth-visual__backdrop"></div>
    <div class="zf-auth-visual__grid"></div>
    <div class="zf-auth-visual__glow"></div>

    <div class="zf-auth-visual__stage">
      <div class="zf-auth-visual__anchor">
        <div class="zf-auth-visual__guide">
          <span class="zf-auth-visual__tick zf-auth-visual__tick--tl"></span>
          <span class="zf-auth-visual__tick zf-auth-visual__tick--tr"></span>
          <span class="zf-auth-visual__tick zf-auth-visual__tick--bl"></span>
          <span class="zf-auth-visual__tick zf-auth-visual__tick--br"></span>
        </div>

        <div class="zf-auth-visual__shell">
          <div class="zf-auth-visual__sheen"></div>
          <div class="zf-auth-visual__app">
            <div class="zf-auth-visual__global">
              <div class="zf-auth-visual__identity">
                <span class="zf-auth-visual__logo"></span>
                <span class="zf-auth-visual__vdiv"></span>
                <span class="zf-auth-visual__storage-pill">
                  <span
                    class="zf-auth-visual__bar zf-auth-visual__bar--hi h-[3.5px] w-[34px]"
                  ></span>
                  <span
                    class="zf-auth-visual__bar zf-auth-visual__bar--soft h-[3px] w-[5px]"
                  ></span>
                </span>
              </div>
              <div class="zf-auth-visual__search-pill">
                <i-lucide-search class="zf-auth-visual__search-ico" />
                <span class="zf-auth-visual__bar zf-auth-visual__bar--faint w-[48px]"></span>
              </div>
              <div class="zf-auth-visual__right-tools">
                <span class="zf-auth-visual__mini-btn"></span>
                <span class="zf-auth-visual__avatar"></span>
              </div>
            </div>

            <div class="zf-auth-visual__context">
              <div class="zf-auth-visual__crumb">
                <span
                  class="zf-auth-visual__bar zf-auth-visual__bar--mid h-[3.5px] w-[18px]"
                ></span>
                <span class="zf-auth-visual__crumb-sep">/</span>
                <span
                  class="zf-auth-visual__bar zf-auth-visual__bar--mid h-[3.5px] w-[28px]"
                ></span>
                <span class="zf-auth-visual__crumb-sep">/</span>
                <span class="zf-auth-visual__bar zf-auth-visual__bar--hi h-[3.5px] w-[36px]"></span>
              </div>
              <div class="zf-auth-visual__actions">
                <span class="zf-auth-visual__act-pill zf-auth-visual__act-pill--wide"></span>
                <span class="zf-auth-visual__act-pill"></span>
                <span class="zf-auth-visual__act-pill"></span>
              </div>
            </div>

            <div class="zf-auth-visual__workspace">
              <div class="zf-auth-visual__tree">
                <div class="zf-auth-visual__tree-head">
                  <span
                    class="zf-auth-visual__bar zf-auth-visual__bar--mid h-[3.5px] w-[34px]"
                  ></span>
                  <span
                    class="zf-auth-visual__bar zf-auth-visual__bar--faint h-[3.5px] w-[10px]"
                  ></span>
                </div>
                <div class="zf-auth-visual__tree-node">
                  <FolderIcon class="zf-auth-visual__tree-ico" />
                  <span
                    class="zf-auth-visual__bar zf-auth-visual__bar--mid h-[3.5px] w-[44px]"
                  ></span>
                </div>
                <div
                  class="zf-auth-visual__tree-node zf-auth-visual__tree-node--sub zf-auth-visual__tree-node--active"
                >
                  <FolderIcon class="zf-auth-visual__tree-ico" />
                  <span
                    class="zf-auth-visual__bar zf-auth-visual__bar--hi h-[3.5px] w-[38px]"
                  ></span>
                </div>
                <div class="zf-auth-visual__tree-node zf-auth-visual__tree-node--sub">
                  <FolderIcon class="zf-auth-visual__tree-ico" />
                  <span
                    class="zf-auth-visual__bar zf-auth-visual__bar--soft h-[3.5px] w-[32px]"
                  ></span>
                </div>
                <div class="zf-auth-visual__tree-node">
                  <FolderIcon class="zf-auth-visual__tree-ico" />
                  <span
                    class="zf-auth-visual__bar zf-auth-visual__bar--soft h-[3.5px] w-[40px]"
                  ></span>
                </div>
                <div class="zf-auth-visual__tree-node">
                  <FolderIcon class="zf-auth-visual__tree-ico" />
                  <span
                    class="zf-auth-visual__bar zf-auth-visual__bar--faint h-[3.5px] w-[34px]"
                  ></span>
                </div>
              </div>

              <div class="zf-auth-visual__table">
                <div class="zf-auth-visual__thead">
                  <span class="zf-auth-visual__bar zf-auth-visual__bar--soft w-[32px]"></span>
                  <div class="zf-auth-visual__thead-right">
                    <span class="zf-auth-visual__bar zf-auth-visual__bar--faint w-[22px]"></span>
                    <span class="zf-auth-visual__bar zf-auth-visual__bar--faint w-[32px]"></span>
                  </div>
                </div>

                <div class="zf-auth-visual__rows">
                  <div class="zf-auth-visual__row zf-auth-visual__row--active">
                    <div class="zf-auth-visual__row-left">
                      <span class="zf-auth-visual__row-ico">
                        <FolderIcon class="zf-auth-visual__row-svg" />
                      </span>
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--hi w-[56%]"></span>
                    </div>
                    <div class="zf-auth-visual__row-meta">
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--soft w-[18px]"></span>
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--faint w-[30px]"></span>
                    </div>
                  </div>

                  <div class="zf-auth-visual__row">
                    <div class="zf-auth-visual__row-left">
                      <span class="zf-auth-visual__row-ico">
                        <i-lucide-image class="zf-auth-visual__row-svg" />
                      </span>
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--mid w-[68%]"></span>
                    </div>
                    <div class="zf-auth-visual__row-meta">
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--soft w-[22px]"></span>
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--faint w-[30px]"></span>
                    </div>
                  </div>

                  <div class="zf-auth-visual__row">
                    <div class="zf-auth-visual__row-left">
                      <span class="zf-auth-visual__row-ico">
                        <i-lucide-square-play class="zf-auth-visual__row-svg" />
                      </span>
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--mid w-[50%]"></span>
                    </div>
                    <div class="zf-auth-visual__row-meta">
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--soft w-[24px]"></span>
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--faint w-[30px]"></span>
                    </div>
                  </div>

                  <div class="zf-auth-visual__row">
                    <div class="zf-auth-visual__row-left">
                      <span class="zf-auth-visual__row-ico">
                        <i-lucide-code-xml class="zf-auth-visual__row-svg" />
                      </span>
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--mid w-[74%]"></span>
                    </div>
                    <div class="zf-auth-visual__row-meta">
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--faint w-[20px]"></span>
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--faint w-[30px]"></span>
                    </div>
                  </div>

                  <div class="zf-auth-visual__row">
                    <div class="zf-auth-visual__row-left">
                      <span class="zf-auth-visual__row-ico">
                        <i-lucide-archive class="zf-auth-visual__row-svg" />
                      </span>
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--mid w-[60%]"></span>
                    </div>
                    <div class="zf-auth-visual__row-meta">
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--faint w-[24px]"></span>
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--faint w-[30px]"></span>
                    </div>
                  </div>

                  <div class="zf-auth-visual__row">
                    <div class="zf-auth-visual__row-left">
                      <span class="zf-auth-visual__row-ico">
                        <i-lucide-music class="zf-auth-visual__row-svg" />
                      </span>
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--soft w-[46%]"></span>
                    </div>
                    <div class="zf-auth-visual__row-meta">
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--faint w-[20px]"></span>
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--faint w-[30px]"></span>
                    </div>
                  </div>

                  <div class="zf-auth-visual__row">
                    <div class="zf-auth-visual__row-left">
                      <span class="zf-auth-visual__row-ico">
                        <i-lucide-file-text class="zf-auth-visual__row-svg" />
                      </span>
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--soft w-[64%]"></span>
                    </div>
                    <div class="zf-auth-visual__row-meta">
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--faint w-[20px]"></span>
                      <span class="zf-auth-visual__bar zf-auth-visual__bar--faint w-[30px]"></span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="zf-auth-visual__veil"></div>
    <div class="zf-auth-visual__grain"></div>
  </div>
</template>

<script setup lang="ts">
import OriginalFolderIcon from '~icons/custom/file-type-folder'
import OutlineFolderIcon from '~icons/lucide/folder'

const props = defineProps<{ originalFolder?: boolean }>()
const FolderIcon = computed(() => (props.originalFolder ? OriginalFolderIcon : OutlineFolderIcon))
</script>

<style scoped>
.zf-auth-visual {
  --zf-av-bg-top: #2f87f5;
  --zf-av-bg-mid: #3a96ff;
  --zf-av-bg-bot: #1f6feb;
  --zf-av-grid: rgb(255 255 255 / 0.11);
  --zf-av-grid-major: rgb(255 255 255 / 0.24);
  --zf-av-glow-a: rgb(147 197 253 / 0.36);
  --zf-av-glow-b: rgb(255 211 102 / 0.12);
  --zf-av-fade-bot: #1f6feb;

  --zf-av-surface-1: rgb(255 255 255 / 0.12);
  --zf-av-surface-2: rgb(255 255 255 / 0.19);
  --zf-av-surface-3: rgb(255 255 255 / 0.26);
  --zf-av-surface-dim: rgb(15 44 106 / 0.11);
  --zf-av-border: rgb(255 255 255 / 0.22);
  --zf-av-border-soft: rgb(255 255 255 / 0.12);
  --zf-av-border-hi: rgb(255 255 255 / 0.4);
  --zf-av-shadow: 0 18px 40px -18px rgb(15 36 84 / 0.3);

  --zf-av-ink-hi: rgb(255 255 255 / 0.72);
  --zf-av-ink-mid: rgb(255 255 255 / 0.42);
  --zf-av-ink-soft: rgb(255 255 255 / 0.2);
  --zf-av-ink-faint: rgb(255 255 255 / 0.1);
  --zf-av-tile-fill: rgb(255 255 255 / 0.16);
  --zf-av-tile-active-fill: rgb(255 255 255 / 0.26);
  --zf-av-accent: rgb(255 255 255 / 0.85);
  --zf-av-sheen: rgb(255 255 255 / 0.085);
}

:global(html.dark .zf-auth-visual) {
  --zf-av-bg-top: #101012;
  --zf-av-bg-mid: #111113;
  --zf-av-bg-bot: #0e0e10;
  --zf-av-grid: rgb(255 255 255 / 0.044);
  --zf-av-grid-major: rgb(255 255 255 / 0.11);
  --zf-av-glow-a: rgb(255 255 255 / 0.038);
  --zf-av-glow-b: rgb(111 158 248 / 0.05);
  --zf-av-fade-bot: #0e0e10;

  --zf-av-surface-1: rgb(24 24 27 / 0.86);
  --zf-av-surface-2: rgb(31 31 35 / 0.88);
  --zf-av-surface-3: rgb(40 40 46 / 0.82);
  --zf-av-surface-dim: rgb(16 16 18 / 0.78);
  --zf-av-border: rgb(255 255 255 / 0.085);
  --zf-av-border-soft: rgb(255 255 255 / 0.05);
  --zf-av-border-hi: rgb(255 255 255 / 0.15);
  --zf-av-shadow: 0 22px 48px -18px rgb(0 0 0 / 0.72);

  --zf-av-ink-hi: rgb(231 231 234 / 0.66);
  --zf-av-ink-mid: rgb(180 180 186 / 0.36);
  --zf-av-ink-soft: rgb(160 160 168 / 0.17);
  --zf-av-ink-faint: rgb(160 160 168 / 0.085);
  --zf-av-tile-fill: rgb(255 255 255 / 0.06);
  --zf-av-tile-active-fill: rgb(111 158 248 / 0.15);
  --zf-av-accent: rgb(111 158 248 / 0.85);
  --zf-av-sheen: rgb(255 255 255 / 0.036);
}

.zf-auth-visual__backdrop {
  position: absolute;
  inset: 0;
  z-index: 1;
  background: linear-gradient(
    160deg,
    var(--zf-av-bg-top) 0%,
    var(--zf-av-bg-mid) 52%,
    var(--zf-av-bg-bot) 100%
  );
}

.zf-auth-visual__grid {
  position: absolute;
  inset: 0;
  z-index: 2;
  background-image:
    linear-gradient(to right, var(--zf-av-grid) 1px, transparent 1px),
    linear-gradient(to bottom, var(--zf-av-grid) 1px, transparent 1px);
  background-size: 32px 32px;
  -webkit-mask-image: radial-gradient(ellipse 92% 76% at 50% 62%, #000 30%, transparent 96%);
  mask-image: radial-gradient(ellipse 92% 76% at 50% 62%, #000 30%, transparent 96%);
}

.zf-auth-visual__glow {
  position: absolute;
  inset: -40px;
  z-index: 3;
  background:
    radial-gradient(430px 330px at 50% 65%, var(--zf-av-glow-a), transparent 72%),
    radial-gradient(240px 200px at 66% 52%, var(--zf-av-glow-b), transparent 70%);
}

.zf-auth-visual__stage {
  position: absolute;
  inset: 0;
  z-index: 8;
}

.zf-auth-visual__anchor {
  position: absolute;
  left: 50%;
  top: 66%;
  width: 372px;
  height: 332px;
  transform: translate(-50%, -50%);
  perspective: 1100px;
  opacity: 0.76;
  transition: opacity 0.4s ease;
}

@media (min-width: 1280px) {
  .zf-auth-visual__anchor {
    width: 406px;
    height: 344px;
  }
}

:global(.auth-split-sidebar:hover .zf-auth-visual__anchor) {
  opacity: 0.9;
}

.zf-auth-visual__guide {
  position: absolute;
  inset: -15px;
  border-radius: 22px;
  border: 1px dashed var(--zf-av-border-soft);
  opacity: 0.6;
}

.zf-auth-visual__tick {
  position: absolute;
  width: 8px;
  height: 8px;
}

.zf-auth-visual__tick::before,
.zf-auth-visual__tick::after {
  content: '';
  position: absolute;
  background: var(--zf-av-grid-major);
  opacity: 0.7;
}

.zf-auth-visual__tick::before {
  top: 3.5px;
  left: 0;
  width: 8px;
  height: 1px;
}

.zf-auth-visual__tick::after {
  top: 0;
  left: 3.5px;
  width: 1px;
  height: 8px;
}

.zf-auth-visual__tick--tl {
  top: -4px;
  left: -4px;
}

.zf-auth-visual__tick--tr {
  top: -4px;
  right: -4px;
}

.zf-auth-visual__tick--bl {
  bottom: -4px;
  left: -4px;
}

.zf-auth-visual__tick--br {
  bottom: -4px;
  right: -4px;
}

.zf-auth-visual__shell {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: 16px;
  background: var(--zf-av-surface-1);
  border: 1px solid var(--zf-av-border);
  box-shadow:
    inset 0 1px 0 var(--zf-av-border-hi),
    var(--zf-av-shadow);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  transform: rotate(-2.4deg);
  transition: transform 0.48s cubic-bezier(0.22, 1, 0.36, 1);
}

:global(.auth-split-sidebar:hover .zf-auth-visual__shell) {
  transform: rotate(-1.1deg);
}

.zf-auth-visual__sheen {
  position: absolute;
  inset: 0;
  z-index: 6;
  overflow: hidden;
  border-radius: inherit;
}

.zf-auth-visual__sheen::after {
  content: '';
  position: absolute;
  top: -40%;
  left: -75%;
  width: 38%;
  height: 180%;
  background: linear-gradient(105deg, transparent 0%, var(--zf-av-sheen) 50%, transparent 100%);
  transform: skewX(-20deg);
  animation: zf-auth-visual-sheen 12.5s cubic-bezier(0.22, 1, 0.36, 1) infinite;
}

@keyframes zf-auth-visual-sheen {
  0%,
  74% {
    transform: translateX(0) skewX(-20deg);
    opacity: 0;
  }
  82% {
    opacity: 1;
  }
  96%,
  100% {
    transform: translateX(440%) skewX(-20deg);
    opacity: 0;
  }
}

.zf-auth-visual__app {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
}

.zf-auth-visual__global {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 36px;
  padding: 0 13px;
  border-bottom: 1px solid var(--zf-av-border-soft);
}

.zf-auth-visual__identity {
  display: flex;
  align-items: center;
  gap: 6px;
}

.zf-auth-visual__logo {
  width: 15px;
  height: 15px;
  border-radius: 4px;
  background: var(--zf-av-tile-active-fill);
  border: 1px solid var(--zf-av-border-soft);
}

.zf-auth-visual__vdiv {
  width: 1px;
  height: 10px;
  background: var(--zf-av-border-soft);
}

.zf-auth-visual__storage-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 19px;
  padding: 0 7px;
  border-radius: 5px;
  background: var(--zf-av-surface-2);
  border: 1px solid var(--zf-av-border-soft);
}

.zf-auth-visual__search-pill {
  display: flex;
  align-items: center;
  gap: 5px;
  width: 92px;
  height: 20px;
  padding: 0 7px;
  border-radius: 6px;
  background: var(--zf-av-surface-dim);
  border: 1px solid var(--zf-av-border-soft);
}

.zf-auth-visual__search-ico {
  width: 10px;
  height: 10px;
  flex-shrink: 0;
  color: var(--zf-av-ink-soft);
}

.zf-auth-visual__right-tools {
  display: flex;
  align-items: center;
  gap: 5px;
}

.zf-auth-visual__mini-btn {
  width: 16px;
  height: 16px;
  border-radius: 5px;
  background: var(--zf-av-surface-dim);
  border: 1px solid var(--zf-av-border-soft);
}

.zf-auth-visual__avatar {
  width: 16px;
  height: 16px;
  border-radius: 999px;
  background: var(--zf-av-surface-3);
}

.zf-auth-visual__context {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 30px;
  padding: 0 13px;
  border-bottom: 1px solid var(--zf-av-border-soft);
  background: var(--zf-av-surface-dim);
}

.zf-auth-visual__crumb {
  display: flex;
  align-items: center;
  gap: 5px;
}

.zf-auth-visual__crumb-sep {
  font-size: 9px;
  line-height: 1;
  color: var(--zf-av-ink-soft);
}

.zf-auth-visual__actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.zf-auth-visual__act-pill {
  width: 16px;
  height: 16px;
  border-radius: 4px;
  background: var(--zf-av-surface-2);
  border: 1px solid var(--zf-av-border-soft);
}

.zf-auth-visual__act-pill--wide {
  width: 32px;
}

.zf-auth-visual__workspace {
  display: flex;
  flex: 1;
  min-height: 0;
}

.zf-auth-visual__tree {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: 6px;
  width: 96px;
  padding: 10px 8px;
  border-right: 1px solid var(--zf-av-border-soft);
  background: var(--zf-av-surface-dim);
}

@media (min-width: 1280px) {
  .zf-auth-visual__tree {
    width: 104px;
  }
}

.zf-auth-visual__tree-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 4px 6px;
  border-bottom: 1px solid var(--zf-av-border-soft);
}

.zf-auth-visual__tree-node {
  position: relative;
  display: flex;
  align-items: center;
  gap: 5px;
  height: 21px;
  padding: 0 6px;
  border-radius: 5px;
}

.zf-auth-visual__tree-node--sub {
  padding-left: 16px;
}

.zf-auth-visual__tree-node--sub::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 9px;
  width: 1px;
  background: var(--zf-av-border-soft);
}

.zf-auth-visual__tree-node--active {
  background: var(--zf-av-surface-3);
}

.zf-auth-visual__tree-node--active::after {
  content: '';
  position: absolute;
  top: 4px;
  bottom: 4px;
  left: 0;
  width: 2px;
  border-radius: 0 2px 2px 0;
  background: var(--zf-av-accent);
}

.zf-auth-visual__tree-ico {
  width: 11px;
  height: 11px;
  flex-shrink: 0;
  color: var(--zf-av-ink-mid);
}

.zf-auth-visual__tree-node--active .zf-auth-visual__tree-ico {
  color: var(--zf-av-accent);
}

.zf-auth-visual__table {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  padding: 8px 11px 10px;
}

.zf-auth-visual__thead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 7px 5px;
  border-bottom: 1px solid var(--zf-av-border-soft);
}

.zf-auth-visual__thead-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.zf-auth-visual__rows {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

@media (min-width: 1280px) {
  .zf-auth-visual__rows {
    gap: 3.5px;
  }
}

.zf-auth-visual__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 29.5px;
  padding: 0 8px;
  border-radius: 7px;
  background: var(--zf-av-surface-dim);
  border: 1px solid var(--zf-av-border-soft);
}

@media (min-width: 1280px) {
  .zf-auth-visual__row {
    height: 31px;
  }
}

.zf-auth-visual__row--active {
  position: relative;
  background: var(--zf-av-surface-3);
  border-color: var(--zf-av-border-hi);
}

.zf-auth-visual__row--active::before {
  content: '';
  position: absolute;
  top: 7px;
  bottom: 7px;
  left: -1px;
  width: 2px;
  border-radius: 0 2px 2px 0;
  background: var(--zf-av-accent);
}

.zf-auth-visual__row-left {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.zf-auth-visual__row-ico {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  border-radius: 5px;
  background: var(--zf-av-tile-fill);
  color: var(--zf-av-ink-hi);
}

.zf-auth-visual__row--active .zf-auth-visual__row-ico {
  background: var(--zf-av-tile-active-fill);
  color: var(--zf-av-accent);
}

.zf-auth-visual__row-svg {
  width: 12px;
  height: 12px;
}

.zf-auth-visual__row-meta {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 12px;
}

.zf-auth-visual__bar {
  display: block;
  border-radius: 3px;
}

.zf-auth-visual__bar--hi {
  height: 5.5px;
  background: var(--zf-av-ink-hi);
}

.zf-auth-visual__bar--mid {
  height: 5px;
  background: var(--zf-av-ink-mid);
}

.zf-auth-visual__bar--soft {
  height: 4px;
  border-radius: 2px;
  background: var(--zf-av-ink-soft);
}

.zf-auth-visual__bar--faint {
  height: 3.5px;
  border-radius: 2px;
  background: var(--zf-av-ink-faint);
}

.zf-auth-visual__veil {
  position: absolute;
  inset: 0;
  z-index: 11;
  background: linear-gradient(
    to top,
    var(--zf-av-fade-bot) 0%,
    color-mix(in srgb, var(--zf-av-fade-bot) 42%, transparent) 12%,
    transparent 34%
  );
  opacity: 0.9;
}

.zf-auth-visual__grain {
  position: absolute;
  inset: 0;
  z-index: 12;
  opacity: 0.03;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  background-size: 180px 180px;
}

@media (prefers-reduced-motion: reduce) {
  .zf-auth-visual__sheen::after {
    animation: none;
  }

  .zf-auth-visual__anchor,
  .zf-auth-visual__shell {
    transition: none;
  }
}
</style>
