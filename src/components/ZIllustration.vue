<template>
  <svg
    class="zf-illustration"
    :class="{ 'zf-illustration--compact': compact }"
    :data-illustration="name"
    viewBox="72 24 278 232"
    aria-hidden="true"
    focusable="false"
  >
    <g v-if="name === 'storage'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="211" cy="233" rx="99" ry="12" fill="var(--zf-illustration-ground)" />
      <g transform="translate(9 0)">
        <g stroke="var(--zf-illustration-line)" stroke-width="4" stroke-linejoin="round">
          <path
            d="M96 145l25-64c3-8 10-13 19-13h124c9 0 16 5 19 13l25 64Z"
            fill="var(--zf-illustration-tint)"
          />
          <rect
            x="94"
            y="132"
            width="216"
            height="70"
            rx="20"
            fill="var(--zf-illustration-paper)"
          />
        </g>
        <path
          d="M151 86h37m-41 10h27"
          fill="none"
          stroke="var(--zf-illustration-mid)"
          stroke-width="4"
          stroke-linecap="round"
        />
        <rect
          x="116"
          y="153"
          width="121"
          height="27"
          rx="9"
          fill="var(--zf-illustration-soft)"
          stroke="var(--zf-illustration-mid)"
          stroke-width="3"
          stroke-dasharray="6 6"
        />
        <path
          d="M250 153h39v17h-6v6h-27v-6h-6Z"
          fill="var(--zf-illustration-tint)"
          stroke="var(--zf-illustration-line)"
          stroke-width="3.5"
        />
        <path
          d="M259 155v6m7-6v6m7-6v6m7-6v6"
          fill="none"
          stroke="var(--zf-illustration-line)"
          stroke-width="2.8"
        />
      </g>
    </g>
    <g v-else-if="name === 'folder-upload'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse
        cx="211"
        cy="233"
        rx="96"
        ry="12"
        fill="var(--zf-illustration-ground)"
        stroke="none"
        stroke-width="4"
      />
      <g transform="translate(2 0)">
        <path
          d="M99 182V84q0-19 20-19h47q9 0 15 7l11 11q4 4 12 4h76q17 0 17 17v78q0 20-20 20H120q-21 0-21-20Z"
          fill="var(--zf-illustration-tint)"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
        />
        <path
          d="M101 180l17-57q3-13 18-13h162q20 0 16 19l-15 56q-4 17-22 17H121q-25 0-20-22Z"
          fill="var(--zf-illustration-paper)"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
        />
        <path
          d="M206 171v-33m-12 12 12-12 12 12"
          fill="none"
          stroke="var(--zf-illustration-accent)"
          stroke-width="5"
        />
      </g>
    </g>
    <g v-else-if="name === 'folder'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="211" cy="233" rx="96" ry="12" fill="var(--zf-illustration-ground)" />
      <g transform="translate(2 0)">
        <path
          d="M101 182V84a20 20 0 0 1 20-20h45c6 0 10 2 14 6l11 11c3 3 7 5 12 5h76a18 18 0 0 1 18 18v78a20 20 0 0 1-20 20H121a20 20 0 0 1-20-20Z"
          fill="var(--zf-illustration-tint)"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
          stroke-linejoin="round"
        />
        <path
          d="M101 181l16-58c2-8 9-13 17-13h166c11 0 18 9 15 20l-15 57c-2 9-10 15-19 15H121c-13 0-23-9-20-21Z"
          fill="var(--zf-illustration-paper)"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
          stroke-linejoin="round"
        />
        <path
          d="M184 137h48"
          fill="none"
          stroke="var(--zf-illustration-mid)"
          stroke-width="7"
          stroke-linecap="round"
        />
      </g>
    </g>
    <g v-else-if="name === 'subfolder'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="211" cy="233" rx="99" ry="11" fill="var(--zf-illustration-ground)" />
      <path
        d="M104 178V83q0-16 17-16h47q7 0 13 6l11 11q4 4 10 4h76q17 0 17 17v75q0 19-18 19H123q-19 0-19-21Z"
        fill="var(--zf-illustration-tint)"
        stroke="var(--zf-illustration-line)"
        stroke-width="4"
      />
      <path
        d="M105 179l15-57q3-12 17-12h163q18 0 14 17l-15 57q-4 16-20 16H124q-24 0-19-21Z"
        fill="var(--zf-illustration-paper)"
        stroke="var(--zf-illustration-line)"
        stroke-width="4"
      />
      <g transform="translate(176 128) scale(.77)">
        <path
          d="M0 8q0-6 7-6h22l9 9h35q8 0 8 8v30q0 7-7 7H7q-7 0-7-7Z"
          fill="var(--zf-illustration-soft)"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
          stroke-dasharray="7 8"
        />
      </g>
    </g>
    <g v-else-if="name === 'search'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse
        cx="211"
        cy="233"
        rx="101"
        ry="12"
        fill="var(--zf-illustration-ground)"
        stroke="none"
        stroke-width="4"
      />
      <g transform="rotate(-8 203 128)">
        <path
          d="m227 150 44 43q6 6 12-1l4-5q4-5-2-10l-43-42Z"
          fill="var(--zf-illustration-tint)"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
        />
        <circle
          cx="190"
          cy="108"
          r="55"
          fill="var(--zf-illustration-tint)"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
        />
        <circle
          cx="190"
          cy="108"
          r="45"
          fill="var(--zf-illustration-paper)"
          stroke="var(--zf-illustration-line)"
          stroke-width="3"
        />
        <path
          d="M161 98q5-16 22-20"
          fill="none"
          stroke="var(--zf-illustration-mid)"
          stroke-width="4"
        />
        <circle
          cx="178"
          cy="111"
          r="3.4"
          fill="var(--zf-illustration-accent)"
          stroke="none"
          stroke-width="4"
        />
        <circle
          cx="191"
          cy="111"
          r="3.4"
          fill="var(--zf-illustration-accent)"
          stroke="none"
          stroke-width="4"
        />
        <circle
          cx="204"
          cy="111"
          r="3.4"
          fill="var(--zf-illustration-accent)"
          stroke="none"
          stroke-width="4"
        />
      </g>
    </g>
    <g v-else-if="name === 'gallery-empty'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="211" cy="233" rx="85" ry="11" fill="var(--zf-illustration-ground)" />
      <rect
        x="122"
        y="68"
        width="178"
        height="128"
        rx="16"
        fill="var(--zf-illustration-soft)"
        stroke="var(--zf-illustration-line)"
        stroke-width="4"
        stroke-dasharray="8 9"
      />
      <circle cx="164" cy="104" r="8" fill="var(--zf-illustration-mid)" />
      <path
        d="m148 168 30-32 21 17 34-39 42 46"
        fill="none"
        stroke="var(--zf-illustration-mid)"
        stroke-width="4"
      />
    </g>
    <g v-else-if="name === 'gallery-other'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="211" cy="233" rx="88" ry="11" fill="var(--zf-illustration-ground)" />
      <g transform="rotate(-7 165 125)">
        <path
          d="M127 60h68l20 20v101q0 8-8 8h-80q-8 0-8-8V68q0-8 8-8Z"
          fill="var(--zf-illustration-paper)"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
        />
        <path
          d="M195 60v15q0 5 5 5h15M135 98h46m-46 15h38m-38 16h24"
          fill="none"
          stroke="var(--zf-illustration-line)"
          stroke-width="3.5"
        />
      </g>
      <rect
        x="171"
        y="101"
        width="130"
        height="93"
        rx="12"
        fill="var(--zf-illustration-soft)"
        stroke="var(--zf-illustration-line)"
        stroke-width="4"
        stroke-dasharray="8 9"
      />
      <circle cx="201" cy="128" r="6" fill="var(--zf-illustration-mid)" />
      <path
        d="m190 174 21-23 16 13 25-28 30 33"
        fill="none"
        stroke="var(--zf-illustration-mid)"
        stroke-width="3.5"
      />
    </g>
    <g v-else-if="name === 'lyrics'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse
        cx="211"
        cy="233"
        rx="95"
        ry="12"
        fill="var(--zf-illustration-ground)"
        stroke="none"
        stroke-width="4"
      />
      <g transform="translate(10 0)">
        <rect
          x="99"
          y="77"
          width="203"
          height="116"
          rx="20"
          fill="var(--zf-illustration-paper)"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
        />
        <rect
          x="116"
          y="96"
          width="58"
          height="57"
          rx="10"
          fill="var(--zf-illustration-tint)"
          stroke="none"
          stroke-width="4"
        />
        <path
          d="M127 126v5m9-15v24m10-32v38m10-30v22m9-12v4"
          fill="none"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
        />
        <path
          d="M191 109h60m-60 16h42m-42 15h55"
          fill="none"
          stroke="var(--zf-illustration-mid)"
          stroke-width="5"
        />
        <path d="M121 170h155" fill="none" stroke="var(--zf-illustration-mid)" stroke-width="4" />
        <circle
          cx="161"
          cy="170"
          r="5"
          fill="var(--zf-illustration-accent)"
          stroke="none"
          stroke-width="4"
        />
      </g>
    </g>
    <g v-else-if="name === 'star'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse
        cx="211"
        cy="233"
        rx="101"
        ry="12"
        fill="var(--zf-illustration-ground)"
        stroke="none"
        stroke-width="4"
      />
      <g transform="rotate(-9 206 126)">
        <g transform="translate(206 128) scale(1.82)">
          <path
            d="M0-34q2-3 4 2l9 18 22 3q4 1 1 4L20 9l4 22q0 4-4 2L0 23l-20 10q-4 2-4-2l4-22-16-16q-3-3 1-4l22-3 9-18q2-5 4-2Z"
            fill="var(--zf-illustration-paper)"
            stroke="var(--zf-illustration-line)"
            stroke-width="2.5"
          />
        </g>
        <g transform="translate(206 128) scale(1.22)">
          <path
            d="M0-34q2-3 4 2l9 18 22 3q4 1 1 4L20 9l4 22q0 4-4 2L0 23l-20 10q-4 2-4-2l4-22-16-16q-3-3 1-4l22-3 9-18q2-5 4-2Z"
            fill="var(--zf-illustration-tint)"
            stroke="var(--zf-illustration-mid)"
            stroke-width="2.5"
          />
        </g>
      </g>
      <path
        d="M273 80l7-10m-2 25 12-3m-158 68-10 4"
        fill="none"
        stroke="var(--zf-illustration-accent)"
        stroke-width="4"
      />
    </g>
    <g v-else-if="name === 'share'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse
        cx="211"
        cy="233"
        rx="101"
        ry="12"
        fill="var(--zf-illustration-ground)"
        stroke="none"
        stroke-width="4"
      />
      <g transform="rotate(-5 208 128)">
        <path
          d="m113 119 166-48q8-2 5 6l-54 113q-2 5-6 1l-29-34-31 24 2-39-53-16q-7-3 0-7Z"
          fill="var(--zf-illustration-paper)"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
        />
        <path
          d="m166 142 98-58-69 73-31 24Z"
          fill="var(--zf-illustration-tint)"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
        />
        <path
          d="M195 157l69-73"
          fill="none"
          stroke="var(--zf-illustration-line)"
          stroke-width="3"
        />
      </g>
      <path
        d="M108 165q27 21 50 6"
        fill="none"
        stroke="var(--zf-illustration-mid)"
        stroke-width="3.5"
        stroke-dasharray="7 9"
      />
    </g>
    <g v-else-if="name === 'link'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="211" cy="233" rx="90" ry="11" fill="var(--zf-illustration-ground)" />
      <g transform="rotate(-5 201 136)">
        <rect
          x="122"
          y="81"
          width="161"
          height="112"
          rx="13"
          fill="var(--zf-illustration-paper)"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
        />
        <path d="M124 108h156" fill="none" stroke="var(--zf-illustration-mid)" stroke-width="3" />
        <circle cx="137" cy="95" r="3" fill="var(--zf-illustration-line)" />
        <circle cx="149" cy="95" r="3" fill="var(--zf-illustration-mid)" />
        <path
          d="M142 165h60m-60 12h32"
          fill="none"
          stroke="var(--zf-illustration-mid)"
          stroke-width="4"
        />
      </g>
      <path
        d="M180 152c14-36 42-46 73-49l-3-18 42 24-32 37-3-19c-32-1-54 6-77 25Z"
        fill="var(--zf-illustration-tint)"
        stroke="var(--zf-illustration-line)"
        stroke-width="4"
      />
    </g>
    <g v-else-if="name === 'user'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse
        cx="211"
        cy="233"
        rx="94"
        ry="12"
        fill="var(--zf-illustration-ground)"
        stroke="none"
        stroke-width="4"
      />
      <g transform="translate(9 0)">
        <g transform="rotate(-5 205 128)">
          <rect
            x="108"
            y="70"
            width="183"
            height="120"
            rx="12"
            fill="var(--zf-illustration-tint)"
            stroke="var(--zf-illustration-line)"
            stroke-width="4"
          />
        </g>
        <rect
          x="106"
          y="80"
          width="190"
          height="120"
          rx="13"
          fill="var(--zf-illustration-paper)"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
        />
        <g transform="translate(149 138) scale(1.15)">
          <circle
            cx="0"
            cy="-10"
            r="10"
            fill="var(--zf-illustration-tint)"
            stroke="var(--zf-illustration-line)"
            stroke-width="3.5"
          />
          <path
            d="M-20 21c1-13 9-18 20-18s19 5 20 18Z"
            fill="var(--zf-illustration-tint)"
            stroke="var(--zf-illustration-line)"
            stroke-width="3.5"
          />
        </g>
        <path
          d="M189 119h72m-72 17h49m-49 17h31"
          fill="none"
          stroke="var(--zf-illustration-mid)"
          stroke-width="6"
        />
      </g>
    </g>
    <g v-else-if="name === 'lock'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="211" cy="233" rx="85" ry="11" fill="var(--zf-illustration-ground)" />
      <g transform="rotate(-9 156 138)">
        <rect
          x="111"
          y="91"
          width="115"
          height="95"
          rx="12"
          fill="var(--zf-illustration-paper)"
          stroke="var(--zf-illustration-line)"
          stroke-width="3.5"
        />
        <circle
          cx="138"
          cy="117"
          r="8"
          fill="var(--zf-illustration-tint)"
          stroke="var(--zf-illustration-line)"
          stroke-width="3"
        />
        <path
          d="M122 145q2-15 16-15t16 15Z"
          fill="var(--zf-illustration-tint)"
          stroke="var(--zf-illustration-line)"
          stroke-width="3"
        />
        <path d="M122 159h31" fill="none" stroke="var(--zf-illustration-mid)" stroke-width="4" />
      </g>
      <path
        d="M181 117V87a43 43 0 0 1 86 0v30h-15V87a28 28 0 0 0-56 0v30Z"
        fill="var(--zf-illustration-tint)"
        stroke="var(--zf-illustration-accent)"
        stroke-width="4.5"
      />
      <rect
        x="162"
        y="105"
        width="125"
        height="96"
        rx="16"
        fill="var(--zf-illustration-paper)"
        stroke="var(--zf-illustration-line)"
        stroke-width="5"
      />
      <path d="M232 151a13 13 0 1 0-16 0l-4 23h24Z" fill="var(--zf-illustration-accent)" />
      <path
        d="M174 177v-51q0-9 9-9"
        fill="none"
        stroke="var(--zf-illustration-mid)"
        stroke-width="3"
      />
    </g>
    <g v-else-if="name === 'rule'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse
        cx="211"
        cy="233"
        rx="90"
        ry="12"
        fill="var(--zf-illustration-ground)"
        stroke="none"
        stroke-width="4"
      />
      <g transform="translate(7 0)">
        <rect
          x="108"
          y="76"
          width="191"
          height="118"
          rx="16"
          fill="var(--zf-illustration-paper)"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
        />
        <path
          d="M129 106h117m-117 29h133m-133 29h104"
          fill="none"
          stroke="var(--zf-illustration-mid)"
          stroke-width="5"
        />
        <circle
          cx="158"
          cy="106"
          r="7"
          fill="var(--zf-illustration-tint)"
          stroke="var(--zf-illustration-line)"
          stroke-width="3"
        />
        <circle
          cx="222"
          cy="135"
          r="7"
          fill="var(--zf-illustration-tint)"
          stroke="var(--zf-illustration-accent)"
          stroke-width="3"
        />
        <circle
          cx="178"
          cy="164"
          r="7"
          fill="var(--zf-illustration-tint)"
          stroke="var(--zf-illustration-line)"
          stroke-width="3"
        />
      </g>
    </g>
    <g v-else-if="name === 'log'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse
        cx="211"
        cy="233"
        rx="101"
        ry="12"
        fill="var(--zf-illustration-ground)"
        stroke="none"
        stroke-width="4"
      />
      <rect
        x="127"
        y="75"
        width="163"
        height="118"
        rx="17"
        fill="var(--zf-illustration-soft)"
        stroke="var(--zf-illustration-mid)"
        stroke-width="3"
      />
      <rect
        x="112"
        y="65"
        width="163"
        height="118"
        rx="17"
        fill="var(--zf-illustration-paper)"
        stroke="var(--zf-illustration-line)"
        stroke-width="4"
      />
      <path d="M142 89v71" fill="none" stroke="var(--zf-illustration-mid)" stroke-width="4" />
      <circle
        cx="142"
        cy="94"
        r="5"
        fill="var(--zf-illustration-accent)"
        stroke="none"
        stroke-width="4"
      />
      <circle
        cx="142"
        cy="124"
        r="5"
        fill="var(--zf-illustration-tint)"
        stroke="var(--zf-illustration-line)"
        stroke-width="3"
      />
      <circle
        cx="142"
        cy="155"
        r="5"
        fill="var(--zf-illustration-paper)"
        stroke="var(--zf-illustration-line)"
        stroke-width="3"
      />
      <path
        d="M162 94h64m-64 29h42"
        fill="none"
        stroke="var(--zf-illustration-mid)"
        stroke-width="5"
      />
      <path
        d="M162 155h72"
        fill="none"
        stroke="var(--zf-illustration-mid)"
        stroke-width="3.5"
        stroke-dasharray="7 9"
      />
      <path
        d="M264 181l7 7 14-16"
        fill="none"
        stroke="var(--zf-illustration-line)"
        stroke-width="4"
      />
    </g>
    <g v-else-if="name === 'filter'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse
        cx="211"
        cy="233"
        rx="101"
        ry="12"
        fill="var(--zf-illustration-ground)"
        stroke="none"
        stroke-width="4"
      />
      <g transform="rotate(-6 210 129)">
        <path
          d="M143 81h130q8 0 4 8l-49 58v32l-31 16v-48l-59-58q-5-8 5-8Z"
          fill="var(--zf-illustration-paper)"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
        />
        <path
          d="M141 84h134l-20 23h-92Z"
          fill="var(--zf-illustration-tint)"
          stroke="var(--zf-illustration-line)"
          stroke-width="3"
        />
      </g>
      <circle
        cx="178"
        cy="62"
        r="5"
        fill="var(--zf-illustration-line)"
        stroke="none"
        stroke-width="4"
      />
      <circle
        cx="206"
        cy="51"
        r="6"
        fill="var(--zf-illustration-mid)"
        stroke="none"
        stroke-width="4"
      />
      <circle
        cx="232"
        cy="63"
        r="4"
        fill="var(--zf-illustration-accent)"
        stroke="none"
        stroke-width="4"
      />
      <path
        d="M199 203h27"
        fill="none"
        stroke="var(--zf-illustration-mid)"
        stroke-width="3.5"
        stroke-dasharray="7 9"
      />
    </g>
    <g v-else-if="name === 'error'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="211" cy="233" rx="96" ry="11" fill="var(--zf-illustration-ground)" />
      <rect
        x="103"
        y="75"
        width="213"
        height="124"
        rx="16"
        fill="var(--zf-illustration-paper)"
        stroke="var(--zf-illustration-line)"
        stroke-width="4"
      />
      <path d="M105 103h209" fill="none" stroke="var(--zf-illustration-mid)" stroke-width="3" />
      <circle cx="121" cy="90" r="3.5" fill="var(--zf-illustration-line)" />
      <circle cx="135" cy="90" r="3.5" fill="var(--zf-illustration-mid)" />
      <path d="M125 127h72" fill="none" stroke="var(--zf-illustration-mid)" stroke-width="5" />
      <rect
        x="124"
        y="148"
        width="140"
        height="21"
        rx="9"
        fill="var(--zf-illustration-soft)"
        stroke="var(--zf-illustration-mid)"
        stroke-width="3"
      />
      <rect x="130" y="154" width="72" height="9" rx="4.5" fill="var(--zf-illustration-line)" />
      <path d="m207 151-6 15" fill="none" stroke="var(--zf-illustration-paper)" stroke-width="5" />
      <path
        d="m277 150 17 17m0-17-17 17"
        fill="none"
        stroke="var(--zf-illustration-warn)"
        stroke-width="6"
      />
    </g>
    <g v-else-if="name === 'chart'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse
        cx="211"
        cy="233"
        rx="101"
        ry="12"
        fill="var(--zf-illustration-ground)"
        stroke="none"
        stroke-width="4"
      />
      <path
        d="M132 165a76 76 0 0 1 152 0v11q0 12-12 12H144q-12 0-12-12Z"
        fill="var(--zf-illustration-paper)"
        stroke="var(--zf-illustration-line)"
        stroke-width="4"
      />
      <path
        d="M148 165a60 60 0 0 1 120 0"
        fill="none"
        stroke="var(--zf-illustration-mid)"
        stroke-width="8"
      />
      <path
        d="m157 133 7 5m42-36v9m50 23-8 5"
        fill="none"
        stroke="var(--zf-illustration-line)"
        stroke-width="4"
      />
      <path
        d="m208 162-30-20"
        fill="none"
        stroke="var(--zf-illustration-accent)"
        stroke-width="6"
      />
      <circle
        cx="208"
        cy="162"
        r="8"
        fill="var(--zf-illustration-tint)"
        stroke="var(--zf-illustration-line)"
        stroke-width="3"
      />
    </g>
    <g v-else-if="name === 'auth'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse
        cx="211"
        cy="233"
        rx="59"
        ry="12"
        fill="var(--zf-illustration-ground)"
        stroke="none"
        stroke-width="4"
      />
      <g transform="translate(13 0)">
        <rect
          x="149"
          y="54"
          width="98"
          height="149"
          rx="18"
          fill="var(--zf-illustration-paper)"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
        />
        <rect
          x="174"
          y="62"
          width="46"
          height="7"
          rx="3.5"
          fill="var(--zf-illustration-mid)"
          stroke="none"
          stroke-width="4"
        />
        <rect
          x="159"
          y="101"
          width="78"
          height="42"
          rx="9"
          fill="var(--zf-illustration-soft)"
          stroke="var(--zf-illustration-mid)"
          stroke-width="3"
        />
        <circle
          cx="175"
          cy="122"
          r="3.5"
          fill="var(--zf-illustration-line)"
          stroke="none"
          stroke-width="4"
        />
        <circle
          cx="189"
          cy="122"
          r="3.5"
          fill="var(--zf-illustration-line)"
          stroke="none"
          stroke-width="4"
        />
        <circle
          cx="203"
          cy="122"
          r="3.5"
          fill="var(--zf-illustration-line)"
          stroke="none"
          stroke-width="4"
        />
        <circle
          cx="217"
          cy="122"
          r="3.5"
          fill="var(--zf-illustration-line)"
          stroke="none"
          stroke-width="4"
        />
        <path d="M184 185h29" fill="none" stroke="var(--zf-illustration-line)" stroke-width="4" />
      </g>
    </g>
    <g v-else-if="name === 'session'" stroke-linecap="round" stroke-linejoin="round">
      <ellipse
        cx="211"
        cy="233"
        rx="82"
        ry="12"
        fill="var(--zf-illustration-ground)"
        stroke="none"
        stroke-width="4"
      />
      <g transform="translate(13.5 0)">
        <rect
          x="112"
          y="68"
          width="171"
          height="105"
          rx="12"
          fill="var(--zf-illustration-paper)"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
        />
        <path
          d="M197.5 173v15m-22 3h44"
          fill="none"
          stroke="var(--zf-illustration-line)"
          stroke-width="5"
        />
        <rect
          x="125"
          y="81"
          width="145"
          height="77"
          rx="6"
          fill="var(--zf-illustration-soft)"
          stroke="none"
          stroke-width="4"
        />
        <path
          d="m142 106 10 9-10 9m19 2h20"
          fill="none"
          stroke="var(--zf-illustration-line)"
          stroke-width="4"
        />
      </g>
    </g>
    <ZWorkflowIllustration v-else :name="name" />
  </svg>
</template>

<script setup lang="ts">
import ZWorkflowIllustration from '~/components/ZWorkflowIllustration.vue'
import type { ZIllustrationName } from '~/types/illustration'

defineProps<{
  name: ZIllustrationName
  compact?: boolean
}>()
</script>

<style scoped>
.zf-illustration {
  --zf-illustration-paper: var(--zf-illustration-paper-color, #ffffff);
  --zf-illustration-soft: #f1f7ff;
  --zf-illustration-tint: #dcecff;
  --zf-illustration-mid: #bdd9fa;
  --zf-illustration-line: #86b9f1;
  --zf-illustration-accent: #377ded;
  --zf-illustration-ground: #e6eefb;
  --zf-illustration-warn: #c95253;
  display: block;
  width: 144px;
  max-width: 100%;
  height: 120px;
  flex-shrink: 0;
}

.zf-illustration--compact {
  width: 120px;
  height: 100px;
}

:global(html.dark .zf-illustration) {
  --zf-illustration-paper: var(--zf-illustration-paper-color, #202f47);
  --zf-illustration-soft: #253a55;
  --zf-illustration-tint: #304d71;
  --zf-illustration-mid: #46688d;
  --zf-illustration-line: #82aee1;
  --zf-illustration-accent: #4080da;
  --zf-illustration-ground: #28394e;
  --zf-illustration-warn: #b94853;
}
</style>
