<template>
  <g stroke-linecap="round" stroke-linejoin="round">
    <g v-if="name === 'qr-placeholder'">
      <ellipse cx="211" cy="232" rx="74" ry="10" fill="var(--zf-illustration-ground)" />
      <rect x="145" y="63" width="132" height="132" rx="15" fill="var(--zf-illustration-soft)" />
      <path
        d="M138 101V76q0-16 16-16h26m61 0h25q16 0 16 16v25m0 55v25q0 16-16 16h-25m-61 0h-26q-16 0-16-16v-25"
        fill="none"
        stroke="var(--zf-illustration-line)"
        stroke-width="6"
      />
      <rect
        x="165"
        y="86"
        width="26"
        height="26"
        rx="5"
        fill="var(--zf-illustration-tint)"
        stroke="var(--zf-illustration-line)"
        stroke-width="3.5"
      />
      <rect
        x="230"
        y="86"
        width="26"
        height="26"
        rx="5"
        fill="var(--zf-illustration-tint)"
        stroke="var(--zf-illustration-line)"
        stroke-width="3.5"
      />
      <rect
        x="165"
        y="145"
        width="26"
        height="26"
        rx="5"
        fill="var(--zf-illustration-tint)"
        stroke="var(--zf-illustration-line)"
        stroke-width="3.5"
      />
      <path
        d="M233 148h19v17"
        fill="none"
        stroke="var(--zf-illustration-mid)"
        stroke-width="4"
        stroke-dasharray="7 8"
      />
      <path d="M155 129h111" fill="none" stroke="var(--zf-illustration-accent)" stroke-width="4" />
    </g>
    <g v-else-if="name === 'document-outline'">
      <ellipse cx="211" cy="232" rx="81" ry="10" fill="var(--zf-illustration-ground)" />
      <path
        d="M146 65h102l24 24v98q0 11-11 11H146q-11 0-11-11V76q0-11 11-11Z"
        fill="var(--zf-illustration-paper)"
        stroke="var(--zf-illustration-line)"
        stroke-width="4"
      />
      <path
        d="M248 65v17q0 7 7 7h17"
        fill="var(--zf-illustration-tint)"
        stroke="var(--zf-illustration-line)"
        stroke-width="3.5"
      />
      <path d="M153 94h58" fill="none" stroke="var(--zf-illustration-line)" stroke-width="6" />
      <path
        d="M157 116v48q0 6 7 6h13m-20-34h21"
        fill="none"
        stroke="var(--zf-illustration-line)"
        stroke-width="3.5"
      />
      <rect
        x="187"
        y="126"
        width="53"
        height="17"
        rx="5"
        fill="var(--zf-illustration-soft)"
        stroke="var(--zf-illustration-mid)"
        stroke-width="3"
        stroke-dasharray="7 8"
      />
      <rect
        x="187"
        y="160"
        width="40"
        height="17"
        rx="5"
        fill="var(--zf-illustration-soft)"
        stroke="var(--zf-illustration-mid)"
        stroke-width="3"
        stroke-dasharray="7 8"
      />
    </g>
    <g v-else-if="name === 'video-playlist'">
      <ellipse cx="211" cy="232" rx="79" ry="10" fill="var(--zf-illustration-ground)" />
      <rect
        x="128"
        y="75"
        width="166"
        height="121"
        rx="13"
        fill="var(--zf-illustration-paper)"
        stroke="var(--zf-illustration-line)"
        stroke-width="4"
      />
      <rect x="140" y="88" width="142" height="83" rx="6" fill="var(--zf-illustration-soft)" />
      <path
        d="m198 109 36 21-36 21Z"
        fill="var(--zf-illustration-tint)"
        stroke="var(--zf-illustration-accent)"
        stroke-width="4"
      />
      <path d="M145 184h93" fill="none" stroke="var(--zf-illustration-mid)" stroke-width="4" />
      <circle cx="265" cy="184" r="3.2" fill="var(--zf-illustration-accent)" />
    </g>
    <g v-else-if="name === 'network-proxy'">
      <ellipse cx="211" cy="232" rx="96" ry="10" fill="var(--zf-illustration-ground)" />
      <rect
        x="174"
        y="62"
        width="74"
        height="57"
        rx="10"
        fill="var(--zf-illustration-paper)"
        stroke="var(--zf-illustration-line)"
        stroke-width="4"
      />
      <rect x="184" y="73" width="54" height="26" rx="4" fill="var(--zf-illustration-tint)" />
      <path d="M200 108h22" fill="none" stroke="var(--zf-illustration-mid)" stroke-width="3.5" />
      <path
        d="M211 119v24m0 0h-65v21m65-21h65v21"
        fill="none"
        stroke="var(--zf-illustration-line)"
        stroke-width="4"
      />
      <rect
        x="115"
        y="164"
        width="61"
        height="31"
        rx="7"
        fill="var(--zf-illustration-tint)"
        stroke="var(--zf-illustration-line)"
        stroke-width="4"
      />
      <rect
        x="245"
        y="164"
        width="61"
        height="31"
        rx="7"
        fill="var(--zf-illustration-soft)"
        stroke="var(--zf-illustration-line)"
        stroke-width="3.5"
        stroke-dasharray="7 8"
      />
      <path d="M128 179h20" fill="none" stroke="var(--zf-illustration-line)" stroke-width="4" />
    </g>
    <g v-else-if="name === 'registration-closed'">
      <ellipse cx="211" cy="232" rx="83" ry="10" fill="var(--zf-illustration-ground)" />
      <rect
        x="137"
        y="63"
        width="147"
        height="139"
        rx="13"
        fill="var(--zf-illustration-paper)"
        stroke="var(--zf-illustration-line)"
        stroke-width="4"
      />
      <path d="M139 91h143" fill="none" stroke="var(--zf-illustration-mid)" stroke-width="3" />
      <circle cx="152" cy="77" r="3.5" fill="var(--zf-illustration-line)" />
      <circle cx="164" cy="77" r="3.5" fill="var(--zf-illustration-mid)" />
      <circle
        cx="166"
        cy="121"
        r="9"
        fill="var(--zf-illustration-tint)"
        stroke="var(--zf-illustration-line)"
        stroke-width="3.5"
      />
      <path
        d="M150 147q2-14 16-14t16 14Z"
        fill="var(--zf-illustration-tint)"
        stroke="var(--zf-illustration-line)"
        stroke-width="3.5"
      />
      <path
        d="M196 116h60m-60 16h40"
        fill="none"
        stroke="var(--zf-illustration-mid)"
        stroke-width="5"
      />
      <rect
        x="153"
        y="158"
        width="113"
        height="28"
        rx="8"
        fill="var(--zf-illustration-soft)"
        stroke="var(--zf-illustration-mid)"
        stroke-width="3"
      />
      <path
        d="M206 166v12m9-12v12"
        fill="none"
        stroke="var(--zf-illustration-accent)"
        stroke-width="4.5"
      />
    </g>
    <g v-else-if="name === 'account-binding' || name === 'account-connected'">
      <ellipse cx="211" cy="232" rx="95" ry="10" fill="var(--zf-illustration-ground)" />
      <rect
        x="110"
        y="78"
        width="93"
        height="102"
        rx="13"
        fill="var(--zf-illustration-tint)"
        stroke="var(--zf-illustration-line)"
        stroke-width="4"
      />
      <circle
        cx="152"
        cy="113"
        r="10"
        fill="var(--zf-illustration-paper)"
        stroke="var(--zf-illustration-line)"
        stroke-width="3.5"
      />
      <path
        d="M134 145q2-16 18-16t18 16Z"
        fill="var(--zf-illustration-paper)"
        stroke="var(--zf-illustration-line)"
        stroke-width="3.5"
      />
      <rect
        x="226"
        y="97"
        width="84"
        height="98"
        rx="13"
        fill="var(--zf-illustration-paper)"
        stroke="var(--zf-illustration-line)"
        stroke-width="4"
      />
      <path
        d="M251 120h42m-42 13h27"
        fill="none"
        stroke="var(--zf-illustration-mid)"
        stroke-width="5"
      />
      <path
        v-if="name === 'account-binding'"
        d="M182 163h63"
        fill="none"
        stroke="var(--zf-illustration-line)"
        stroke-width="5"
        stroke-dasharray="7 9"
      />
      <g v-else>
        <path d="M182 163h63" fill="none" stroke="var(--zf-illustration-line)" stroke-width="5" />
        <circle
          cx="213"
          cy="163"
          r="17"
          fill="var(--zf-illustration-paper)"
          stroke="var(--zf-illustration-line)"
          stroke-width="3.5"
        />
        <path
          d="m204 163 6 6 12-14"
          fill="none"
          stroke="var(--zf-illustration-accent)"
          stroke-width="4.5"
        />
      </g>
    </g>
  </g>
</template>

<script setup lang="ts">
import type { WorkflowIllustrationName } from '~/types/illustration'

defineProps<{ name: WorkflowIllustrationName }>()
</script>
