// Interactive 3D Keepsakes Room Module
// Personalize KEEPSAKES_DATA below to edit back engravings, titles, or sticker paths anytime.

import { clamp, createGyroTracker, createSpringGimbal } from "./tilt-gimbal.js";

export const KEEPSAKES_DATA = {
  "star-keychain": {
    id: "star-keychain",
    title: "star keychain",
    backEngraving: "us ♥",
    backSubtext: "",
    stickerSrc: "assets/keepsakes/star-sticker.png",
  },
  "ruby-necklace": {
    id: "ruby-necklace",
    title: "ruby heart",
    backEngraving: "",
    backSubtext: "",
  },
};

export const KEEPSAKE_ORDER = ["star-keychain", "ruby-necklace"];

const GRAVITY_ACCEL = 28.5; // Scaled g / L for crisp keychain & pendant swing cadence
const PENDULUM_DAMPING = 1.65;
const SUB_STIFFNESS = 148.0;
const SUB_DAMPING = 10.5;
const SUB_COUPLE = 0.16;
const MAX_PENDULUM_RAD = 1.02; // ~58.5 deg
const DRAG_MAX_RAD = 0.96; // ~55 deg

function computeStarVertices(cx, cy, rOuter, rInner) {
  const pts = [];
  for (let k = 0; k < 10; k++) {
    const ang = -Math.PI / 2 + (k * Math.PI) / 5;
    const rad = k % 2 === 0 ? rOuter : rInner;
    pts.push({
      x: cx + Math.cos(ang) * rad,
      y: cy + Math.sin(ang) * rad,
    });
  }
  return pts;
}

function buildRoundedStarPath(pts, cornerSoftness = 0.18) {
  const n = pts.length;
  const segments = [];
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const ratio = i % 2 === 0 ? cornerSoftness * 0.72 : cornerSoftness;
    const ax = curr.x + (prev.x - curr.x) * ratio;
    const ay = curr.y + (prev.y - curr.y) * ratio;
    const bx = curr.x + (next.x - curr.x) * ratio;
    const by = curr.y + (next.y - curr.y) * ratio;
    segments.push({ ax, ay, cx: curr.x, cy: curr.y, bx, by });
  }
  let d = `M ${segments[0].ax.toFixed(2)} ${segments[0].ay.toFixed(2)} `;
  for (let i = 0; i < n; i++) {
    const seg = segments[i];
    const nextSeg = segments[(i + 1) % n];
    d += `Q ${seg.cx.toFixed(2)} ${seg.cy.toFixed(2)} ${seg.bx.toFixed(2)} ${seg.by.toFixed(2)} `;
    d += `L ${nextSeg.ax.toFixed(2)} ${nextSeg.ay.toFixed(2)} `;
  }
  return `${d}Z`;
}

function buildStarBevelFacets(cx, cy, outerPts) {
  const shades = [
    "#f8fafc",
    "#cbd5e1",
    "#e2e8f0",
    "#94a3b8",
    "#f1f5f9",
    "#64748b",
    "#cbd5e1",
    "#475569",
    "#94a3b8",
    "#e2e8f0",
  ];
  return outerPts
    .map((pt, i) => {
      const next = outerPts[(i + 1) % outerPts.length];
      return `<polygon points="${cx},${cy} ${pt.x.toFixed(1)},${pt.y.toFixed(1)} ${next.x.toFixed(1)},${next.y.toFixed(1)}" fill="${shades[i]}" opacity="${i % 2 === 0 ? "0.78" : "0.62"}" />`;
    })
    .join("");
}

function createStarKeychainMarkup(spec, prefix) {
  const cx = 160;
  const cy = 228;
  const outerPts = computeStarVertices(cx, cy, 134, 76);
  const innerPts = computeStarVertices(cx, cy, 120, 71);
  const outerPath = buildRoundedStarPath(outerPts, 0.20);
  const innerPath = buildRoundedStarPath(innerPts, 0.22);
  const bevelPolys = buildStarBevelFacets(cx, cy, outerPts);
  const engravingText = escapeXml(spec.backEngraving || "us ♥");
  const subText = escapeXml(spec.backSubtext || "");
  const stickerUrl = escapeXml(spec.stickerSrc || "assets/keepsakes/star-sticker.png");

  // Top keyring + jump ring hardware SVG (pivot anchored around cy=24)
  const hardwareSvg = `
    <svg class="ks-hardware-svg ks-hardware--star" viewBox="0 0 320 112" aria-hidden="true">
      <defs>
        <linearGradient id="${prefix}-ring-metal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f8fafc" />
          <stop offset="28%" stop-color="#cbd5e1" />
          <stop offset="52%" stop-color="#64748b" />
          <stop offset="76%" stop-color="#f1f5f9" />
          <stop offset="100%" stop-color="#475569" />
        </linearGradient>
        <linearGradient id="${prefix}-ring-hi" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
          <stop offset="50%" stop-color="#94a3b8" stop-opacity="0.4" />
          <stop offset="100%" stop-color="#e2e8f0" stop-opacity="0.85" />
        </linearGradient>
      </defs>
      <!-- Outer & coiled sterling-silver split keyring -->
      <circle cx="160" cy="36" r="26" fill="none" stroke="rgba(15,23,42,0.75)" stroke-width="8.5" />
      <circle cx="160" cy="36" r="26" fill="none" stroke="url(#${prefix}-ring-metal)" stroke-width="6.4" />
      <path d="M 142 15 A 26 26 0 1 1 178 57" fill="none" stroke="url(#${prefix}-ring-hi)" stroke-width="2.1" stroke-linecap="round" />
      <circle cx="160" cy="36" r="23.2" fill="none" stroke="rgba(15,23,42,0.52)" stroke-width="1.2" />
      <!-- Split ring wire seam notch -->
      <path d="M 183 25 L 188 22" stroke="#1e293b" stroke-width="1.8" stroke-linecap="round" />
      <!-- Connected sterling jump ring + top eyelet -->
      <ellipse cx="160" cy="70" rx="8.5" ry="12.5" fill="none" stroke="rgba(15,23,42,0.8)" stroke-width="5.6" />
      <ellipse cx="160" cy="70" rx="8.5" ry="12.5" fill="none" stroke="url(#${prefix}-ring-metal)" stroke-width="4.0" />
      <ellipse cx="160" cy="70" rx="6.6" ry="10.4" fill="none" stroke="#f8fafc" stroke-width="0.9" stroke-opacity="0.72" />
      <!-- Integrated soldered silver loop gripping star apex -->
      <circle cx="160" cy="91" r="7.5" fill="none" stroke="rgba(15,23,42,0.75)" stroke-width="5.2" />
      <circle cx="160" cy="91" r="7.5" fill="none" stroke="url(#${prefix}-ring-metal)" stroke-width="3.6" />
    </svg>
  `;

  const frontSvg = `
    <svg class="ks-charm-svg" viewBox="0 0 320 380" aria-hidden="true">
      <defs>
        <clipPath id="${prefix}-star-outer-clip">
          <path d="${outerPath}" />
        </clipPath>
        <clipPath id="${prefix}-star-inner-clip">
          <path d="${innerPath}" />
        </clipPath>
        <linearGradient id="${prefix}-silver-rim" x1="12%" y1="6%" x2="88%" y2="94%">
          <stop offset="0%" stop-color="#ffffff" />
          <stop offset="22%" stop-color="#e2e8f0" />
          <stop offset="48%" stop-color="#94a3b8" />
          <stop offset="74%" stop-color="#f8fafc" />
          <stop offset="100%" stop-color="#475569" />
        </linearGradient>
        <radialGradient id="${prefix}-brushed-plate" cx="46%" cy="42%" r="62%">
          <stop offset="0%" stop-color="#f8fafc" />
          <stop offset="42%" stop-color="#e2e8f0" />
          <stop offset="78%" stop-color="#cbd5e1" />
          <stop offset="100%" stop-color="#94a3b8" />
        </radialGradient>
        <linearGradient id="${prefix}-resin-gloss" x1="15%" y1="4%" x2="80%" y2="75%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.34" />
          <stop offset="32%" stop-color="#ffffff" stop-opacity="0.10" />
          <stop offset="56%" stop-color="#ffffff" stop-opacity="0.0" />
          <stop offset="100%" stop-color="#0f172a" stop-opacity="0.14" />
        </linearGradient>
        <linearGradient id="${prefix}-front-spec" x1="0%" y1="0%" x2="100%" y2="100%" gradientTransform="rotate(0, 0.5, 0.5)">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0" />
          <stop offset="22%" stop-color="#ffffff" stop-opacity="0" />
          <stop offset="50%" stop-color="#fffdf9" stop-opacity="0.24" />
          <stop offset="78%" stop-color="#ffffff" stop-opacity="0" />
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
        </linearGradient>
        <filter id="${prefix}-sticker-depth" x="-12%" y="-12%" width="124%" height="124%">
          <feDropShadow dx="0" dy="2.5" stdDeviation="2.6" flood-color="#0f172a" flood-opacity="0.44" />
        </filter>
      </defs>

      <!-- Sculpted 3D metallic outer casing & beveled facets -->
      <path d="${outerPath}" fill="url(#${prefix}-silver-rim)" stroke="#e2e8f0" stroke-width="1.6" />
      <g clip-path="url(#${prefix}-star-outer-clip)">
        ${bevelPolys}
      </g>
      <path d="${outerPath}" fill="none" stroke="#ffffff" stroke-opacity="0.52" stroke-width="1.4" />

      <!-- Recessed star cavity & brushed silver-pearl backing plate -->
      <g clip-path="url(#${prefix}-star-inner-clip)">
        <rect x="0" y="70" width="320" height="310" fill="url(#${prefix}-brushed-plate)" />
        <!-- Subtle circular hairline brush lathe finish -->
        <g stroke="#ffffff" stroke-opacity="0.22" fill="none" stroke-width="0.6">
          <circle cx="${cx}" cy="${cy}" r="28" />
          <circle cx="${cx}" cy="${cy}" r="48" />
          <circle cx="${cx}" cy="${cy}" r="68" />
          <circle cx="${cx}" cy="${cy}" r="88" />
          <circle cx="${cx}" cy="${cy}" r="108" />
        </g>
        <!-- Framed childhood cutout sticker centered inside star points (~70% inner span) -->
        <image
          href="${stickerUrl}"
          x="93"
          y="156"
          width="134"
          height="134"
          preserveAspectRatio="xMidYMid meet"
          filter="url(#${prefix}-sticker-depth)"
        />
        <!-- Glossy domed epoxy resin sheen & recessed cavity rim shadow -->
        <ellipse cx="144" cy="172" rx="76" ry="38" transform="rotate(-16 144 172)" fill="url(#${prefix}-resin-gloss)" />
        <path d="${innerPath}" fill="none" stroke="rgba(15, 23, 42, 0.56)" stroke-width="5.2" />
      </g>
      <!-- Smooth feathered specular light sweep clipped strictly inside outer star silhouette -->
      <g clip-path="url(#${prefix}-star-outer-clip)">
        <rect class="ks-svg-glare ks-svg-glare--front" x="0" y="70" width="320" height="310" fill="url(#${prefix}-front-spec)" pointer-events="none" />
      </g>
      <path d="${innerPath}" fill="none" stroke="rgba(255, 255, 255, 0.68)" stroke-width="1.15" />
    </svg>
  `;

  const backSvg = `
    <svg class="ks-charm-svg" viewBox="0 0 320 380" aria-hidden="true">
      <defs>
        <clipPath id="${prefix}-star-back-clip">
          <path d="${innerPath}" />
        </clipPath>
        <clipPath id="${prefix}-star-back-outer-clip">
          <path d="${outerPath}" />
        </clipPath>
        <linearGradient id="${prefix}-frosted-silver" x1="12%" y1="8%" x2="88%" y2="92%">
          <stop offset="0%" stop-color="#e2e8f0" />
          <stop offset="38%" stop-color="#cbd5e1" />
          <stop offset="72%" stop-color="#aeb9c7" />
          <stop offset="100%" stop-color="#94a3b8" />
        </linearGradient>
        <linearGradient id="${prefix}-back-spec" x1="0%" y1="0%" x2="100%" y2="100%" gradientTransform="rotate(0, 0.5, 0.5)">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0" />
          <stop offset="22%" stop-color="#ffffff" stop-opacity="0" />
          <stop offset="50%" stop-color="#f8fafc" stop-opacity="0.20" />
          <stop offset="78%" stop-color="#ffffff" stop-opacity="0" />
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
        </linearGradient>
        <filter id="${prefix}-bead-blast" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.92" numOctaves="3" seed="11" result="noise" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.85  0 0 0 0 0.88  0 0 0 0 0.92  0 0 0 0.22 0" />
          <feComposite in2="SourceGraphic" operator="atop" />
        </filter>
      </defs>

      <path d="${outerPath}" fill="url(#${prefix}-silver-rim)" stroke="#cbd5e1" stroke-width="1.4" />
      <g clip-path="url(#${prefix}-star-back-outer-clip)">
        ${bevelPolys}
      </g>
      <g clip-path="url(#${prefix}-star-back-clip)">
        <rect x="0" y="70" width="320" height="310" fill="url(#${prefix}-frosted-silver)" />
        <!-- Micro-bead-blasted frosted metal noise & subtle satin streaks -->
        <rect x="0" y="70" width="320" height="310" fill="transparent" filter="url(#${prefix}-bead-blast)" opacity="0.85" />
        <g stroke="#ffffff" stroke-opacity="0.08" stroke-width="1">
          <line x1="20" y1="120" x2="300" y2="114" />
          <line x1="20" y1="168" x2="300" y2="162" />
          <line x1="20" y1="216" x2="300" y2="210" />
          <line x1="20" y1="264" x2="300" y2="258" />
          <line x1="20" y1="312" x2="300" y2="306" />
        </g>
        <path d="${innerPath}" fill="none" stroke="rgba(15, 23, 42, 0.36)" stroke-width="3.2" />
      </g>
      <g clip-path="url(#${prefix}-star-back-outer-clip)">
        <rect class="ks-svg-glare ks-svg-glare--back" x="0" y="70" width="320" height="310" fill="url(#${prefix}-back-spec)" pointer-events="none" />
      </g>
      <path d="${innerPath}" fill="none" stroke="rgba(255, 255, 255, 0.55)" stroke-width="1.0" />
    </svg>
  `;

  return {
    hardwareHtml: hardwareSvg,
    frontHtml: `
      <div class="ks-face ks-face--front keepsake-front">
        ${frontSvg}
      </div>
    `,
    backHtml: `
      <div class="ks-face ks-face--back keepsake-back">
        ${backSvg}
        <div class="ks-star-engraving-wrap">
          <span class="ks-star-engraving">${engravingText}</span>
          ${subText ? `<span class="ks-star-subtext">${subText}</span>` : ""}
        </div>
      </div>
    `,
  };
}

function createRubyHeartMarkup(spec, prefix) {
  // Lush sculpted romantic heart silhouette (cx=160, cleft=(160,126), tip=(160,318))
  const heartPath =
    "M 160 126 " +
    "C 138 92, 66 94, 52 152 " +
    "C 38 208, 86 266, 160 322 " +
    "C 234 266, 282 208, 268 152 " +
    "C 254 94, 182 92, 160 126 Z";

  // Facet mesh nodes across lobes, central table crown & pavilion edges
  const tableTL = [122, 160];
  const tableTR = [198, 160];
  const tableML = [110, 198];
  const tableMR = [210, 198];
  const tableBL = [134, 244];
  const tableBR = [186, 244];
  const tableTop = [160, 152];
  const tableBtm = [160, 264];

  const outerCleft = [160, 126];
  const outerL1 = [110, 108];
  const outerL2 = [64, 134];
  const outerL3 = [50, 182];
  const outerL4 = [74, 236];
  const outerL5 = [116, 284];
  const outerTip = [160, 322];
  const outerR5 = [204, 284];
  const outerR4 = [246, 236];
  const outerR3 = [270, 182];
  const outerR2 = [256, 134];
  const outerR1 = [210, 108];

  // Tagged ruby facets (group: 'hi' | 'mid' | 'deep' | 'fire') so JS lighting modulates internal refraction live!
  const facetDefs = [
    { pts: [outerCleft, outerL1, tableTL, tableTop], fill: "#be123c", group: "mid" },
    { pts: [outerL1, outerL2, tableTL], fill: "#fb7185", group: "hi" },
    { pts: [outerL2, outerL3, tableML, tableTL], fill: "#e11d48", group: "fire" },
    { pts: [outerL3, outerL4, tableML], fill: "#9f1239", group: "deep" },
    { pts: [outerL4, outerL5, tableBL, tableML], fill: "#881337", group: "deep" },
    { pts: [outerL5, outerTip, tableBtm, tableBL], fill: "#4c0519", group: "deep" },

    { pts: [outerCleft, tableTop, tableTR, outerR1], fill: "#9f1239", group: "deep" },
    { pts: [outerR1, tableTR, outerR2], fill: "#e11d48", group: "mid" },
    { pts: [outerR2, tableTR, tableMR, outerR3], fill: "#be123c", group: "mid" },
    { pts: [outerR3, tableMR, outerR4], fill: "#9f1239", group: "fire" },
    { pts: [outerR4, tableMR, tableBR, outerR5], fill: "#4c0519", group: "deep" },
    { pts: [outerR5, tableBR, tableBtm, outerTip], fill: "#881337", group: "fire" },

    // Star bezel facets around table
    { pts: [tableTop, tableTL, [142, 186], [160, 180]], fill: "#fda4af", group: "hi" },
    { pts: [tableTop, [160, 180], [178, 186], tableTR], fill: "#e11d48", group: "mid" },
    { pts: [tableTL, tableML, [142, 186]], fill: "#f43f5e", group: "hi" },
    { pts: [tableTR, [178, 186], tableMR], fill: "#9f1239", group: "deep" },
    { pts: [tableML, tableBL, [146, 224], [142, 186]], fill: "#be123c", group: "mid" },
    { pts: [tableMR, [178, 186], [174, 224], tableBR], fill: "#e11d48", group: "fire" },
    { pts: [tableBL, tableBtm, [146, 224]], fill: "#881337", group: "deep" },
    { pts: [tableBR, [174, 224], tableBtm], fill: "#be123c", group: "mid" },
    // Central table facets (rich glowing ruby heart core)
    { pts: [[160, 180], [142, 186], [160, 212], [178, 186]], fill: "#fb7185", group: "hi" },
    { pts: [[142, 186], [146, 224], [160, 212]], fill: "#e11d48", group: "mid" },
    { pts: [[178, 186], [160, 212], [174, 224]], fill: "#be123c", group: "fire" },
    { pts: [[160, 212], [146, 224], tableBtm, [174, 224]], fill: "#9f1239", group: "deep" },
  ];

  const hexToRgbTuple = (hex) => {
    const clean = hex.replace("#", "");
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  };

  const facetSvgPolys = facetDefs
    .map((f, idx) => {
      const rgb = hexToRgbTuple(f.fill);
      return `<polygon class="ruby-facet ruby-facet--${f.group}" data-fidx="${idx}" data-r="${rgb[0]}" data-g="${rgb[1]}" data-b="${rgb[2]}" points="${f.pts
        .map((p) => p.join(","))
        .join(" ")}" fill="${f.fill}" stroke="${f.fill}" stroke-width="0.65" stroke-linejoin="round" />`;
    })
    .join("");

  const backFacetPolys = facetDefs
    .map((f, idx) => {
      const rgb = hexToRgbTuple(f.fill);
      return `<polygon class="ruby-facet ruby-facet--${f.group}" data-fidx="${idx}" data-r="${rgb[0]}" data-g="${rgb[1]}" data-b="${rgb[2]}" points="${f.pts
        .map((p) => p.join(","))
        .join(" ")}" fill="${f.fill}" opacity="0.92" stroke="${f.fill}" stroke-width="0.55" stroke-linejoin="round" />`;
    })
    .join("");

  // Fine silver chain V-strands & sculpted teardrop bail clasp
  const hardwareSvg = `
    <span class="ks-bail-pin" aria-hidden="true"></span>
    <svg class="ks-hardware-svg ks-hardware--ruby" viewBox="0 0 320 132" aria-hidden="true">
      <defs>
        <linearGradient id="${prefix}-bail-silver" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" />
          <stop offset="35%" stop-color="#cbd5e1" />
          <stop offset="68%" stop-color="#64748b" />
          <stop offset="100%" stop-color="#f1f5f9" />
        </linearGradient>
      </defs>
      <!-- Ambient stage V-chain (replaced by live catenary chain canvas in foreground swing) -->
      <g class="ks-stage-chain">
        <line x1="88" y1="-6" x2="156" y2="80" stroke="rgba(226,232,240,0.68)" stroke-width="1.9" stroke-dasharray="3.2 2.4" stroke-linecap="round" />
        <line x1="232" y1="-6" x2="164" y2="80" stroke="rgba(203,213,225,0.58)" stroke-width="1.9" stroke-dasharray="3.2 2.4" stroke-linecap="round" />
        <line x1="88" y1="-6" x2="156" y2="80" stroke="#ffffff" stroke-opacity="0.38" stroke-width="0.7" stroke-dasharray="1.4 4.2" />
      </g>
      <!-- Sculpted silver teardrop bail clasp holding cleft of ruby heart -->
      <ellipse cx="160" cy="84" rx="7.5" ry="9" fill="none" stroke="rgba(15,23,42,0.72)" stroke-width="4.2" />
      <ellipse cx="160" cy="84" rx="7.5" ry="9" fill="none" stroke="url(#${prefix}-bail-silver)" stroke-width="2.8" />
      <path d="M 154 90 C 152 103, 155 117, 160 123 C 165 117, 168 103, 166 90 Z" fill="url(#${prefix}-bail-silver)" stroke="rgba(255,255,255,0.55)" stroke-width="0.9" />
      <circle cx="160" cy="103" r="2.0" fill="#ffffff" opacity="0.88" />
    </svg>
  `;

  const backEngrave = escapeXml(spec.backEngraving || "");
  const backSub = escapeXml(spec.backSubtext || "");

  const frontSvg = `
    <svg class="ks-charm-svg ks-charm-svg--ruby" viewBox="0 0 320 350" aria-hidden="true">
      <defs>
        <clipPath id="${prefix}-ruby-clip">
          <path d="${heartPath}" />
        </clipPath>
        <radialGradient id="${prefix}-ruby-fire" cx="44%" cy="42%" r="60%">
          <stop offset="0%" stop-color="#fb7185" stop-opacity="0.72" />
          <stop offset="45%" stop-color="#be123c" stop-opacity="0.88" />
          <stop offset="85%" stop-color="#881337" />
          <stop offset="100%" stop-color="#4c0519" />
        </radialGradient>
        <linearGradient id="${prefix}-prong-silver" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" />
          <stop offset="50%" stop-color="#cbd5e1" />
          <stop offset="100%" stop-color="#475569" />
        </linearGradient>
        <linearGradient id="${prefix}-ruby-front-spec" x1="0%" y1="0%" x2="100%" y2="100%" gradientTransform="rotate(0, 0.5, 0.5)">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0" />
          <stop offset="22%" stop-color="#ffffff" stop-opacity="0" />
          <stop offset="50%" stop-color="#fff1f2" stop-opacity="0.30" />
          <stop offset="78%" stop-color="#ffffff" stop-opacity="0" />
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
        </linearGradient>
      </defs>

      <g clip-path="url(#${prefix}-ruby-clip)" shape-rendering="geometricPrecision">
        <rect x="30" y="75" width="260" height="260" fill="url(#${prefix}-ruby-fire)" />
        ${facetSvgPolys}
        <!-- Sharp crown specular glint on upper-left shoulder -->
        <polygon points="94,126 116,118 106,144 82,148" fill="#fff1f2" opacity="0.62" />
        <polygon points="154,182 162,178 166,192 150,192" fill="#ffffff" opacity="0.52" />
        <rect class="ks-svg-glare ks-svg-glare--front" x="30" y="75" width="260" height="260" fill="url(#${prefix}-ruby-front-spec)" pointer-events="none" />
        <path d="${heartPath}" fill="none" stroke="rgba(255, 228, 230, 0.34)" stroke-width="2.6" />
      </g>

      <!-- Delicate sterling-silver gemstone setting prongs gripping outer contour -->
      <path d="M 88 108 L 96 122" stroke="url(#${prefix}-prong-silver)" stroke-width="4.4" stroke-linecap="round" />
      <path d="M 232 108 L 224 122" stroke="url(#${prefix}-prong-silver)" stroke-width="4.4" stroke-linecap="round" />
      <path d="M 151 314 L 160 326 L 169 314" fill="none" stroke="url(#${prefix}-prong-silver)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  `;

  const backSvg = `
    <svg class="ks-charm-svg ks-charm-svg--ruby" viewBox="0 0 320 350" aria-hidden="true">
      <defs>
        <clipPath id="${prefix}-ruby-back-clip">
          <path d="${heartPath}" />
        </clipPath>
        <linearGradient id="${prefix}-ruby-back-spec" x1="0%" y1="0%" x2="100%" y2="100%" gradientTransform="rotate(0, 0.5, 0.5)">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0" />
          <stop offset="22%" stop-color="#ffffff" stop-opacity="0" />
          <stop offset="50%" stop-color="#ffe4e6" stop-opacity="0.22" />
          <stop offset="78%" stop-color="#ffffff" stop-opacity="0" />
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
        </linearGradient>
      </defs>
      <g clip-path="url(#${prefix}-ruby-back-clip)" shape-rendering="geometricPrecision">
        <rect x="30" y="75" width="260" height="260" fill="#4c0519" />
        ${backFacetPolys}
        <rect class="ks-svg-glare ks-svg-glare--back" x="30" y="75" width="260" height="260" fill="url(#${prefix}-ruby-back-spec)" pointer-events="none" />
        <!-- Inner sterling silver openwork bezel basket ring revealing glowing ruby culet -->
        <path d="${heartPath}" fill="none" stroke="url(#${prefix}-prong-silver)" stroke-width="15" />
        <path d="${heartPath}" fill="none" stroke="rgba(15,23,42,0.55)" stroke-width="17.5" stroke-opacity="0.45" />
        <path d="${heartPath}" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-opacity="0.55" />
        <!-- Delicate silver gallery cross-bars behind culet -->
        <path d="M 96 154 Q 160 198 224 154" fill="none" stroke="url(#${prefix}-prong-silver)" stroke-width="4.2" stroke-opacity="0.72" />
        <path d="M 160 132 L 160 306" stroke="url(#${prefix}-prong-silver)" stroke-width="3.4" stroke-opacity="0.56" />
        <circle cx="160" cy="196" r="24" fill="none" stroke="url(#${prefix}-prong-silver)" stroke-width="3.6" stroke-opacity="0.68" />
      </g>
    </svg>
  `;

  return {
    hardwareHtml: hardwareSvg,
    frontHtml: `
      <div class="ks-face ks-face--front keepsake-front">
        ${frontSvg}
      </div>
    `,
    backHtml: `
      <div class="ks-face ks-face--back keepsake-back">
        ${backSvg}
        ${
          backEngrave || backSub
            ? `<div class="ks-ruby-back-plate">
                ${backEngrave ? `<span class="ks-star-engraving ks-star-engraving--mini">${backEngrave}</span>` : ""}
                ${backSub ? `<span class="ks-star-subtext">${backSub}</span>` : ""}
               </div>`
            : ""
        }
      </div>
    `,
  };
}

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildKeepsakeVisual(spec, prefix) {
  if (spec.id === "ruby-necklace") return createRubyHeartMarkup(spec, prefix);
  return createStarKeychainMarkup(spec, prefix);
}

/**
 * Interactive 3D Keepsakes Room Controller
 * Coupled damped pendulum physics + secondary bail/keyring rattle + gyro gravity + dynamic specular light sweep.
 */
export function createKeepsakesRoom(elements, options = {}) {
  const {
    stageEl,
    slotsContainerEl,
    inspectOverlayEl,
    inspectVeilEl,
    inspectChainCanvasEl,
    inspectMountEl,
    btnSetDownEl,
    btnFlipEl,
    fgTitleEl,
  } = elements;
  const chainCtx = inspectChainCanvasEl?.getContext("2d") || null;

  let mode = "stage"; // "stage" | "inspecting"
  let activeId = null;
  let isFlipped = false;
  let avgCpuMs = 0;
  let running = false;
  let rafId = 0;
  let lastTimestamp = 0;
  let elapsed = 0;

  // Stage floating cards metadata
  const stageRefs = [];

  // Foreground pendulum + secondary ring joint state
  const pendulum = {
    theta: 0, // radians, positive swings right (+x)
    omega: 0, // rad/s
    subTheta: 0, // secondary flex at bail/jump ring
    subOmega: 0,
    dragThetaTarget: 0,
    prevAlpha: 0,
    lastChimeMs: 0,
  };

  // Out-of-plane 3D tilt gimbal
  const gimbal = createSpringGimbal({
    maxTiltX: 24,
    maxTiltY: 26,
    dragStiffness: 200,
    dragDamping: 19,
    restStiffness: 118,
    restDamping: 14.5,
  });

  const gyro = createGyroTracker({
    maxTiltX: 22,
    maxTiltY: 30,
    gainX: 0.85,
    gainY: 1.0,
    onStateChange: (enabled) => options.onGyroChange?.(enabled),
  });

  // Pointer drag / flick interaction state on foreground keepsake
  const drag = {
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastMoveMs: 0,
    vx: 0,
    vy: 0,
    totalTravel: 0,
    anchorTheta: 0,
    anchorTiltX: 0,
    anchorTiltY: 0,
    targetTiltX: 0,
    targetTiltY: 0,
    pivotX: 0,
    pivotY: 0,
  };

  let lastTap = null;
  let hoverActive = false;
  let hoverTiltX = 0;
  let hoverTiltY = 0;
  let fgEls = null;
  let closeTimer = 0;

  function renderStageCards() {
    if (!slotsContainerEl) return;
    slotsContainerEl.replaceChildren();
    stageRefs.length = 0;

    KEEPSAKE_ORDER.forEach((id, idx) => {
      const spec = KEEPSAKES_DATA[id];
      if (!spec) return;
      const parts = buildKeepsakeVisual(spec, `st-${idx}`);

      const slotBtn = document.createElement("button");
      slotBtn.type = "button";
      slotBtn.className = `ks-stage-slot ks-stage-slot--${id}`;
      slotBtn.dataset.keepsakeId = id;
      slotBtn.setAttribute("aria-label", `Inspect ${spec.title}`);

      slotBtn.innerHTML = `
        <div class="ks-float-wrap">
          <div class="ks-stage-pivot">
            <div class="ks-hardware-anchor">${parts.hardwareHtml}</div>
            <div class="ks-charm-body ks-charm-body--${id}">
              <div class="ks-flip-card">
                ${parts.frontHtml}
                ${parts.backHtml}
              </div>
            </div>
          </div>
          <span class="ks-stage-caption">${escapeXml(spec.title)}</span>
        </div>
      `;

      slotBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        pickUp(id);
      });

      slotsContainerEl.appendChild(slotBtn);
      stageRefs.push({
        id,
        slotBtn,
        floatEl: slotBtn.querySelector(".ks-float-wrap"),
        pivotEl: slotBtn.querySelector(".ks-stage-pivot"),
        frontGrad: slotBtn.querySelector(`#st-${idx}-front-spec, #st-${idx}-ruby-front-spec`),
        phase: idx * 2.15,
      });
    });
  }

  function applySpecularSweep(gradEl, rotXDeg, rotYDeg, swingRad, maxPeak, basePeak) {
    if (!gradEl) return;
    const ny = clamp(rotYDeg / 26 + swingRad * 0.72, -1.2, 1.2);
    const nx = clamp(rotXDeg / 24, -1.0, 1.0);
    const mag = Math.hypot(nx, ny);
    const rotDeg = ny * 26 - nx * 16;
    const shift = clamp(ny * 18 - nx * 12, -22, 22);
    const center = 50 + shift;
    const peak = clamp(basePeak + mag * maxPeak, 0.08, 0.36);

    gradEl.setAttribute("gradientTransform", `rotate(${rotDeg.toFixed(1)}, 0.5, 0.5)`);
    const stops = gradEl.children;
    if (stops.length >= 5) {
      stops[1].setAttribute("offset", `${clamp(center - 24, 2, 70).toFixed(1)}%`);
      stops[2].setAttribute("offset", `${clamp(center, 15, 85).toFixed(1)}%`);
      stops[2].setAttribute("stop-opacity", peak.toFixed(3));
      stops[3].setAttribute("offset", `${clamp(center + 24, 30, 98).toFixed(1)}%`);
    }
  }

  function updateRubyFacets(rootEl, rotXDeg, rotYDeg, swingRad) {
    if (!rootEl) return;
    const lightX = clamp(rotYDeg / 26 + swingRad * 1.1, -1.4, 1.4);
    const lightY = clamp(rotXDeg / 24, -1.2, 1.2);
    const facets = rootEl.querySelectorAll(".ruby-facet");
    for (let i = 0; i < facets.length; i++) {
      const f = facets[i];
      const fIdx = Number(f.dataset.fidx || i);
      const isLeftSide = fIdx < 6 || fIdx === 12 || fIdx === 14 || fIdx === 16 || fIdx === 18;
      const sideBias = isLeftSide ? -lightX : lightX;
      const fire = clamp(0.84 + sideBias * 0.30 + lightY * 0.14, 0.48, 1.22);
      const r = clamp(Math.round(Number(f.dataset.r || 180) * fire), 0, 255);
      const g = clamp(Math.round(Number(f.dataset.g || 20) * fire), 0, 255);
      const b = clamp(Math.round(Number(f.dataset.b || 60) * fire), 0, 255);
      const rgb = `rgb(${r},${g},${b})`;
      f.setAttribute("fill", rgb);
      f.setAttribute("stroke", rgb);
    }
  }

  function buildForegroundInspect(spec) {
    if (!inspectMountEl) return;
    const parts = buildKeepsakeVisual(spec, "fg");
    inspectMountEl.replaceChildren();

    const pendulumPivot = document.createElement("div");
    pendulumPivot.className = `ks-fg-pivot ks-fg-pivot--${spec.id}`;
    pendulumPivot.innerHTML = `
      <div class="ks-hardware-anchor ks-hardware-anchor--fg">${parts.hardwareHtml}</div>
      <div class="ks-fg-joint ks-fg-joint--${spec.id}">
        <div class="ks-fg-gimbal">
          <div class="ks-flip-card ks-flip-card--fg" role="button" tabindex="0" aria-label="${escapeXml(spec.title)} — drag to swing, double-tap to flip">
            ${parts.frontHtml}
            ${parts.backHtml}
          </div>
        </div>
      </div>
    `;
    inspectMountEl.appendChild(pendulumPivot);

    fgEls = {
      pivotEl: pendulumPivot,
      jointEl: pendulumPivot.querySelector(".ks-fg-joint"),
      gimbalEl: pendulumPivot.querySelector(".ks-fg-gimbal"),
      flipCardEl: pendulumPivot.querySelector(".ks-flip-card--fg"),
      bailPinEl: pendulumPivot.querySelector(".ks-bail-pin"),
      frontGrad: pendulumPivot.querySelector("#fg-front-spec, #fg-ruby-front-spec"),
      backGrad: pendulumPivot.querySelector("#fg-back-spec, #fg-ruby-back-spec"),
    };
  }

  function clearNecklaceChainsCanvas() {
    if (!inspectChainCanvasEl || !chainCtx) return;
    const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    if (inspectChainCanvasEl.width !== Math.round(w * dpr) || inspectChainCanvasEl.height !== Math.round(h * dpr)) {
      inspectChainCanvasEl.width = Math.round(w * dpr);
      inspectChainCanvasEl.height = Math.round(h * dpr);
    }
    chainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    chainCtx.clearRect(0, 0, w, h);
  }

  function drawChainBeads(ctx, x0, y0, cx, cy, x1, y1, lightBias) {
    const approxLen = Math.hypot(cx - x0, cy - y0) + Math.hypot(x1 - cx, y1 - cy);
    const beadStep = 5.4;
    const count = Math.max(8, Math.floor(approxLen / beadStep));

    // Faint continuous silver core wire
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.36)";
    ctx.lineWidth = 1.25;
    ctx.stroke();

    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const omt = 1 - t;
      const bx = omt * omt * x0 + 2 * omt * t * cx + t * t * x1;
      const by = omt * omt * y0 + 2 * omt * t * cy + t * t * y1;
      const glint = 0.5 + 0.5 * Math.sin(t * 22 + lightBias * 4.5);

      ctx.beginPath();
      ctx.arc(bx, by, i % 2 === 0 ? 1.45 : 1.05, 0, Math.PI * 2);
      ctx.fillStyle = glint > 0.68 ? "#ffffff" : glint > 0.32 ? "#cbd5e1" : "#64748b";
      ctx.fill();
    }
  }

  function updateNecklaceChainsCanvas() {
    if (!inspectChainCanvasEl || !chainCtx) return;
    clearNecklaceChainsCanvas();
    if (mode !== "inspecting" || activeId !== "ruby-necklace") return;

    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    const pinRect = fgEls?.bailPinEl?.getBoundingClientRect();
    const targetX = pinRect ? pinRect.left + pinRect.width * 0.5 : w * 0.5;
    const targetY = pinRect ? pinRect.top + pinRect.height * 0.5 : h * 0.24;

    const topSpread = clamp(w * 0.145, 76, 152);
    const leftAnchorX = w * 0.5 - topSpread;
    const rightAnchorX = w * 0.5 + topSpread;
    const anchorY = -6;

    const sagL = clamp(24 - pendulum.theta * 16, 4, 42);
    const sagR = clamp(24 + pendulum.theta * 16, 4, 42);
    const ctrlLX = (leftAnchorX + targetX) * 0.5 - 6;
    const ctrlLY = (anchorY + targetY) * 0.5 + sagL;
    const ctrlRX = (rightAnchorX + targetX) * 0.5 + 6;
    const ctrlRY = (anchorY + targetY) * 0.5 + sagR;

    const lightBias = pendulum.theta + gimbal.curY * 0.04;
    drawChainBeads(chainCtx, leftAnchorX, anchorY, ctrlLX, ctrlLY, targetX - 3.5, targetY - 4, lightBias);
    drawChainBeads(chainCtx, rightAnchorX, anchorY, ctrlRX, ctrlRY, targetX + 3.5, targetY - 4, -lightBias);
  }

  function pickUp(id) {
    const spec = KEEPSAKES_DATA[id];
    if (!spec) return;
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = 0;
    }

    activeId = id;
    mode = "inspecting";
    isFlipped = false;
    lastTap = null;
    drag.active = false;
    hoverActive = false;

    // Gentle lively entrance swing upon picking up
    pendulum.theta = id === "star-keychain" ? -0.14 : 0.14;
    pendulum.omega = id === "star-keychain" ? 1.15 : -1.15;
    pendulum.subTheta = -pendulum.theta * 0.25;
    pendulum.subOmega = 0;
    gimbal.reset(0.15);

    buildForegroundInspect(spec);

    if (fgTitleEl) fgTitleEl.textContent = spec.title || "";
    stageEl?.classList.add("is-dimmed");
    if (inspectOverlayEl) {
      inspectOverlayEl.hidden = false;
      inspectOverlayEl.dataset.keepsake = id;
      void inspectOverlayEl.offsetWidth;
      inspectOverlayEl.classList.add("is-active");
    }
    inspectVeilEl?.classList.add("is-visible");
    if (btnSetDownEl) btnSetDownEl.hidden = false;
    if (btnFlipEl) btnFlipEl.setAttribute("aria-pressed", "false");
    if (id === "ruby-necklace") updateNecklaceChainsCanvas();
    else clearNecklaceChainsCanvas();

    if (id === "star-keychain") {
      window.GardenSound?.playSilverClink?.(0.55);
    } else {
      window.GardenSound?.playCrystalShimmer?.(0.55);
    }
    options.onPicked?.(spec);
  }

  function setFlipped(nextFlipped) {
    isFlipped = Boolean(nextFlipped);
    if (fgEls?.flipCardEl) {
      fgEls.flipCardEl.classList.toggle("is-flipped", isFlipped);
    }
    if (btnFlipEl) {
      btnFlipEl.setAttribute("aria-pressed", isFlipped ? "true" : "false");
    }
    if (mode === "inspecting") {
      // Tactile hardware micro-nudge when flipped
      gimbal.injectVelocity(0, isFlipped ? 44 : -44);
      pendulum.subOmega += isFlipped ? 1.8 : -1.8;
      window.GardenSound?.playFlipChime?.();
    }
    options.onFlipChange?.(isFlipped);
  }

  function toggleFlip() {
    if (mode !== "inspecting") return;
    setFlipped(!isFlipped);
  }

  function setBackDown() {
    if (mode !== "inspecting") return;
    mode = "stage";
    drag.active = false;
    hoverActive = false;
    lastTap = null;

    inspectOverlayEl?.classList.remove("is-active");
    inspectVeilEl?.classList.remove("is-visible");
    stageEl?.classList.remove("is-dimmed");
    clearNecklaceChainsCanvas();
    if (btnSetDownEl) btnSetDownEl.hidden = true;

    const picked = activeId;
    activeId = null;

    closeTimer = window.setTimeout(() => {
      closeTimer = 0;
      if (mode !== "stage") return;
      if (inspectOverlayEl) inspectOverlayEl.hidden = true;
      inspectMountEl?.replaceChildren();
      fgEls = null;
    }, 240);

    options.onReturned?.(picked);
  }

  function maybePlayClink(strength) {
    const now = performance.now();
    if (strength > 1.35 && now - pendulum.lastChimeMs > 180) {
      pendulum.lastChimeMs = now;
      const intensity = clamp((strength - 1.2) / 5.5, 0.2, 1.0);
      if (activeId === "star-keychain") {
        window.GardenSound?.playSilverClink?.(intensity);
      } else {
        window.GardenSound?.playCrystalShimmer?.(intensity);
      }
    }
  }

  function stepPhysics(dt) {
    elapsed += dt;
    gyro.step(dt);
    const gyroState = gyro.getState();

    // 1. Subtle zero-gravity floating shimmer for stage keepsakes
    if (mode === "stage") {
      for (let i = 0; i < stageRefs.length; i++) {
        const ref = stageRefs[i];
        const bobY = Math.sin(elapsed * 1.15 + ref.phase) * 7.5;
        // Tilt phone right (tiltY > 0) -> negative CSS rotateZ leans bottom of hanging keepsake downhill RIGHT
        const swayDeg = Math.sin(elapsed * 0.78 + ref.phase) * 2.0 - gyroState.tiltY * 0.34;
        if (ref.floatEl) {
          ref.floatEl.style.transform = `translate3d(0, ${bobY.toFixed(2)}px, 0)`;
        }
        if (ref.pivotEl) {
          ref.pivotEl.style.transform = `rotateZ(${swayDeg.toFixed(2)}deg) rotateX(${(
            Math.cos(elapsed * 0.72 + ref.phase) * 3.5 +
            gyroState.tiltX * 0.35
          ).toFixed(2)}deg) rotateY(${(Math.sin(elapsed * 0.64 + ref.phase) * 5.0 + gyroState.tiltY * 0.4).toFixed(2)}deg)`;
        }
        const lightShift = Math.sin(elapsed * 0.9 + ref.phase) * 0.35;
        applySpecularSweep(
          ref.frontGrad,
          Math.cos(elapsed * 0.72 + ref.phase) * 4 + gyroState.tiltX * 0.4,
          Math.sin(elapsed * 0.64 + ref.phase) * 6 + gyroState.tiltY * 0.4,
          lightShift,
          0.16,
          0.12
        );
        if (ref.id === "ruby-necklace") {
          updateRubyFacets(ref.slotBtn, gyroState.tiltX * 0.4, gyroState.tiltY * 0.4, lightShift);
        }
      }
      return;
    }

    // 2. Foreground coupled damped pendulum + downhill gravity + 3D tilt gimbal
    // Positive gyroState.tiltY (right edge dipped down) -> positive gravityTargetRad -> negative CSS rotateZ -> swings RIGHT
    const gravityTargetRad = clamp((gyroState.tiltY * 1.35 * Math.PI) / 180, -0.73, 0.73);

    if (drag.active) {
      // Tight tracking toward dragged pendulum angle
      const dragStiff = 165;
      const dragDamp = 22;
      const acc = dragStiff * (pendulum.dragThetaTarget - pendulum.theta) - dragDamp * pendulum.omega;
      pendulum.omega += acc * dt;
      pendulum.theta = clamp(pendulum.theta + pendulum.omega * dt, -MAX_PENDULUM_RAD, MAX_PENDULUM_RAD);
      pendulum.prevAlpha = acc;
    } else {
      // True gravity pendulum: d2theta/dt2 = -(g/L)*sin(theta - gravityTarget) - c*omega
      const acc =
        -GRAVITY_ACCEL * Math.sin(pendulum.theta - gravityTargetRad) -
        PENDULUM_DAMPING * pendulum.omega;
      pendulum.omega += acc * dt;
      pendulum.theta = clamp(pendulum.theta + pendulum.omega * dt, -MAX_PENDULUM_RAD, MAX_PENDULUM_RAD);
      pendulum.prevAlpha = acc;
    }

    // Coupled secondary flex / ring rattle around jump ring & bail
    const subAcc =
      -SUB_STIFFNESS * (pendulum.subTheta - gravityTargetRad * 0.14) -
      SUB_DAMPING * pendulum.subOmega -
      SUB_COUPLE * pendulum.prevAlpha;
    pendulum.subOmega += subAcc * dt;
    pendulum.subTheta = clamp(pendulum.subTheta + pendulum.subOmega * dt, -0.42, 0.42);

    // Out-of-plane 3D gimbal for metal & ruby planes
    const idleTiltX = Math.sin(elapsed * 0.85) * 1.6;
    const idleTiltY = Math.cos(elapsed * 0.65) * 2.0;
    const goalX = drag.active ? drag.targetTiltX : idleTiltX + (hoverActive ? hoverTiltX : 0);
    const goalY = drag.active ? drag.targetTiltY : idleTiltY + (hoverActive ? hoverTiltY : 0);
    gimbal.step(dt, goalX + gyroState.tiltX * 0.85, goalY + gyroState.tiltY * 0.75, drag.active);

    if (fgEls?.pivotEl && fgEls?.jointEl && fgEls?.gimbalEl) {
      const mainDeg = (-pendulum.theta * 180) / Math.PI;
      const subDeg = (-pendulum.subTheta * 180) / Math.PI;
      fgEls.pivotEl.style.transform = `rotateZ(${mainDeg.toFixed(2)}deg)`;
      fgEls.jointEl.style.transform = `rotateZ(${subDeg.toFixed(2)}deg)`;
      fgEls.gimbalEl.style.transform = `rotateX(${gimbal.curX.toFixed(2)}deg) rotateY(${gimbal.curY.toFixed(
        2
      )}deg) scale(${gimbal.scale.toFixed(4)})`;

      const swingSweep = pendulum.theta + pendulum.subTheta * 0.6;
      applySpecularSweep(fgEls.frontGrad, gimbal.curX, gimbal.curY, swingSweep, 0.18, 0.14);
      applySpecularSweep(
        fgEls.backGrad,
        gimbal.curX,
        gimbal.curY,
        isFlipped ? -swingSweep : swingSweep,
        0.15,
        0.10
      );

      if (activeId === "ruby-necklace") {
        updateRubyFacets(fgEls.flipCardEl, gimbal.curX, gimbal.curY, swingSweep);
        updateNecklaceChainsCanvas();
      } else {
        clearNecklaceChainsCanvas();
      }
    }
  }

  function frame(timestamp) {
    if (!running) return;
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = clamp((timestamp - lastTimestamp) / 1000, 0.001, 0.033);
    lastTimestamp = timestamp;

    const t0 = performance.now();
    stepPhysics(dt);
    const cpu = performance.now() - t0;
    avgCpuMs = avgCpuMs ? avgCpuMs * 0.92 + cpu * 0.08 : cpu;

    rafId = requestAnimationFrame(frame);
  }

  function computePivotCoords() {
    const rect = fgEls?.pivotEl?.getBoundingClientRect();
    if (!rect) return { px: window.innerWidth * 0.5, py: window.innerHeight * 0.25 };
    return {
      px: rect.left + rect.width * 0.5,
      py: rect.top + 22,
    };
  }

  function onInspectPointerDown(e) {
    if (mode !== "inspecting" || !fgEls?.pivotEl) return;
    if (e.target.closest?.("button:not(.ks-flip-card), a")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    const piv = computePivotCoords();
    drag.active = true;
    drag.pointerId = e.pointerId;
    drag.startX = e.clientX;
    drag.startY = e.clientY;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.lastMoveMs = performance.now();
    drag.vx = 0;
    drag.vy = 0;
    drag.totalTravel = 0;
    drag.pivotX = piv.px;
    drag.pivotY = piv.py;
    drag.anchorTheta = pendulum.theta;
    pendulum.dragThetaTarget = pendulum.theta;

    const gState = gyro.getState();
    drag.anchorTiltX = drag.targetTiltX = gimbal.curX - gState.tiltX * 0.85;
    drag.anchorTiltY = drag.targetTiltY = gimbal.curY - gState.tiltY * 0.75;
    gimbal.targetScale = 1.03;
  }

  function onInspectPointerMove(e) {
    if (mode !== "inspecting") return;
    const now = performance.now();

    if (drag.active && e.pointerId === drag.pointerId) {
      const dt = Math.max(0.004, (now - drag.lastMoveMs) / 1000);
      const stepDx = e.clientX - drag.lastX;
      const stepDy = e.clientY - drag.lastY;
      drag.totalTravel += Math.hypot(stepDx, stepDy);
      drag.vx = stepDx / dt;
      drag.vy = stepDy / dt;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.lastMoveMs = now;

      // Map horizontal drag & pivot angle smoothly to ±55deg pendulum sweep
      const dxStart = e.clientX - drag.startX;
      const dyStart = e.clientY - drag.startY;
      const dxFromPivot = e.clientX - drag.pivotX;
      const armDist = Math.max(150, e.clientY - drag.pivotY);
      const directAngle = Math.atan2(dxFromPivot, armDist);
      const pullDelta = dxStart / 195;
      pendulum.dragThetaTarget = clamp(
        drag.anchorTheta * 0.45 + directAngle * 0.55 + pullDelta * 0.62,
        -DRAG_MAX_RAD,
        DRAG_MAX_RAD
      );

      drag.targetTiltY = clamp(drag.anchorTiltY + dxStart * 0.16, -24, 24);
      drag.targetTiltX = clamp(drag.anchorTiltX - dyStart * 0.14, -22, 22);
      return;
    }

    if (e.pointerType !== "touch") {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      hoverActive = true;
      hoverTiltY = ((e.clientX / w) * 2 - 1) * 10;
      hoverTiltX = -((e.clientY / h) * 2 - 1) * 8;
    }
  }

  function onInspectPointerUp(e) {
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    const wasTap = drag.totalTravel < 14;
    drag.active = false;
    drag.pointerId = null;
    gimbal.targetScale = 1.0;

    if (!wasTap) {
      // Transfer horizontal swipe velocity cleanly into pendulum angular momentum + gimbal inertia!
      const flickAge = performance.now() - drag.lastMoveMs;
      if (flickAge < 110) {
        const injectOmega = clamp(drag.vx / 135, -7.5, 7.5);
        pendulum.omega += injectOmega;
        pendulum.subOmega -= injectOmega * 0.35;
        gimbal.injectVelocity(clamp(-drag.vy * 0.08, -70, 70), clamp(drag.vx * 0.10, -85, 85));
        maybePlayClink(Math.abs(injectOmega));
      }
      return;
    }

    // Check tap target: empty dimmed veil closes foreground; double-tap on charm flips!
    const onCharm = Boolean(e.target.closest?.(".ks-fg-gimbal, .ks-hardware-anchor--fg"));
    if (!onCharm && e.target.closest?.("#inspect-overlay")) {
      setBackDown();
      return;
    }

    if (onCharm && e.pointerType !== "mouse") {
      const now = performance.now();
      if (lastTap && now - lastTap.time < 340 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 36) {
        lastTap = null;
        toggleFlip();
      } else {
        lastTap = { time: now, x: e.clientX, y: e.clientY };
      }
    }
  }

  const onKeyDown = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === "Escape" && mode === "inspecting") {
      setBackDown();
    } else if ((e.code === "KeyF" || e.code === "Space") && mode === "inspecting" && !e.target.closest?.("button, a")) {
      e.preventDefault();
      toggleFlip();
    }
  };

  renderStageCards();
  gyro.start();

  inspectOverlayEl?.addEventListener("pointerdown", onInspectPointerDown);
  inspectOverlayEl?.addEventListener("dblclick", (e) => {
    if (mode !== "inspecting") return;
    if (e.target.closest?.(".ks-fg-gimbal, .ks-hardware-anchor--fg")) {
      toggleFlip();
    }
  });
  window.addEventListener("pointermove", onInspectPointerMove);
  window.addEventListener("pointerup", onInspectPointerUp);
  window.addEventListener("pointercancel", onInspectPointerUp);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("resize", updateNecklaceChainsCanvas);

  function start() {
    if (running) return;
    running = true;
    lastTimestamp = 0;
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function destroy() {
    stop();
    gyro.destroy();
    window.removeEventListener("pointermove", onInspectPointerMove);
    window.removeEventListener("pointerup", onInspectPointerUp);
    window.removeEventListener("pointercancel", onInspectPointerUp);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("resize", updateNecklaceChainsCanvas);
  }

  return {
    start,
    stop,
    destroy,
    pickUp,
    flip: toggleFlip,
    setFlipped,
    setBackDown,
    flick(impulseOmega = 3.6) {
      pendulum.omega += impulseOmega;
      pendulum.subOmega -= impulseOmega * 0.35;
      gimbal.injectVelocity(0, impulseOmega * 16);
      maybePlayClink(Math.abs(impulseOmega));
    },
    releaseFromAngle(angleDeg = 42, initOmega = 0) {
      pendulum.theta = clamp((angleDeg * Math.PI) / 180, -MAX_PENDULUM_RAD, MAX_PENDULUM_RAD);
      pendulum.omega = initOmega;
    },
    getState: () => {
      const mountR = inspectMountEl?.getBoundingClientRect();
      const cardR = fgEls?.flipCardEl?.getBoundingClientRect();
      return {
        mode,
        activeId,
        isFlipped,
        thetaDeg: +((pendulum.theta * 180) / Math.PI).toFixed(2),
        omega: +pendulum.omega.toFixed(3),
        subThetaDeg: +((pendulum.subTheta * 180) / Math.PI).toFixed(2),
        tiltX: +gimbal.curX.toFixed(2),
        tiltY: +gimbal.curY.toFixed(2),
        pivotCenterX: mountR ? Math.round(mountR.left + mountR.width * 0.5) : null,
        bottomCenterX: cardR ? Math.round(cardR.left + cardR.width * 0.5) : null,
        avgCpuMs: +avgCpuMs.toFixed(2),
        gyroEnabled: gyro.getState().enabled,
      };
    },
  };
}
