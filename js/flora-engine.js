// Shared 3D Software Z-Buffer, Orbit Camera, Spring-Damper Physics, Pollen Pool & Structure-Tensor ASCII Engine

export const FONT_FAMILY =
  '"JetBrains Mono", "Fira Code", "Cascadia Code", "SF Mono", Menlo, Consolas, monospace';

// Indexed sparse glyph palettes (0..19) matching ATLAS_CHARS
export const ATLAS_CHARS = [":", "*", "+", "·", "-", "=", ";", "#", "%", "&", "@", "/", "\\", "|", "~", "(", ")", ",", "!", "."];
export const CH_COLON = 0, CH_STAR = 1, CH_PLUS = 2, CH_MIDDOT = 3, CH_DASH = 4, CH_EQ = 5, CH_SEMI = 6;
export const CH_HASH = 7, CH_PCT = 8, CH_AMP = 9, CH_AT = 10, CH_SLASH = 11, CH_BSLASH = 12, CH_PIPE = 13;
export const CH_TILDE = 14, CH_LPAR = 15, CH_RPAR = 16, CH_COMMA = 17, CH_BANG = 18, CH_DOT = 19;

const GLYPHS_LIGHT_IDX = [CH_COLON, CH_STAR, CH_PLUS, CH_MIDDOT, CH_COLON];
const GLYPHS_MID_IDX = [CH_DASH, CH_EQ, CH_PLUS, CH_STAR, CH_SEMI];
const GLYPHS_DARK_IDX = [CH_PCT, CH_EQ, CH_SEMI, CH_PLUS, CH_COLON];

// Pixel structure kinds
export const KIND_BG = 0;
export const KIND_STEM = 1;
export const KIND_LEAF = 2;
export const KIND_PETAL = 3;
export const KIND_MIDRIB = 4;
export const KIND_SPECKLE = 5;
export const KIND_FILAMENT = 6;
export const KIND_ANTHER = 7;
export const KIND_BUD = 8;
export const KIND_STIGMA = 9;
export const KIND_CARN_PETAL = 10;
export const KIND_CARN_EDGE = 11;
export const KIND_CALYX = 12;
export const KIND_ROSE_PETAL = 13;
export const KIND_ROSE_EDGE = 14;
export const KIND_CARN_RED_PETAL = 15;
export const KIND_CARN_RED_EDGE = 16;
export const KIND_CARN_WHITE_PETAL = 17;
export const KIND_CARN_WHITE_EDGE = 18;
export const KIND_ROSE_RED_PETAL = 19;
export const KIND_ROSE_RED_EDGE = 20;
export const KIND_ROSE_WHITE_PETAL = 21;
export const KIND_ROSE_WHITE_EDGE = 22;
export const KIND_LILY_WHITE_PETAL = 23;
export const KIND_LILY_PINK_PETAL = 24;
export const KIND_LILY_GOLD_PETAL = 25;
export const KIND_WRAP = 26;
export const KIND_RIBBON = 27;
export const KIND_CARN_GOLD_PETAL = 28;
export const KIND_CARN_GOLD_EDGE = 29;
export const KIND_LILAC_PETAL = 30;
export const KIND_LILAC_EDGE = 31;

// Endian-safe Uint32 packed #050507 background pixel
const BG_U32 = (() => {
  const b = new ArrayBuffer(4);
  new Uint8Array(b).set([5, 5, 7, 255]);
  return new Uint32Array(b)[0];
})();

const GAMMA_LUT = new Uint8Array(256);
for (let i = 0; i < 256; i++) {
  GAMMA_LUT[i] = Math.min(255, Math.round(Math.pow(i / 255, 0.88) * 255));
}

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t) {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

export function hash2D(ix, iy, seed) {
  let n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  n = n ^ (n >>> 16);
  return (n >>> 0) / 4294967296;
}

export function normalizeVec(x, y, z, out) {
  const len = Math.hypot(x, y, z) || 1;
  out[0] = x / len;
  out[1] = y / len;
  out[2] = z / len;
  return out;
}

export function rotateEulerInto(x, y, z, pitch, yaw, roll, out) {
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const x1 = x * cr - y * sr;
  const y1 = x * sr + y * cr;

  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const y2 = y1 * cp - z * sp;
  const z2 = y1 * sp + z * cp;

  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  out[0] = x1 * cy + z2 * sy;
  out[1] = y2;
  out[2] = -x1 * sy + z2 * cy;
  return out;
}

export function viewToWorldVecInto(vx, vy, vz, sinPitch, cosPitch, sinYaw, cosYaw, out) {
  const x1 = vx * cosYaw - vz * sinYaw;
  const z2 = vx * sinYaw + vz * cosYaw;
  out[0] = x1;
  out[1] = vy * cosPitch + z2 * sinPitch;
  out[2] = -vy * sinPitch + z2 * cosPitch;
  return out;
}

const _bezTmp = new Float32Array(3);

export function evalCubicInto(p0, p1, p2, p3, t, out) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  const a = mt2 * mt;
  const b = 3 * mt2 * t;
  const c = 3 * mt * t2;
  const d = t2 * t;
  out[0] = a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0];
  out[1] = a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1];
  out[2] = a * p0[2] + b * p1[2] + c * p2[2] + d * p3[2];
  return out;
}

export function evalCubicTanInto(p0, p1, p2, p3, t, out) {
  const mt = 1 - t;
  const a = 3 * mt * mt;
  const b = 6 * mt * t;
  const c = 3 * t * t;
  out[0] = a * (p1[0] - p0[0]) + b * (p2[0] - p1[0]) + c * (p3[0] - p2[0]);
  out[1] = a * (p1[1] - p0[1]) + b * (p2[1] - p1[1]) + c * (p3[1] - p2[1]);
  out[2] = a * (p1[2] - p0[2]) + b * (p2[2] - p1[2]) + c * (p3[2] - p2[2]);
  return out;
}

export function buildArcLengthLUT(p0, p1, p2, p3, samples = 32) {
  const dists = new Float32Array(samples + 1);
  let prevX = p0[0], prevY = p0[1], prevZ = p0[2];
  let total = 0;
  for (let i = 1; i <= samples; i++) {
    const t = i / samples;
    evalCubicInto(p0, p1, p2, p3, t, _bezTmp);
    total += Math.hypot(_bezTmp[0] - prevX, _bezTmp[1] - prevY, _bezTmp[2] - prevZ);
    dists[i] = total;
    prevX = _bezTmp[0];
    prevY = _bezTmp[1];
    prevZ = _bezTmp[2];
  }
  if (total > 0) {
    for (let i = 1; i <= samples; i++) {
      dists[i] /= total;
    }
  }
  return dists;
}

export function mapArcLengthToT(lut, sNorm) {
  const s = clamp(sNorm, 0, 1);
  const n = lut.length - 1;
  for (let i = 1; i <= n; i++) {
    if (lut[i] >= s) {
      const prev = lut[i - 1];
      const span = Math.max(1e-6, lut[i] - prev);
      return ((i - 1) + (s - prev) / span) / n;
    }
  }
  return 1;
}

// Shared Foliage & Structural Color Constants
export const COL_STEM_DEEP = [20, 83, 45];
export const COL_STEM_MID = [22, 163, 74];
export const COL_STEM_HIGH = [134, 239, 172];
export const COL_FILAMENT_BASE = [247, 254, 231];
export const COL_FILAMENT_TIP = [254, 249, 195];

export const COL_CARN_STEM_DEEP = [45, 90, 54];
export const COL_CARN_STEM_MID = [82, 148, 96];
export const COL_CARN_STEM_HIGH = [134, 196, 146];
export const COL_GLAUC_DEEP = [59, 110, 92];
export const COL_GLAUC_MID = [107, 163, 142];
export const COL_GLAUC_HIGH = [159, 209, 190];

// Shared SSS Lighting Rig
export const KEY_DIR = normalizeVec(-0.38, 0.68, 0.62, new Float32Array(3));
export const RIM_DIR = normalizeVec(0.45, 0.35, -0.82, new Float32Array(3));

// Spring-damper array utilities
export const S_STRIDE = 8;
export function createSpringArray(count) {
  return new Float32Array(count * S_STRIDE);
}

export const B_STRIDE = 4;
export function stepBudPivotSpring(arr, idx, k, c, forcePitch, forceRoll, dt, maxAngle) {
  const off = idx * B_STRIDE;
  let pitch = Number.isFinite(arr[off]) ? arr[off] : 0;
  let roll = Number.isFinite(arr[off + 1]) ? arr[off + 1] : 0;
  let pv = Number.isFinite(arr[off + 2]) ? arr[off + 2] : 0;
  let rv = Number.isFinite(arr[off + 3]) ? arr[off + 3] : 0;

  const fp = Number.isFinite(forcePitch) ? clamp(forcePitch, -36, 36) : 0;
  const fr = Number.isFinite(forceRoll) ? clamp(forceRoll, -36, 36) : 0;
  const ap = -k * pitch - c * pv + fp;
  const ar = -k * roll - c * rv + fr;
  const maxVel = maxAngle * 14;
  pv = clamp(pv + ap * dt, -maxVel, maxVel);
  rv = clamp(rv + ar * dt, -maxVel, maxVel);
  pitch += pv * dt;
  roll += rv * dt;

  if (pitch >= maxAngle && pv > 0) pv *= 0.35;
  else if (pitch <= -maxAngle && pv < 0) pv *= 0.35;
  if (roll >= maxAngle && rv > 0) rv *= 0.35;
  else if (roll <= -maxAngle && rv < 0) rv *= 0.35;

  arr[off] = clamp(pitch, -maxAngle, maxAngle);
  arr[off + 1] = clamp(roll, -maxAngle, maxAngle);
  arr[off + 2] = pv;
  arr[off + 3] = rv;
}

export function stepSpring(arr, idx, k, c, forceX, forceY, forceZ, forceBend, dt, maxDisp, maxBend) {
  const off = idx * S_STRIDE;
  const dx = Number.isFinite(arr[off]) ? arr[off] : 0;
  const dy = Number.isFinite(arr[off + 1]) ? arr[off + 1] : 0;
  const dz = Number.isFinite(arr[off + 2]) ? arr[off + 2] : 0;
  let vx = Number.isFinite(arr[off + 3]) ? arr[off + 3] : 0;
  let vy = Number.isFinite(arr[off + 4]) ? arr[off + 4] : 0;
  let vz = Number.isFinite(arr[off + 5]) ? arr[off + 5] : 0;
  const bend = Number.isFinite(arr[off + 6]) ? arr[off + 6] : 0;
  let bv = Number.isFinite(arr[off + 7]) ? arr[off + 7] : 0;

  const fx = Number.isFinite(forceX) ? clamp(forceX, -28, 28) : 0;
  const fy = Number.isFinite(forceY) ? clamp(forceY, -28, 28) : 0;
  const fz = Number.isFinite(forceZ) ? clamp(forceZ, -28, 28) : 0;
  const fb = Number.isFinite(forceBend) ? clamp(forceBend, -42, 42) : 0;

  const ax = -k * dx - c * vx + fx;
  const ay = -k * dy - c * vy + fy;
  const az = -k * dz - c * vz + fz;
  const ab = -k * 1.15 * bend - c * 1.05 * bv + fb;

  const maxVel = maxDisp * 12;
  const maxBVel = maxBend * 14;
  vx = clamp(vx + ax * dt, -maxVel, maxVel);
  vy = clamp(vy + ay * dt, -maxVel, maxVel);
  vz = clamp(vz + az * dt, -maxVel, maxVel);
  bv = clamp(bv + ab * dt, -maxBVel, maxBVel);

  const nx = dx + vx * dt;
  const ny = dy + vy * dt;
  const nz = dz + vz * dt;
  const nb = bend + bv * dt;

  if (nx >= maxDisp && vx > 0) vx *= 0.35;
  else if (nx <= -maxDisp && vx < 0) vx *= 0.35;
  if (ny >= maxDisp && vy > 0) vy *= 0.35;
  else if (ny <= -maxDisp && vy < 0) vy *= 0.35;
  if (nz >= maxDisp && vz > 0) vz *= 0.35;
  else if (nz <= -maxDisp && vz < 0) vz *= 0.35;
  if (nb >= maxBend && bv > 0) bv *= 0.35;
  else if (nb <= -maxBend && bv < 0) bv *= 0.35;

  arr[off] = clamp(nx, -maxDisp, maxDisp);
  arr[off + 1] = clamp(ny, -maxDisp, maxDisp);
  arr[off + 2] = clamp(nz, -maxDisp, maxDisp);
  arr[off + 3] = vx;
  arr[off + 4] = vy;
  arr[off + 5] = vz;
  arr[off + 6] = clamp(nb, -maxBend, maxBend);
  arr[off + 7] = bv;
}

export function createFloraEngine(initialWidth = 1440, initialHeight = 900) {
  let cols = 0;
  let rows = 0;
  let cellW = 4.2;
  let cellH = 5.2;
  let bufW = 0;
  let bufH = 0;

  let zBuf = new Float32Array(0);
  let rBuf = new Uint8Array(0);
  let gBuf = new Uint8Array(0);
  let bBuf = new Uint8Array(0);
  let aBuf = new Uint8Array(0);
  let kindBuf = new Uint8Array(0);
  let dirBuf = new Float32Array(0);

  const GLYPH_SCALE = 2;
  const spriteCanvas = document.createElement("canvas");
  const spriteCtx = spriteCanvas.getContext("2d", { willReadFrequently: true });
  const glyphDX = new Array(ATLAS_CHARS.length);
  const glyphDY = new Array(ATLAS_CHARS.length);
  const glyphAlpha = new Array(ATLAS_CHARS.length);
  let glyphPadX = 4;
  let glyphPadY = 5;

  const BB_SPRITE_CHARS = ["*", "·", "˚", "✦", "✿", "+"];
  const BB_CHAR_MAP = { "*": 0, "·": 1, "˚": 2, "✦": 3, "✿": 4, "+": 5 };
  const bbSpriteDX = new Array(BB_SPRITE_CHARS.length);
  const bbSpriteDY = new Array(BB_SPRITE_CHARS.length);
  const bbSpriteAlpha = new Array(BB_SPRITE_CHARS.length);
  let bbPadX = 6;
  let bbPadY = 7;

  const frameCanvas = document.createElement("canvas");
  const frameCtx = frameCanvas.getContext("2d");
  let frameImageData = null;
  let frameData = new Uint8ClampedArray(0);
  let frameU32 = new Uint32Array(0);
  let frameW = 0;
  let frameH = 0;
  let prevFx0 = 0, prevFy0 = 0, prevFx1 = -1, prevFy1 = -1;

  const brightCanvas = document.createElement("canvas");
  const brightCtx = brightCanvas.getContext("2d");
  let brightImageData = null;
  let brightU32 = new Uint32Array(0);
  let fontMist = "";
  let fontPollen = "";
  let fontDew = "";

  // Pre-allocated scratch vectors & meshes shared across all flower scenes (zero GC!)
  const rotOut = new Float32Array(3);
  const projOut = new Float32Array(3);
  const bezOut = new Float32Array(3);
  const tanOut = new Float32Array(3);
  const nTmp = new Float32Array(3);
  const frontTmp = new Float32Array(3);
  const sideW = new Float32Array(3);
  const viewWorldTmp = new Float32Array(3);
  const anchorPosTmp = new Float32Array(3);
  const shadeOut = new Float32Array(6);

  const MAX_U = 13;
  const MAX_V = 9;
  const meshWX = new Float32Array(MAX_U * MAX_V);
  const meshWY = new Float32Array(MAX_U * MAX_V);
  const meshWZ = new Float32Array(MAX_U * MAX_V);
  const meshPX = new Float32Array(MAX_U * MAX_V);
  const meshPY = new Float32Array(MAX_U * MAX_V);
  const meshPZ = new Float32Array(MAX_U * MAX_V);
  const meshNX = new Float32Array(MAX_U * MAX_V);
  const meshNY = new Float32Array(MAX_U * MAX_V);
  const meshNZ = new Float32Array(MAX_U * MAX_V);
  const meshU = new Float32Array(MAX_U * MAX_V);
  const meshV = new Float32Array(MAX_U * MAX_V);

  const MAX_RING = 18;
  const tubeLX = new Float32Array(MAX_RING);
  const tubeLY = new Float32Array(MAX_RING);
  const tubeLZ = new Float32Array(MAX_RING);
  const tubeMX = new Float32Array(MAX_RING);
  const tubeMY = new Float32Array(MAX_RING);
  const tubeMZ = new Float32Array(MAX_RING);
  const tubeRX = new Float32Array(MAX_RING);
  const tubeRY = new Float32Array(MAX_RING);
  const tubeRZ = new Float32Array(MAX_RING);
  const tubeT = new Float32Array(MAX_RING);

  function buildGlyphAtlas(cw, ch) {
    const gW = Math.ceil(cw * GLYPH_SCALE) + 4;
    const gH = Math.ceil(ch * GLYPH_SCALE) + 4;
    glyphPadX = (gW >> 1) + 1;
    glyphPadY = (gH >> 1) + 1;
    spriteCanvas.width = gW;
    spriteCanvas.height = gH;
    const halfX = gW * 0.5;
    const halfY = gH * 0.5;
    const fSize = (ch * GLYPH_SCALE * 1.18).toFixed(2);
    spriteCtx.font = `600 ${fSize}px ${FONT_FAMILY}`;
    spriteCtx.textAlign = "center";
    spriteCtx.textBaseline = "middle";
    spriteCtx.fillStyle = "#ffffff";

    for (let gi = 0; gi < ATLAS_CHARS.length; gi++) {
      spriteCtx.clearRect(0, 0, gW, gH);
      spriteCtx.fillText(ATLAS_CHARS[gi], halfX, halfY);
      const data = spriteCtx.getImageData(0, 0, gW, gH).data;

      let maxA = 0;
      let count = 0;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] > maxA) maxA = data[i];
        if (data[i] > 8) count++;
      }
      const boost = maxA > 0 && maxA < 235 ? 245 / Math.max(maxA, 120) : 1.0;

      const dxs = new Int8Array(count);
      const dys = new Int8Array(count);
      const als = new Uint8Array(count);
      let k = 0;
      const cx0 = Math.floor(halfX);
      const cy0 = Math.floor(halfY);
      for (let y = 0; y < gH; y++) {
        for (let x = 0; x < gW; x++) {
          const a = data[(y * gW + x) * 4 + 3];
          if (a > 8) {
            dxs[k] = x - cx0;
            dys[k] = y - cy0;
            als[k] = Math.min(255, Math.round(a * boost));
            k++;
          }
        }
      }
      glyphDX[gi] = dxs;
      glyphDY[gi] = dys;
      glyphAlpha[gi] = als;
    }

    // Pre-bake 2x supersampled Baby's Breath floret sprites (zero per-frame fillText overhead)
    const fW = gW + 6;
    const fH = gH + 6;
    bbPadX = (fW >> 1) + 1;
    bbPadY = (fH >> 1) + 1;
    spriteCanvas.width = fW;
    spriteCanvas.height = fH;
    const fHalfX = fW * 0.5;
    const fHalfY = fH * 0.5;
    const fCx0 = Math.floor(fHalfX);
    const fCy0 = Math.floor(fHalfY);
    const flFontSize = (ch * GLYPH_SCALE * 1.48).toFixed(2);
    spriteCtx.font = `600 ${flFontSize}px ${FONT_FAMILY}`;
    spriteCtx.textAlign = "center";
    spriteCtx.textBaseline = "middle";
    spriteCtx.fillStyle = "#ffffff";

    for (let bi = 0; bi < BB_SPRITE_CHARS.length; bi++) {
      spriteCtx.clearRect(0, 0, fW, fH);
      spriteCtx.fillText(BB_SPRITE_CHARS[bi], fHalfX, fHalfY);
      const data = spriteCtx.getImageData(0, 0, fW, fH).data;
      let maxA = 0, count = 0;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] > maxA) maxA = data[i];
        if (data[i] > 10) count++;
      }
      const boost = maxA > 0 && maxA < 235 ? 245 / Math.max(maxA, 120) : 1.0;
      const dxs = new Int8Array(count);
      const dys = new Int8Array(count);
      const als = new Uint8Array(count);
      let k = 0;
      for (let y = 0; y < fH; y++) {
        for (let x = 0; x < fW; x++) {
          const a = data[(y * fW + x) * 4 + 3];
          if (a > 10) {
            dxs[k] = x - fCx0;
            dys[k] = y - fCy0;
            als[k] = Math.min(255, Math.round(a * boost));
            k++;
          }
        }
      }
      bbSpriteDX[bi] = dxs;
      bbSpriteDY[bi] = dys;
      bbSpriteAlpha[bi] = als;
    }
  }

  const dustMotes = Array.from({ length: 12 }, (_, i) => ({
    xNorm: hash2D(i, 1, 71),
    yNorm: hash2D(i, 2, 71),
    speedY: 0.007 + hash2D(i, 3, 71) * 0.011,
    phase: hash2D(i, 4, 71) * Math.PI * 2,
    alpha: 0.16 + hash2D(i, 5, 71) * 0.22,
    glyph: i % 3 === 0 ? "·" : ".",
  }));

  const baseMistMotes = Array.from({ length: 14 }, (_, i) => ({
    wx: (hash2D(i, 11, 103) - 0.5) * 0.24,
    wy: hash2D(i, 12, 103) * 0.075 - 0.01,
    wz: (hash2D(i, 13, 103) - 0.5) * 0.08,
    phase: hash2D(i, 14, 103) * Math.PI * 2,
    alpha: 0.18 + hash2D(i, 15, 103) * 0.24,
    glyph: i % 3 === 0 ? "·" : i % 3 === 1 ? "." : ",",
  }));

  // Zero-GC Physics Pollen & Petal-Dust Pool
  const MAX_POLLEN = 90;
  const pollenActive = new Uint8Array(MAX_POLLEN);
  const pollenX = new Float32Array(MAX_POLLEN);
  const pollenY = new Float32Array(MAX_POLLEN);
  const pollenZ = new Float32Array(MAX_POLLEN);
  const pollenVx = new Float32Array(MAX_POLLEN);
  const pollenVy = new Float32Array(MAX_POLLEN);
  const pollenVz = new Float32Array(MAX_POLLEN);
  const pollenAge = new Float32Array(MAX_POLLEN);
  const pollenLife = new Float32Array(MAX_POLLEN);
  const pollenKind = new Uint8Array(MAX_POLLEN);
  const pollenGlyph = new Uint8Array(MAX_POLLEN);
  const pollenPhase = new Float32Array(MAX_POLLEN);
  const pollenFreq = new Float32Array(MAX_POLLEN);
  const pollenAmp = new Float32Array(MAX_POLLEN);
  let pollenCursor = 0;
  let pollenRandIdx = 1;
  let activePollenCount = 0;
  const POLLEN_GLYPHS = ["*", "·", ".", "+"];
  const POLLEN_COLORS = [
    "#fbbf24", "#f59e0b", "#fef3c7", // Lily gold (0..2)
    "#ffd6e0", "#ffb7c5", "#fff5f8", // Pink carnation dust (3..5)
    "#f87171", "#ef4444", "#fca5a5", // Crimson red carnation dust (6..8)
    "#f8fafc", "#e2e8f0", "#ffffff", // Ivory white carnation dust (9..11)
    "#fda4af", "#f87171", "#f8fafc", // Mixed carnation bouquet dust (12..14)
    "#f43f5e", "#fbcfe8", "#f8fafc", // Velvet & blush bouquet / blush Baby's Breath (15..17)
    "#fde047", "#fef08a", "#ffffff", // Sunlit gold & ivory bouquet / champagne Baby's Breath (18..20)
    "#d8b4fe", "#fbcfe8", "#bae6fd", // Twilight pastel / lilac Baby's Breath (21..23)
    "#fbcfe8", "#fde68a", "#bae6fd", // Rainbow pastel Baby's Breath (24..26)
  ];

  // Zero-GC depth-tested starry Baby's Breath floret pool
  const MAX_FLORETS = 460;
  const floretWX = new Float32Array(MAX_FLORETS);
  const floretWY = new Float32Array(MAX_FLORETS);
  const floretWZ = new Float32Array(MAX_FLORETS);
  const floretColor = new Array(MAX_FLORETS);
  const floretR = new Uint8Array(MAX_FLORETS);
  const floretG = new Uint8Array(MAX_FLORETS);
  const floretB = new Uint8Array(MAX_FLORETS);
  const floretAlpha = new Float32Array(MAX_FLORETS);
  const floretSize = new Uint8Array(MAX_FLORETS);
  const floretGlyph = new Array(MAX_FLORETS);
  const floretSX = new Float32Array(MAX_FLORETS);
  const floretSY = new Float32Array(MAX_FLORETS);
  const floretVis = new Uint8Array(MAX_FLORETS);
  let floretCount = 0;

  function spawnPollenBurst(bx, by, bz, ptrVx, ptrVy, bloomScale, count, paletteOffset = 0) {
    const pushVx = clamp((ptrVx || 0) * 0.00024, -0.22, 0.22);
    const pushVy = clamp(-(ptrVy || 0) * 0.00016, -0.10, 0.14);
    for (let k = 0; k < count; k++) {
      const idx = pollenCursor;
      pollenCursor = (pollenCursor + 1) % MAX_POLLEN;
      const r1 = hash2D(pollenRandIdx, k + 1, 211) - 0.5;
      const r2 = hash2D(pollenRandIdx, k + 7, 223) - 0.5;
      const r3 = hash2D(pollenRandIdx, k + 13, 229);
      const r4 = hash2D(pollenRandIdx, k + 19, 233);
      const r5 = hash2D(pollenRandIdx, k + 29, 239);
      pollenRandIdx = (pollenRandIdx + 1) & 4095;

      pollenActive[idx] = 1;
      pollenX[idx] = bx + r1 * bloomScale * 0.48;
      pollenY[idx] = by + r2 * bloomScale * 0.34;
      pollenZ[idx] = bz + (r3 - 0.35) * bloomScale * 0.32 + 0.03;
      pollenVx[idx] = pushVx * (0.55 + r3 * 0.9) + r1 * 0.16;
      pollenVy[idx] = pushVy + 0.03 + r4 * 0.065;
      pollenVz[idx] = (r3 - 0.5) * 0.08;
      pollenAge[idx] = 0;
      pollenLife[idx] = 4.5 + r4 * 2.5;
      pollenKind[idx] = paletteOffset + (k % 3 === 2 ? 2 : r3 > 0.42 ? 0 : 1);
      pollenGlyph[idx] = (k + ((r4 * 4) | 0)) & 3;
      pollenPhase[idx] = r5 * Math.PI * 2;
      pollenFreq[idx] = 1.6 + r3 * 2.2;
      pollenAmp[idx] = 0.045 + r5 * 0.070;
    }
  }

  let layout = { width: initialWidth, height: initialHeight, scale: 600, originX: 720, originY: 840, xStretch: 1 };
  let activeLayoutProfile = { scaleDivW: 0.84, scaleDivH: 1.02, maxScale: 720 };
  let elapsed = 0;

  const ORBIT_YAW_MIN = -1.15;
  const ORBIT_YAW_MAX = 1.15;
  const ORBIT_PITCH_MIN = -0.52;
  const ORBIT_PITCH_MAX = 0.68;

  let orbitYaw = 0;
  let orbitPitch = 0;
  let orbitYawVel = 0;
  let orbitPitchVel = 0;
  let orbitSpringZero = false;
  let parallaxYaw = 0;
  let parallaxPitch = 0;

  const cam = {
    sinYaw: 0,
    cosYaw: 1,
    sinPitch: 0,
    cosPitch: 1,
  };

  function syncCameraTrig() {
    const totalYaw = orbitYaw + parallaxYaw;
    const totalPitch = orbitPitch + parallaxPitch;
    cam.sinYaw = Math.sin(totalYaw);
    cam.cosYaw = Math.cos(totalYaw);
    cam.sinPitch = Math.sin(totalPitch);
    cam.cosPitch = Math.cos(totalPitch);
  }

  function allocateBuffers(width, height) {
    if (width >= 1280) {
      cellW = 3.5;
    } else if (width >= 768) {
      cellW = 3.65;
    } else {
      cellW = clamp(width / 122, 3.05, 3.2);
    }
    cellH = cellW * (4.35 / 3.5);

    const nextCols = Math.max(24, Math.ceil(width / cellW));
    const nextRows = Math.max(24, Math.ceil(height / cellH));
    const nextFrameW = Math.max(48, Math.ceil(width * GLYPH_SCALE));
    const nextFrameH = Math.max(48, Math.ceil(height * GLYPH_SCALE));

    if (nextCols === cols && nextRows === rows && nextFrameW === frameW && nextFrameH === frameH) {
      return;
    }

    cols = nextCols;
    rows = nextRows;
    bufW = cols;
    bufH = rows;

    const total = bufW * bufH;
    zBuf = new Float32Array(total);
    rBuf = new Uint8Array(total);
    gBuf = new Uint8Array(total);
    bBuf = new Uint8Array(total);
    aBuf = new Uint8Array(total);
    kindBuf = new Uint8Array(total);
    dirBuf = new Float32Array(total);

    frameW = nextFrameW;
    frameH = nextFrameH;
    frameCanvas.width = frameW;
    frameCanvas.height = frameH;
    frameImageData = frameCtx.createImageData(frameW, frameH);
    frameData = frameImageData.data;
    frameU32 = new Uint32Array(frameData.buffer);
    frameU32.fill(BG_U32);
    prevFx0 = 0; prevFy0 = 0; prevFx1 = -1; prevFy1 = -1;

    buildGlyphAtlas(cellW, cellH);

    brightCanvas.width = Math.max(16, Math.floor(cols / 3));
    brightCanvas.height = Math.max(16, Math.floor(rows / 3));
    brightImageData = brightCtx.createImageData(brightCanvas.width, brightCanvas.height);
    brightU32 = new Uint32Array(brightImageData.data.buffer);

    fontMist = `500 ${(cellH * 1.35).toFixed(1)}px ${FONT_FAMILY}`;
    fontPollen = `600 ${(cellH * 1.65).toFixed(1)}px ${FONT_FAMILY}`;
    fontDew = `600 ${(cellH * 2.05).toFixed(1)}px ${FONT_FAMILY}`;
  }

  function computeLayout(width, height, profile = activeLayoutProfile) {
    const isPortrait = height > width * 1.15;
    const maxW = width * (isPortrait ? 0.86 : 0.72);
    const maxH = height * (isPortrait ? 0.72 : 0.72);
    const divW = profile && profile.scaleDivW ? profile.scaleDivW : 0.84;
    const divH = profile && profile.scaleDivH ? profile.scaleDivH : 1.02;
    const maxS = profile && profile.maxScale ? profile.maxScale : 720;
    const scale = clamp(Math.min(maxW / divW, maxH / divH), 250, maxS);
    const xStretch = isPortrait ? 0.90 : 1.05;

    return {
      width,
      height,
      scale,
      xStretch,
      originX: width * 0.5,
      originY: height * (isPortrait ? 0.83 : 0.88),
    };
  }

  function setLayoutProfile(profile) {
    if (profile) {
      activeLayoutProfile = profile;
      layout = computeLayout(layout.width, layout.height, activeLayoutProfile);
    }
  }

  function resize(width, height, profile = activeLayoutProfile) {
    if (profile) activeLayoutProfile = profile;
    allocateBuffers(width, height);
    layout = computeLayout(width, height, activeLayoutProfile);
  }

  function sampleBreeze(time, yNorm, phase) {
    const travel = yNorm * 2.4;
    const w1 = Math.sin(time * 0.86 - travel + phase) * 0.64;
    const w2 = Math.sin(time * 1.72 - travel * 1.45 + phase * 1.7) * 0.26;
    const w3 = Math.cos(time * 2.58 - travel * 0.8 + phase * 0.8) * 0.10;
    const anchor = Math.pow(clamp(yNorm, 0, 1.15), 1.48);
    return (w1 + w2 + w3) * 0.034 * anchor;
  }

  function projectToScreenInto(wx, wy, wz, out) {
    const y1 = wy - 0.45;
    const y2 = y1 * cam.cosPitch - wz * cam.sinPitch;
    const z2 = y1 * cam.sinPitch + wz * cam.cosPitch;
    const vx = wx * cam.cosYaw + z2 * cam.sinYaw;
    const vy = y2 + 0.45;
    const vz = -wx * cam.sinYaw + z2 * cam.cosYaw;
    const persp = 1 / (1 - vz * 0.18);
    out[0] = layout.originX + vx * layout.xStretch * layout.scale * persp;
    out[1] = layout.originY - vy * layout.scale * persp;
    out[2] = vz;
    return out;
  }

  function projectToBufferInto(wx, wy, wz, out) {
    projectToScreenInto(wx, wy, wz, projOut);
    out[0] = projOut[0] / cellW;
    out[1] = projOut[1] / cellH;
    out[2] = projOut[2];
    return out;
  }

  const brushOut = new Float32Array(4);
  function computeBrushForce(sx, sy, interaction, radius, pushStrength, dragStrength, speedRef = 780) {
    let fsx = 0, fsy = 0, fsz = 0, fbend = 0;

    if (interaction && interaction.pointerActive) {
      const dx = sx - interaction.pointerX;
      const dy = sy - interaction.pointerY;
      const distSq = dx * dx + dy * dy;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq) || 1;
        const falloff = Math.pow(1 - dist / radius, 1.45);
        const rx = dx / dist;
        const ry = -dy / dist;

        const vx = interaction.ptrVx || 0;
        const vy = interaction.ptrVy || 0;
        const speed = Math.hypot(vx, vy);

        let partX = rx;
        let partY = ry;
        let dragX = 0;
        let dragY = 0;

        if (speed > 12) {
          const ux = vx / speed;
          const uy = -vy / speed;
          let px = -uy;
          let py = ux;
          if (rx * px + ry * py < 0) {
            px = -px;
            py = -py;
          }
          partX = rx * 0.55 + px * 0.65;
          partY = ry * 0.55 + py * 0.65;

          const speedFactor = Math.tanh(speed / speedRef) * 1.25;
          dragX = ux * dragStrength * speedFactor * falloff;
          dragY = uy * dragStrength * speedFactor * falloff;
        }

        fsx += partX * pushStrength * falloff + dragX;
        fsy += partY * pushStrength * 0.52 * falloff + dragY * 0.52;
        fsz -= pushStrength * 0.62 * falloff;
        fbend += (partX * 0.9 + dragX * 0.6) * 1.8 * falloff;
      }
    }

    if (interaction && interaction.ripples) {
      for (let i = 0; i < interaction.ripples.length; i++) {
        const rp = interaction.ripples[i];
        const dx = sx - rp.x;
        const dy = sy - rp.y;
        const dist = Math.hypot(dx, dy) || 1;
        const waveR = rp.age * 320;
        const ringW = 95;
        const ringDist = Math.abs(dist - waveR);
        if (ringDist < ringW) {
          const env = (1 - ringDist / ringW) * (1 - rp.age / rp.maxAge);
          fsx += (dx / dist) * pushStrength * 0.55 * env;
          fsy += (-dy / dist) * pushStrength * 0.30 * env;
          fsz -= pushStrength * 0.45 * env;
          fbend += (dx / dist) * 0.9 * env;
        }
      }
    }

    viewToWorldVecInto(fsx, fsy, fsz, cam.sinPitch, cam.cosPitch, cam.sinYaw, cam.cosYaw, viewWorldTmp);
    brushOut[0] = viewWorldTmp[0];
    brushOut[1] = viewWorldTmp[1];
    brushOut[2] = viewWorldTmp[2];
    brushOut[3] = fbend;
    return brushOut;
  }

  let dirtyMinX = 0, dirtyMaxX = 0, dirtyMinY = 0, dirtyMaxY = 0;

  function rasterizeTri(x0, y0, z0, x1, y1, z1, x2, y2, z2, shadeFn) {
    const area = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
    if (area > -0.025 && area < 0.025) {
      return;
    }

    const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2)));
    const maxX = Math.min(bufW - 1, Math.ceil(Math.max(x0, x1, x2)));
    const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2)));
    const maxY = Math.min(bufH - 1, Math.ceil(Math.max(y0, y1, y2)));
    if (minX > maxX || minY > maxY) {
      return;
    }

    if (minX < dirtyMinX) dirtyMinX = minX;
    if (maxX > dirtyMaxX) dirtyMaxX = maxX;
    if (minY < dirtyMinY) dirtyMinY = minY;
    if (maxY > dirtyMaxY) dirtyMaxY = maxY;

    const invArea = 1 / area;
    const dw0dx = (y1 - y2) * invArea;
    const dw0dy = (x2 - x1) * invArea;
    const dw1dx = (y2 - y0) * invArea;
    const dw1dy = (x0 - x2) * invArea;

    const startX = minX + 0.5;
    const startY = minY + 0.5;
    let w0Row = ((x1 - startX) * (y2 - startY) - (y1 - startY) * (x2 - startX)) * invArea;
    let w1Row = ((x2 - startX) * (y0 - startY) - (y2 - startY) * (x0 - startX)) * invArea;

    for (let py = minY; py <= maxY; py++) {
      const rowOffset = py * bufW;
      let w0 = w0Row;
      let w1 = w1Row;
      for (let px = minX; px <= maxX; px++) {
        const w2 = 1 - w0 - w1;
        if (w0 >= -0.02 && w1 >= -0.02 && w2 >= -0.02) {
          const z = w0 * z0 + w1 * z1 + w2 * z2;
          const idx = rowOffset + px;
          if (z > zBuf[idx] && shadeFn(w0, w1, w2)) {
            zBuf[idx] = z;
            rBuf[idx] = shadeOut[0] | 0;
            gBuf[idx] = shadeOut[1] | 0;
            bBuf[idx] = shadeOut[2] | 0;
            aBuf[idx] = shadeOut[3] | 0;
            kindBuf[idx] = shadeOut[4] | 0;
            dirBuf[idx] = shadeOut[5];
          }
        }
        w0 += dw0dx;
        w1 += dw1dx;
      }
      w0Row += dw0dy;
      w1Row += dw1dy;
    }
  }

  let _tubeIsFil = false, _tubeFadeBase = false, _tubeAng = 0, _tubeTa = 0, _tubeTb = 0, _tubeSideMode = 0;
  let _tubeIsGlaucous = false, _tubeNode0 = -1, _tubeNode1 = -1;
  function shadeTubeHoisted(w0, w1, w2) {
    const u = w0 * _tubeTa + (w1 + w2) * _tubeTb;
    let v;
    if (_tubeSideMode === 0) v = -w0;
    else if (_tubeSideMode === 1) v = -(w0 + w2);
    else if (_tubeSideMode === 2) v = w1 + w2;
    else v = w1;

    if (_tubeIsFil) {
      const cyl = clamp(0.95 - (v < 0 ? -v : v) * 0.16, 0.72, 1.0);
      const m = smoothstep(0.08, 0.88, u);
      shadeOut[0] = clamp(lerp(COL_FILAMENT_BASE[0], COL_FILAMENT_TIP[0], m) * cyl, 0, 255);
      shadeOut[1] = clamp(lerp(COL_FILAMENT_BASE[1], COL_FILAMENT_TIP[1], m) * cyl, 0, 255);
      shadeOut[2] = clamp(lerp(COL_FILAMENT_BASE[2], COL_FILAMENT_TIP[2], m) * cyl, 0, 255);
      shadeOut[3] = 255;
      shadeOut[4] = KIND_FILAMENT;
      shadeOut[5] = _tubeAng;
      return true;
    }
    const rib = 0.5 + 0.5 * Math.cos(v * Math.PI * 2.6);
    const light = clamp(0.52 - v * 0.44 + rib * 0.22, 0.18, 1.0);
    const cDeep = _tubeIsGlaucous ? COL_CARN_STEM_DEEP : COL_STEM_DEEP;
    const cMid = _tubeIsGlaucous ? COL_CARN_STEM_MID : COL_STEM_MID;
    const cHigh = _tubeIsGlaucous ? COL_CARN_STEM_HIGH : COL_STEM_HIGH;
    let r = lerp(cDeep[0], cMid[0], light);
    let g = lerp(cDeep[1], cMid[1], light);
    let b = lerp(cDeep[2], cMid[2], light);
    let nodeCollar = 0;
    if (_tubeNode0 > 0) {
      const d0 = u - _tubeNode0;
      if (d0 > -0.04 && d0 < 0.04) nodeCollar = Math.max(nodeCollar, 1 - Math.abs(d0) * 25);
    }
    if (_tubeNode1 > 0) {
      const d1 = u - _tubeNode1;
      if (d1 > -0.04 && d1 < 0.04) nodeCollar = Math.max(nodeCollar, 1 - Math.abs(d1) * 25);
    }
    if (light > 0.68 || nodeCollar > 0.05) {
      const h = clamp((light > 0.68 ? (light - 0.68) * 3.0 : 0) + nodeCollar * 0.48, 0, 0.92);
      r = lerp(r, cHigh[0], h);
      g = lerp(g, cHigh[1], h);
      b = lerp(b, cHigh[2], h);
    }
    let alphaOut = 255;
    if (_tubeFadeBase && u < 0.135) {
      const bf = smoothstep(0.006, 0.13, u);
      r = lerp(5, r, bf);
      g = lerp(5, g, bf);
      b = lerp(7, b, bf);
      alphaOut = Math.round(lerp(24, 255, bf));
    }
    shadeOut[0] = r; shadeOut[1] = g; shadeOut[2] = b;
    shadeOut[3] = alphaOut;
    shadeOut[4] = KIND_STEM;
    shadeOut[5] = _tubeAng;
    return true;
  }

  function drawTube(p0, p1, p2, p3, growT, rBase, rTip, segs, isFilament, fadeBase = false, isGlaucous = false, nodeTs = null) {
    if (growT <= 0.02) {
      return;
    }
    const steps = Math.min(MAX_RING - 1, Math.max(3, Math.ceil(segs * growT)));
    const minRadWorld = (isFilament ? 0.56 : 0.62) * (cellW / Math.max(layout.scale, 1));
    const zBias = isFilament ? 0.024 : 0;
    const node0 = nodeTs && nodeTs.length > 0 ? nodeTs[0] : -1;
    const node1 = nodeTs && nodeTs.length > 1 ? nodeTs[1] : -1;

    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * growT;
      evalCubicInto(p0, p1, p2, p3, t, bezOut);
      evalCubicTanInto(p0, p1, p2, p3, t, tanOut);
      normalizeVec(tanOut[0], tanOut[1], tanOut[2], tanOut);

      const ty2 = tanOut[1] * cam.cosPitch - tanOut[2] * cam.sinPitch;
      const tz2 = tanOut[1] * cam.sinPitch + tanOut[2] * cam.cosPitch;
      const vtx = tanOut[0] * cam.cosYaw + tz2 * cam.sinYaw;
      const vty = ty2;
      const vtz = -tanOut[0] * cam.sinYaw + tz2 * cam.cosYaw;

      let vsx = vty;
      let vsy = -vtx;
      const vslen = Math.hypot(vsx, vsy);
      if (vslen < 0.08) {
        vsx = 1;
        vsy = 0;
      } else {
        vsx /= vslen;
        vsy /= vslen;
      }
      const fvx = vsy * vtz;
      const fvy = -vsx * vtz;
      const fvz = vsx * vty - vsy * vtx;
      const flen = Math.hypot(fvx, fvy, fvz) || 1;

      viewToWorldVecInto(vsx, vsy, 0, cam.sinPitch, cam.cosPitch, cam.sinYaw, cam.cosYaw, sideW);
      viewToWorldVecInto(fvx / flen, fvy / flen, fvz / flen, cam.sinPitch, cam.cosPitch, cam.sinYaw, cam.cosYaw, frontTmp);

      let rad = Math.max(lerp(rBase, rTip, t), minRadWorld);
      if (node0 > 0) {
        const dn = (t - node0) / 0.032;
        if (dn > -2.5 && dn < 2.5) rad *= 1 + 0.40 * Math.exp(-dn * dn);
      }
      if (node1 > 0) {
        const dn = (t - node1) / 0.032;
        if (dn > -2.5 && dn < 2.5) rad *= 1 + 0.40 * Math.exp(-dn * dn);
      }
      if (fadeBase && t < 0.12) {
        const taper = lerp(0.32, 1.0, smoothstep(0.0, 0.11, t));
        rad = Math.max(lerp(rBase, rTip, t) * taper, minRadWorld * lerp(0.35, 1.0, smoothstep(0.0, 0.09, t)));
      }
      projectToBufferInto(bezOut[0] - sideW[0] * rad, bezOut[1] - sideW[1] * rad, bezOut[2] - sideW[2] * rad, nTmp);
      tubeLX[i] = nTmp[0]; tubeLY[i] = nTmp[1]; tubeLZ[i] = nTmp[2] + zBias;

      projectToBufferInto(
        bezOut[0] + frontTmp[0] * rad,
        bezOut[1] + frontTmp[1] * rad,
        bezOut[2] + frontTmp[2] * rad,
        nTmp
      );
      tubeMX[i] = nTmp[0]; tubeMY[i] = nTmp[1]; tubeMZ[i] = nTmp[2] + zBias;

      projectToBufferInto(bezOut[0] + sideW[0] * rad, bezOut[1] + sideW[1] * rad, bezOut[2] + sideW[2] * rad, nTmp);
      tubeRX[i] = nTmp[0]; tubeRY[i] = nTmp[1]; tubeRZ[i] = nTmp[2] + zBias;

      tubeT[i] = t;
    }

    _tubeIsFil = isFilament;
    _tubeFadeBase = fadeBase;
    _tubeIsGlaucous = isGlaucous;
    _tubeNode0 = node0;
    _tubeNode1 = node1;
    for (let i = 0; i < steps; i++) {
      _tubeAng = Math.atan2((tubeMY[i + 1] - tubeMY[i]) * cellH, (tubeMX[i + 1] - tubeMX[i]) * cellW);
      _tubeTa = tubeT[i];
      _tubeTb = tubeT[i + 1];

      _tubeSideMode = 0;
      rasterizeTri(
        tubeLX[i], tubeLY[i], tubeLZ[i],
        tubeMX[i], tubeMY[i], tubeMZ[i],
        tubeMX[i + 1], tubeMY[i + 1], tubeMZ[i + 1],
        shadeTubeHoisted
      );
      _tubeSideMode = 1;
      rasterizeTri(
        tubeLX[i], tubeLY[i], tubeLZ[i],
        tubeMX[i + 1], tubeMY[i + 1], tubeMZ[i + 1],
        tubeLX[i + 1], tubeLY[i + 1], tubeLZ[i + 1],
        shadeTubeHoisted
      );
      _tubeSideMode = 2;
      rasterizeTri(
        tubeMX[i], tubeMY[i], tubeMZ[i],
        tubeRX[i], tubeRY[i], tubeRZ[i],
        tubeRX[i + 1], tubeRY[i + 1], tubeRZ[i + 1],
        shadeTubeHoisted
      );
      _tubeSideMode = 3;
      rasterizeTri(
        tubeMX[i], tubeMY[i], tubeMZ[i],
        tubeRX[i + 1], tubeRY[i + 1], tubeRZ[i + 1],
        tubeMX[i + 1], tubeMY[i + 1], tubeMZ[i + 1],
        shadeTubeHoisted
      );
    }
  }

  let _lA = 0, _lB = 0, _lC = 0, _lAng = 0, _lGlaucous = false;
  function shadeLeafHoisted(w0, w1, w2) {
    const a = _lA, b = _lB, c = _lC;
    const u = w0 * meshU[a] + w1 * meshU[b] + w2 * meshU[c];
    const v = w0 * meshV[a] + w1 * meshV[b] + w2 * meshV[c];
    const absV = v < 0 ? -v : v;
    const isMidvein = absV < (_lGlaucous ? 0.22 : 0.14);
    const isEdgeHighlight = absV > 0.80;
    const vein = 0.5 + 0.5 * Math.cos(absV * Math.PI * 5.2);
    const foldShade = v < 0 ? 0.12 : -0.10;
    const light = clamp(0.54 + 0.30 * (1 - u * 0.35) + foldShade + vein * 0.12, 0.38, 1);

    const cDeep = _lGlaucous ? COL_GLAUC_DEEP : COL_STEM_DEEP;
    const cMid = _lGlaucous ? COL_GLAUC_MID : COL_STEM_MID;
    const cHigh = _lGlaucous ? COL_GLAUC_HIGH : COL_STEM_HIGH;
    let r = lerp(cDeep[0], cMid[0], light);
    let g = lerp(cDeep[1], cMid[1], light);
    let bCol = lerp(cDeep[2], cMid[2], light);
    if (isMidvein || isEdgeHighlight || light > 0.70) {
      const hi = isMidvein ? 0.68 : isEdgeHighlight ? 0.42 : (light - 0.70) * 1.7;
      r = lerp(r, cHigh[0], hi);
      g = lerp(g, cHigh[1], hi);
      bCol = lerp(bCol, cHigh[2], hi);
    }
    shadeOut[0] = r; shadeOut[1] = g; shadeOut[2] = bCol;
    shadeOut[3] = 255;
    shadeOut[4] = isMidvein ? KIND_MIDRIB : KIND_LEAF;
    shadeOut[5] = _lAng;
    return true;
  }

  function drawLeaf(leafIdx, anchorX, anchorY, anchorZ, spec, leafGrow, windTime, springPool) {
    if (leafGrow <= 0.04) {
      return;
    }
    const sOff = leafIdx * S_STRIDE;
    const spX = springPool[sOff];
    const spY = springPool[sOff + 1];
    const spZ = springPool[sOff + 2];
    const spBend = springPool[sOff + 6];
    _lGlaucous = !!spec.glaucous;

    const uSegs = spec.glaucous ? 7 : 9;
    const vCols = 5;
    const stride = vCols;
    const uncurl = smoothstep(0.0, 0.85, leafGrow);
    const windTip = Math.sin(windTime * 1.42 + spec.t * 4 + spec.side) * 0.018;
    const len = spec.len * leafGrow;
    const cosYaw = Math.cos(spec.yaw);
    const sinYaw = Math.sin(spec.yaw);

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const u2 = u * u;
      const archLift = spec.glaucous ? 0.52 : 0.36;
      const archY =
        Math.sin(u * Math.PI * 0.78) * len * archLift -
        u2 * spec.droop * len * lerp(0.3, 1.15, uncurl);
      const xReach = spec.side * u * len * (spec.glaucous ? 0.88 : 1.0);
      const zReach = Math.sin(u * Math.PI * 0.6) * len * 0.35 * sinYaw;
      const env = spec.glaucous
        ? clamp((1 - 0.54 * u) * smoothstep(0.0, 0.06, u + 0.06), 0.36, 1.0)
        : Math.sin(Math.pow(u, 0.56) * Math.PI) * (1 - 0.14 * u);
      const halfW = Math.max(spec.width * env * leafGrow, 0.004 * sinYaw);

      const cx = anchorX + xReach * cosYaw + (windTip + spX) * u2;
      const cy = anchorY + archY + windTip * 0.4 * u + spY * u2;
      const cz = anchorZ + zReach + spZ * u2;

      for (let iv = 0; iv < vCols; iv++) {
        const v = (iv / (vCols - 1)) * 2 - 1;
        const twist = spBend * u * 0.4;
        const bladeY = v * halfW * 0.56 + Math.abs(v) * halfW * 0.22 + v * twist * halfW;
        const bladeLat = v * halfW * 0.62;
        const bladeX = -spec.side * sinYaw * bladeLat * 0.65;
        const bladeZ = cosYaw * bladeLat;
        const idx = iu * stride + iv;
        projectToBufferInto(cx + bladeX, cy + bladeY, cz + bladeZ, nTmp);
        meshPX[idx] = nTmp[0];
        meshPY[idx] = nTmp[1];
        meshPZ[idx] = nTmp[2];
        meshWX[idx] = cx;
        meshWY[idx] = cy;
        meshU[idx] = u;
        meshV[idx] = v;
      }
    }

    for (let iu = 1; iu < uSegs; iu++) {
      const u = iu / uSegs;
      const env = spec.glaucous
        ? clamp((1 - 0.54 * u) * smoothstep(0.0, 0.06, u + 0.06), 0.36, 1.0)
        : Math.sin(Math.pow(u, 0.56) * Math.PI) * (1 - 0.14 * u);
      const minHalfSpanPx = spec.glaucous ? cellW * 0.64 * env * leafGrow : cellH * 1.50 * env * leafGrow;
      const i0 = iu * stride;
      const i4 = i0 + (vCols - 1);
      const dx = (meshPX[i4] - meshPX[i0]) * cellW;
      const dy = (meshPY[i4] - meshPY[i0]) * cellH;
      const spanPx = Math.hypot(dx, dy);
      if (spanPx < minHalfSpanPx * 2) {
        const mPrev = (iu - 1) * stride + 2;
        const mNext = (iu + 1) * stride + 2;
        const tx = (meshPX[mNext] - meshPX[mPrev]) * cellW;
        const ty = (meshPY[mNext] - meshPY[mPrev]) * cellH;
        const tl = Math.hypot(tx, ty) || 1;
        let pnx = -ty / tl;
        let pny = tx / tl;
        if (dx * pnx + dy * pny < 0) {
          pnx = -pnx;
          pny = -pny;
        }
        const needHalf = minHalfSpanPx - spanPx * 0.5;
        const midX = meshPX[i0 + 2];
        const midY = meshPY[i0 + 2];
        for (let iv = 0; iv < vCols; iv++) {
          const v = (iv / (vCols - 1)) * 2 - 1;
          const idx = i0 + iv;
          meshPX[idx] = lerp(meshPX[idx], midX + (meshPX[idx] - midX) + (pnx * v * needHalf) / cellW, 1.0);
          meshPY[idx] = lerp(meshPY[idx], midY + (meshPY[idx] - midY) + (pny * v * needHalf) / cellH, 1.0);
        }
      }
    }

    for (let iu = 0; iu < uSegs; iu++) {
      const cIdx0 = iu * stride + 2;
      const cIdx1 = (iu + 1) * stride + 2;
      _lAng = Math.atan2((meshPY[cIdx1] - meshPY[cIdx0]) * cellH, (meshPX[cIdx1] - meshPX[cIdx0]) * cellW);

      for (let iv = 0; iv < vCols - 1; iv++) {
        const iA = iu * stride + iv;
        const iB = iA + 1;
        const iC = (iu + 1) * stride + iv;
        const iD = iC + 1;

        _lA = iA; _lB = iB; _lC = iD;
        rasterizeTri(
          meshPX[iA], meshPY[iA], meshPZ[iA],
          meshPX[iB], meshPY[iB], meshPZ[iB],
          meshPX[iD], meshPY[iD], meshPZ[iD],
          shadeLeafHoisted
        );
        _lA = iA; _lB = iD; _lC = iC;
        rasterizeTri(
          meshPX[iA], meshPY[iA], meshPZ[iA],
          meshPX[iD], meshPY[iD], meshPZ[iD],
          meshPX[iC], meshPY[iC], meshPZ[iC],
          shadeLeafHoisted
        );
      }
    }
  }

  function applyDepthOcclusion() {
    const step = 1;
    const minY = Math.max(step, dirtyMinY);
    const maxY = Math.min(bufH - step - 1, dirtyMaxY);
    const minX = Math.max(step, dirtyMinX);
    const maxX = Math.min(bufW - step - 1, dirtyMaxX);

    for (let py = minY; py <= maxY; py++) {
      const row = py * bufW;
      for (let px = minX; px <= maxX; px++) {
        const idx = row + px;
        if (aBuf[idx] === 0) continue;
        const kd = kindBuf[idx];
        const isCarnPink = kd === KIND_CARN_PETAL || kd === KIND_CARN_EDGE;
        const isCarnRed = kd === KIND_CARN_RED_PETAL || kd === KIND_CARN_RED_EDGE;
        const isCarnWhite = kd === KIND_CARN_WHITE_PETAL || kd === KIND_CARN_WHITE_EDGE;
        const isCarn = isCarnPink || isCarnRed || isCarnWhite;
        const isRosePink = kd === KIND_ROSE_PETAL || kd === KIND_ROSE_EDGE;
        const isRoseRed = kd === KIND_ROSE_RED_PETAL || kd === KIND_ROSE_RED_EDGE;
        const isRoseWhite = kd === KIND_ROSE_WHITE_PETAL || kd === KIND_ROSE_WHITE_EDGE;
        const isRose = isRosePink || isRoseRed || isRoseWhite;
    const isLilyVar =
          kd === KIND_LILY_WHITE_PETAL ||
          kd === KIND_LILY_PINK_PETAL ||
          kd === KIND_LILY_GOLD_PETAL;
        const isCarnGold = kd === KIND_CARN_GOLD_PETAL || kd === KIND_CARN_GOLD_EDGE;
        const isLilac = kd === KIND_LILAC_PETAL || kd === KIND_LILAC_EDGE;
        if (
          kd !== KIND_PETAL &&
          kd !== KIND_MIDRIB &&
          kd !== KIND_BUD &&
          !isCarn &&
          !isRose &&
          !isLilyVar &&
          !isCarnGold &&
          !isLilac &&
          kd !== KIND_WRAP &&
          kd !== KIND_RIBBON &&
          kd !== KIND_CALYX
        ) {
          continue;
        }

        const zHere = zBuf[idx];
        const nIdx0 = idx - step;
        const nIdx1 = idx + step;
        const nIdx2 = idx - bufW;
        const nIdx3 = idx + bufW;

        const a0 = aBuf[nIdx0];
        const a1 = aBuf[nIdx1];
        const a2 = aBuf[nIdx2];
        const a3 = aBuf[nIdx3];
        let maxNZ = -1e9;
        let minNZ = 1e9;
        let hasBg = false;

        if (a0 === 0) hasBg = true;
        else { const z = zBuf[nIdx0]; if (z > maxNZ) maxNZ = z; if (z < minNZ) minNZ = z; }
        if (a1 === 0) hasBg = true;
        else { const z = zBuf[nIdx1]; if (z > maxNZ) maxNZ = z; if (z < minNZ) minNZ = z; }
        if (a2 === 0) hasBg = true;
        else { const z = zBuf[nIdx2]; if (z > maxNZ) maxNZ = z; if (z < minNZ) minNZ = z; }
        if (a3 === 0) hasBg = true;
        else { const z = zBuf[nIdx3]; if (z > maxNZ) maxNZ = z; if (z < minNZ) minNZ = z; }

        const dFront = maxNZ - zHere;
        const frontThresh = isRose ? 0.014 : isCarn ? 0.015 : 0.022;
        if (dFront > frontThresh) {
          const d2H = a0 !== 0 && a1 !== 0 ? Math.abs(zBuf[nIdx0] + zBuf[nIdx1] - 2 * zHere) : 0;
          const d2V = a2 !== 0 && a3 !== 0 ? Math.abs(zBuf[nIdx2] + zBuf[nIdx3] - 2 * zHere) : 0;
          if (dFront > (isRose ? 0.030 : isCarn ? 0.036 : 0.068) || d2H > (isRose ? 0.016 : 0.014) || d2V > (isRose ? 0.016 : 0.014)) {
            if (isRoseRed) {
              // Deep velvet crimson-burgundy crease shadow tucked behind overlapping spiral petals
              rBuf[idx] = Math.max(92, (rBuf[idx] * 0.60) | 0);
              gBuf[idx] = Math.max(14, (gBuf[idx] * 0.36) | 0);
              bBuf[idx] = Math.max(22, (bBuf[idx] * 0.42) | 0);
            } else if (isRoseWhite) {
              // Cool pearl-slate spiral crease shadow preserving crisp white tier separation
              rBuf[idx] = Math.max(158, (rBuf[idx] * 0.77) | 0);
              gBuf[idx] = Math.max(168, (gBuf[idx] * 0.81) | 0);
              bBuf[idx] = Math.max(188, (bBuf[idx] * 0.86) | 0);
            } else if (isRose) {
              // Soft velvety coral-rose crease shadow tucked cleanly behind overlapping spiral petals
              rBuf[idx] = Math.max(176, (rBuf[idx] * 0.74) | 0);
              gBuf[idx] = Math.max(78, (gBuf[idx] * 0.54) | 0);
              bBuf[idx] = Math.max(108, (bBuf[idx] * 0.65) | 0);
            } else if (isCarnRed) {
              rBuf[idx] = Math.max(106, (rBuf[idx] * 0.66) | 0);
              gBuf[idx] = Math.max(18, (gBuf[idx] * 0.42) | 0);
              bBuf[idx] = Math.max(20, (bBuf[idx] * 0.42) | 0);
            } else if (isCarnWhite) {
              rBuf[idx] = Math.max(154, (rBuf[idx] * 0.74) | 0);
              gBuf[idx] = Math.max(166, (gBuf[idx] * 0.78) | 0);
              bBuf[idx] = Math.max(186, (bBuf[idx] * 0.84) | 0);
            } else if (isCarn) {
              rBuf[idx] = Math.max(132, (rBuf[idx] * 0.72) | 0);
              gBuf[idx] = Math.max(48, (gBuf[idx] * 0.48) | 0);
              bBuf[idx] = Math.max(68, (bBuf[idx] * 0.56) | 0);
            } else if (kd === KIND_LILY_WHITE_PETAL) {
              // Cool pearl-slate overlap shadow keeping white Stargazer petals crisp against #050507
              rBuf[idx] = Math.max(138, (rBuf[idx] * 0.66) | 0);
              gBuf[idx] = Math.max(148, (gBuf[idx] * 0.70) | 0);
              bBuf[idx] = Math.max(166, (bBuf[idx] * 0.76) | 0);
            } else if (kd === KIND_LILY_PINK_PETAL) {
              rBuf[idx] = Math.max(108, (rBuf[idx] * 0.56) | 0);
              gBuf[idx] = Math.max(26, (gBuf[idx] * 0.36) | 0);
              bBuf[idx] = Math.max(62, (bBuf[idx] * 0.50) | 0);
            } else if (isLilac) {
              // Cool lavender-plum crease shadow so pastel lilac folds pop distinctly
              rBuf[idx] = Math.max(114, (rBuf[idx] * 0.68) | 0);
              gBuf[idx] = Math.max(82, (gBuf[idx] * 0.56) | 0);
              bBuf[idx] = Math.max(158, (bBuf[idx] * 0.78) | 0);
            } else if (isCarnGold || kd === KIND_LILY_GOLD_PETAL) {
              // Warm honey-amber pocket shadow (never muddy olive)
              rBuf[idx] = Math.max(134, (rBuf[idx] * 0.64) | 0);
              gBuf[idx] = Math.max(70, (gBuf[idx] * 0.46) | 0);
              bBuf[idx] = Math.max(10, (bBuf[idx] * 0.34) | 0);
            } else if (kd === KIND_WRAP) {
              rBuf[idx] = (rBuf[idx] * 0.68) | 0;
              gBuf[idx] = (gBuf[idx] * 0.66) | 0;
              bBuf[idx] = (bBuf[idx] * 0.64) | 0;
            } else if (kd === KIND_RIBBON) {
              rBuf[idx] = (rBuf[idx] * 0.58) | 0;
              gBuf[idx] = (gBuf[idx] * 0.52) | 0;
              bBuf[idx] = (bBuf[idx] * 0.56) | 0;
            } else {
              rBuf[idx] = (rBuf[idx] * 0.46) | 0;
              gBuf[idx] = (gBuf[idx] * 0.42) | 0;
              bBuf[idx] = (bBuf[idx] * 0.50) | 0;
            }
          }
        } else if (!hasBg && zHere - minNZ > (isRose ? 0.014 : isCarn ? 0.018 : 0.024)) {
          const d2H = Math.abs(zBuf[nIdx0] + zBuf[nIdx1] - 2 * zHere);
          const d2V = Math.abs(zBuf[nIdx2] + zBuf[nIdx3] - 2 * zHere);
          if (d2H > 0.015 || d2V > 0.015) {
            if (isCarnWhite) {
              rBuf[idx] = (rBuf[idx] * 0.80) | 0;
              gBuf[idx] = (gBuf[idx] * 0.83) | 0;
              bBuf[idx] = (bBuf[idx] * 0.88) | 0;
            } else if (isRoseWhite || kd === KIND_LILY_WHITE_PETAL) {
              rBuf[idx] = (rBuf[idx] * 0.86) | 0;
              gBuf[idx] = (gBuf[idx] * 0.89) | 0;
              bBuf[idx] = (bBuf[idx] * 0.94) | 0;
            } else if (isLilac) {
              rBuf[idx] = (rBuf[idx] * 0.78) | 0;
              gBuf[idx] = (gBuf[idx] * 0.70) | 0;
              bBuf[idx] = (bBuf[idx] * 0.86) | 0;
            } else if (isCarnGold || kd === KIND_LILY_GOLD_PETAL) {
              rBuf[idx] = (rBuf[idx] * 0.84) | 0;
              gBuf[idx] = (gBuf[idx] * 0.68) | 0;
              bBuf[idx] = (bBuf[idx] * 0.50) | 0;
            } else {
              rBuf[idx] = (rBuf[idx] * 0.74) | 0;
              gBuf[idx] = (gBuf[idx] * 0.62) | 0;
              bBuf[idx] = (bBuf[idx] * 0.68) | 0;
            }
          }
        }

        if (zHere < 0.04) {
          const rf = zHere <= -0.20 ? 1 : (0.04 - zHere) * 4.1667;
          const att = 1 - rf * 0.28;
          const lift = rf * 0.08;
          const invL = 1 - lift;
          rBuf[idx] = (rBuf[idx] * att * invL + 12 * lift) | 0;
          gBuf[idx] = (gBuf[idx] * att * invL + 13 * lift) | 0;
          bBuf[idx] = (bBuf[idx] * att * invL + 18 * lift) | 0;
        }
      }
    }
  }

  const updateInfo = {
    safeDt: 0.016,
    time: 0,
    width: initialWidth,
    height: initialHeight,
    isPortrait: false,
    brushScale: 1,
    bloomBrushR: 115,
    petalBrushR: 65,
    touchImpulseMul: 1,
    speedRef: 780,
    subSteps: 1,
    subDt: 0.016,
    ptrSpeed: 0,
    pollenThreshSpeed: 135,
  };

  function beginUpdate(dt, time, width, height, interaction, layoutProfile) {
    const safeDt = Number.isFinite(dt) ? clamp(dt, 0, 0.033) : 0.016;
    elapsed = time;
    if (layoutProfile) {
      activeLayoutProfile = layoutProfile;
    }
    allocateBuffers(width, height);
    layout = computeLayout(width, height, activeLayoutProfile);

    const isPortrait = height > width * 1.15;
    const brushScale = clamp(layout.scale / 635, 0.56, 1.08);
    const bloomBrushR = 115 * brushScale * (isPortrait ? 0.98 : 1.0);
    const petalBrushR = 65 * brushScale * (isPortrait ? 0.96 : 1.0);
    const touchImpulseMul = isPortrait || (interaction && interaction.isTouch) ? 0.80 : 1.0;
    const speedRef = isPortrait ? 920 : 780;

    const yawSoft = (val, delta) => {
      if (delta > 0 && val > ORBIT_YAW_MAX - 0.28) return delta * clamp((ORBIT_YAW_MAX - val) / 0.28, 0.08, 1.0);
      if (delta < 0 && val < ORBIT_YAW_MIN + 0.28) return delta * clamp((val - ORBIT_YAW_MIN) / 0.28, 0.08, 1.0);
      return delta;
    };
    const pitchSoft = (val, delta) => {
      if (delta > 0 && val > ORBIT_PITCH_MAX - 0.18) return delta * clamp((ORBIT_PITCH_MAX - val) / 0.18, 0.08, 1.0);
      if (delta < 0 && val < ORBIT_PITCH_MIN + 0.16) return delta * clamp((val - ORBIT_PITCH_MIN) / 0.16, 0.08, 1.0);
      return delta;
    };

    const isOrbitDragging = !!(interaction && interaction.isOrbitDragging);
    if (interaction) {
      if (interaction.orbitResetRequested) {
        orbitSpringZero = true;
        interaction.orbitResetRequested = false;
      }
      const dragY = Number.isFinite(interaction.orbitDragYaw) ? interaction.orbitDragYaw : 0;
      const dragP = Number.isFinite(interaction.orbitDragPitch) ? interaction.orbitDragPitch : 0;
      const wheelY = Number.isFinite(interaction.orbitWheelYaw) ? interaction.orbitWheelYaw : 0;
      const wheelP = Number.isFinite(interaction.orbitWheelPitch) ? interaction.orbitWheelPitch : 0;
      interaction.orbitDragYaw = 0;
      interaction.orbitDragPitch = 0;
      interaction.orbitWheelYaw = 0;
      interaction.orbitWheelPitch = 0;

      if (dragY !== 0 || dragP !== 0 || wheelY !== 0 || wheelP !== 0 || isOrbitDragging) {
        orbitSpringZero = false;
      }

      if (dragY !== 0 || dragP !== 0) {
        const dY = yawSoft(orbitYaw, dragY);
        const dP = pitchSoft(orbitPitch, dragP);
        orbitYaw = clamp(orbitYaw + dY, ORBIT_YAW_MIN, ORBIT_YAW_MAX);
        orbitPitch = clamp(orbitPitch + dP, ORBIT_PITCH_MIN, ORBIT_PITCH_MAX);
        const effDt = Math.max(safeDt, 0.008);
        orbitYawVel = orbitYawVel * 0.42 + clamp(dY / effDt, -4.5, 4.5) * 0.58;
        orbitPitchVel = orbitPitchVel * 0.42 + clamp(dP / effDt, -3.5, 3.5) * 0.58;
      } else if (isOrbitDragging) {
        const holdDecay = Math.exp(-16 * safeDt);
        orbitYawVel *= holdDecay;
        orbitPitchVel *= holdDecay;
      }

      if (wheelY !== 0 || wheelP !== 0) {
        const dY = yawSoft(orbitYaw, wheelY * 0.55);
        const dP = pitchSoft(orbitPitch, wheelP * 0.55);
        orbitYaw = clamp(orbitYaw + dY, ORBIT_YAW_MIN, ORBIT_YAW_MAX);
        orbitPitch = clamp(orbitPitch + dP, ORBIT_PITCH_MIN, ORBIT_PITCH_MAX);
        orbitYawVel = clamp(orbitYawVel + wheelY * 4.8, -4.2, 4.2);
        orbitPitchVel = clamp(orbitPitchVel + wheelP * 4.8, -3.2, 3.2);
      }

      const nx = interaction.pointerActive ? clamp(interaction.pointerX / Math.max(width, 1) - 0.5, -0.5, 0.5) : 0;
      const ny = interaction.pointerActive ? clamp(interaction.pointerY / Math.max(height, 1) - 0.5, -0.5, 0.5) : 0;
      const targetYaw = nx * 0.06;
      const targetPitch = -ny * 0.035;
      const smooth = 1 - Math.exp(-6.5 * Math.max(safeDt, 0.001));
      parallaxYaw += (targetYaw - parallaxYaw) * smooth;
      parallaxPitch += (targetPitch - parallaxPitch) * smooth;
    }

    if (orbitSpringZero) {
      const kO = 44;
      const cO = 13.2;
      orbitYawVel = clamp(orbitYawVel + (-kO * orbitYaw - cO * orbitYawVel) * safeDt, -6, 6);
      orbitPitchVel = clamp(orbitPitchVel + (-kO * orbitPitch - cO * orbitPitchVel) * safeDt, -6, 6);
      orbitYaw = clamp(orbitYaw + orbitYawVel * safeDt, ORBIT_YAW_MIN, ORBIT_YAW_MAX);
      orbitPitch = clamp(orbitPitch + orbitPitchVel * safeDt, ORBIT_PITCH_MIN, ORBIT_PITCH_MAX);
      if (Math.abs(orbitYaw) < 0.0012 && Math.abs(orbitPitch) < 0.0012 && Math.hypot(orbitYawVel, orbitPitchVel) < 0.006) {
        orbitYaw = 0; orbitPitch = 0; orbitYawVel = 0; orbitPitchVel = 0; orbitSpringZero = false;
      }
    } else if (!isOrbitDragging) {
      const wallZoneY = (orbitYawVel > 0 && orbitYaw > ORBIT_YAW_MAX - 0.18) || (orbitYawVel < 0 && orbitYaw < ORBIT_YAW_MIN + 0.18);
      const wallZoneP = (orbitPitchVel > 0 && orbitPitch > ORBIT_PITCH_MAX - 0.14) || (orbitPitchVel < 0 && orbitPitch < ORBIT_PITCH_MIN + 0.14);
      orbitYawVel *= Math.exp(-(wallZoneY ? 14.5 : 6.2) * safeDt);
      orbitPitchVel *= Math.exp(-(wallZoneP ? 14.5 : 6.2) * safeDt);
      orbitYaw = clamp(orbitYaw + yawSoft(orbitYaw, orbitYawVel * safeDt), ORBIT_YAW_MIN, ORBIT_YAW_MAX);
      orbitPitch = clamp(orbitPitch + pitchSoft(orbitPitch, orbitPitchVel * safeDt), ORBIT_PITCH_MIN, ORBIT_PITCH_MAX);
      if ((orbitYaw >= ORBIT_YAW_MAX && orbitYawVel > 0) || (orbitYaw <= ORBIT_YAW_MIN && orbitYawVel < 0)) orbitYawVel = 0;
      if ((orbitPitch >= ORBIT_PITCH_MAX && orbitPitchVel > 0) || (orbitPitch <= ORBIT_PITCH_MIN && orbitPitchVel < 0)) orbitPitchVel = 0;
      if (Math.abs(orbitYawVel) < 1e-4) orbitYawVel = 0;
      if (Math.abs(orbitPitchVel) < 1e-4) orbitPitchVel = 0;
    }

    if (interaction) {
      interaction.orbitYaw = orbitYaw;
      interaction.orbitPitch = orbitPitch;
      interaction.orbitYawVel = orbitYawVel;
      interaction.orbitPitchVel = orbitPitchVel;
      interaction.sampleFloraHit = sampleFloraHit;
    }
    syncCameraTrig();

    const subSteps = safeDt > 0.018 ? 2 : 1;
    const subDt = clamp(safeDt, 0.001, 0.033) / subSteps;

    updateInfo.safeDt = safeDt;
    updateInfo.time = time;
    updateInfo.width = width;
    updateInfo.height = height;
    updateInfo.isPortrait = isPortrait;
    updateInfo.brushScale = brushScale;
    updateInfo.bloomBrushR = bloomBrushR;
    updateInfo.petalBrushR = petalBrushR;
    updateInfo.touchImpulseMul = touchImpulseMul;
    updateInfo.speedRef = speedRef;
    updateInfo.subSteps = subSteps;
    updateInfo.subDt = subDt;
    updateInfo.ptrSpeed = interaction ? (interaction.pointerSpeed || Math.hypot(interaction.ptrVx || 0, interaction.ptrVy || 0)) : 0;
    updateInfo.pollenThreshSpeed = isPortrait ? 90 : 135;
    return updateInfo;
  }

  function updatePollen(safeDt, time, interaction) {
    const brushScale = updateInfo.brushScale;
    const dragX = Math.exp(-0.72 * safeDt);
    const dragY = Math.exp(-0.92 * safeDt);
    const wakeR = 95 * brushScale;
    const wakeRSq = wakeR * wakeR;
    const ptrActive = !!(interaction && interaction.pointerActive);
    const ptrX = ptrActive ? interaction.pointerX : 0;
    const ptrY = ptrActive ? interaction.pointerY : 0;
    const pVxWorld = ptrActive ? clamp((interaction.ptrVx || 0) * 0.00055, -0.35, 0.35) : 0;
    const pVyWorld = ptrActive ? clamp(-(interaction.ptrVy || 0) * 0.00045, -0.25, 0.30) : 0;

    let nextPollenCount = 0;
    for (let i = 0; i < MAX_POLLEN; i++) {
      if (pollenActive[i] === 0) continue;
      pollenAge[i] += safeDt;
      if (pollenAge[i] >= pollenLife[i]) {
        pollenActive[i] = 0;
        continue;
      }

      const px = pollenX[i], py = pollenY[i], pz = pollenZ[i];
      const ph = pollenPhase[i], freq = pollenFreq[i], amp = pollenAmp[i];
      const breezeF = sampleBreeze(time, clamp(py, 0, 1.1), ph) * 2.1;
      const turbX = Math.sin(time * freq + ph) * amp + Math.sin(time * 3.7 + py * 9.0 + ph) * 0.025 + breezeF;
      const turbZ = Math.cos(time * (freq * 0.85) + ph * 1.3) * (amp * 0.65);

      let wakeSx = 0, wakeSy = 0;
      if (ptrActive) {
        projectToScreenInto(px, py, pz, projOut);
        const dx = projOut[0] - ptrX;
        const dy = projOut[1] - ptrY;
        const dSq = dx * dx + dy * dy;
        if (dSq < wakeRSq && dSq > 1) {
          const dist = Math.sqrt(dSq);
          const env = (1 - dist / wakeR) * (1 - dist / wakeR);
          const rx = dx / dist, ry = -dy / dist;
          wakeSx = (pVxWorld * 2.4 + (-ry * 0.35 + rx * 0.25)) * env;
          wakeSy = (pVyWorld * 2.2 + (rx * 0.35 + ry * 0.18)) * env;
        }
      }

      let wakeFx = 0, wakeFy = 0, wakeFz = 0;
      if (wakeSx !== 0 || wakeSy !== 0) {
        viewToWorldVecInto(wakeSx, wakeSy, 0, cam.sinPitch, cam.cosPitch, cam.sinYaw, cam.cosYaw, viewWorldTmp);
        wakeFx = viewWorldTmp[0];
        wakeFy = viewWorldTmp[1];
        wakeFz = viewWorldTmp[2];
      }

      pollenVx[i] = (pollenVx[i] + (turbX + wakeFx) * safeDt) * dragX;
      pollenVy[i] = (pollenVy[i] + (-0.165 + wakeFy) * safeDt) * dragY;
      pollenVz[i] = (pollenVz[i] + (turbZ + wakeFz) * safeDt) * dragX;

      pollenX[i] = px + pollenVx[i] * safeDt;
      pollenY[i] = py + pollenVy[i] * safeDt;
      pollenZ[i] = pz + pollenVz[i] * safeDt;

      projectToScreenInto(pollenX[i], pollenY[i], pollenZ[i], projOut);
      if (projOut[1] > layout.height + 16) {
        pollenActive[i] = 0;
        continue;
      }
      nextPollenCount++;
    }
    activePollenCount = nextPollenCount;
  }

  const cachedBloomAnchors = [];
  const dewdropWorldPts = [];

  function beginRender() {
    if (!bufW || !bufH || !brightImageData) {
      return false;
    }
    zBuf.fill(-1e9);
    aBuf.fill(0);
    kindBuf.fill(KIND_BG);
    dirtyMinX = bufW;
    dirtyMaxX = 0;
    dirtyMinY = bufH;
    dirtyMaxY = 0;
    cachedBloomAnchors.length = 0;
    dewdropWorldPts.length = 0;
    floretCount = 0;
    return true;
  }

  function pushAnchor(anchor) {
    cachedBloomAnchors.push(anchor);
  }

  function pushDewdrop(pt) {
    dewdropWorldPts.push(pt);
  }

  function drawBranchlet3D(ax, ay, az, bx, by, bz, r0, g0, b0, r1, g1, b1, grow = 1.0, zBias = 0.008) {
    if (grow <= 0.02 || !bufW || !bufH) return;
    projectToBufferInto(ax, ay, az, nTmp);
    const x0 = nTmp[0], y0 = nTmp[1], z0 = nTmp[2] + zBias;
    projectToBufferInto(bx, by, bz, nTmp);
    const x1 = nTmp[0], y1 = nTmp[1], z1 = nTmp[2] + zBias;

    const dxPx = (x1 - x0) * cellW;
    const dyPx = (y1 - y0) * cellH;
    const ang = Math.atan2(dyPx, dxPx);
    const totalLen = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(totalLen * 1.15 * grow));

    for (let s = 0; s <= steps; s++) {
      const t = (s / Math.max(steps, 1)) * grow;
      const px = (x0 + (x1 - x0) * t) | 0;
      const py = (y0 + (y1 - y0) * t) | 0;
      if (px < 1 || px >= bufW - 1 || py < 1 || py >= bufH - 1) continue;
      const pz = z0 + (z1 - z0) * t;
      const idx = py * bufW + px;
      if (pz > zBuf[idx]) {
        zBuf[idx] = pz;
        rBuf[idx] = (r0 + (r1 - r0) * t) | 0;
        gBuf[idx] = (g0 + (g1 - g0) * t) | 0;
        bBuf[idx] = (b0 + (b1 - b0) * t) | 0;
        aBuf[idx] = 255;
        kindBuf[idx] = KIND_STEM;
        dirBuf[idx] = ang;
        if (px < dirtyMinX) dirtyMinX = px;
        if (px > dirtyMaxX) dirtyMaxX = px;
        if (py < dirtyMinY) dirtyMinY = py;
        if (py > dirtyMaxY) dirtyMaxY = py;
      }
    }
  }

  function pushDepthFloret(wx, wy, wz, glyph, colorStr, r, g, b, alpha = 0.92, big = false) {
    if (floretCount >= MAX_FLORETS) return;
    const i = floretCount++;
    floretWX[i] = wx;
    floretWY[i] = wy;
    floretWZ[i] = wz;
    floretGlyph[i] = glyph;
    floretColor[i] = colorStr;
    floretR[i] = r;
    floretG[i] = g;
    floretB[i] = b;
    floretAlpha[i] = alpha;
    floretSize[i] = big ? 1 : 0;
  }

  function finishRender(ctx, time, rootGrow) {
    applyDepthOcclusion();

    const minCol = Math.max(1, dirtyMinX);
    const maxCol = Math.min(cols - 2, dirtyMaxX);
    const minRow = Math.max(1, dirtyMinY);
    const maxRow = Math.min(rows - 2, dirtyMaxY);

    const bw = brightCanvas.width;
    const bh = brightCanvas.height;
    const brightData = brightImageData.data;
    const stepX = cellW * GLYPH_SCALE;
    const stepY = cellH * GLYPH_SCALE;
    brightU32.fill(0);
    brightCtx.clearRect(0, 0, bw, bh);

    const gx0 = Math.max(0, Math.floor(minCol / 3));
    const gx1 = Math.min(bw - 1, Math.floor(maxCol / 3));
    const gy0 = Math.max(0, Math.floor(minRow / 3));
    const gy1 = Math.min(bh - 1, Math.floor(maxRow / 3));

    for (let gy = gy0; gy <= gy1; gy++) {
      const r0 = gy * 3;
      const bRow = gy * bw;
      const zRow = r0 * bufW;
      const edgeY = gy === gy0 || gy === gy1 ? 0.35 : 1.0;
      for (let gx = gx0; gx <= gx1; gx++) {
        const c0 = gx * 3;
        const bp = (bRow + gx) * 4;
        const i00 = zRow + c0;
        const i10 = i00 + 2;
        const i01 = i00 + bufW * 2;
        const i11 = i01 + 2;

        let rSum = 0, gSum = 0, bSum = 0, cnt = 0;
        if (aBuf[i00] > 32) { rSum += rBuf[i00]; gSum += gBuf[i00]; bSum += bBuf[i00]; cnt++; }
        if (aBuf[i10] > 32) { rSum += rBuf[i10]; gSum += gBuf[i10]; bSum += bBuf[i10]; cnt++; }
        if (aBuf[i01] > 32) { rSum += rBuf[i01]; gSum += gBuf[i01]; bSum += bBuf[i01]; cnt++; }
        if (aBuf[i11] > 32) { rSum += rBuf[i11]; gSum += gBuf[i11]; bSum += bBuf[i11]; cnt++; }
        if (cnt === 0) continue;

        const r = GAMMA_LUT[(rSum / cnt) | 0];
        const g = GAMMA_LUT[(gSum / cnt) | 0];
        const b = GAMMA_LUT[(bSum / cnt) | 0];
        const lum = ((r * 77 + g * 150 + b * 29) >> 8) / 255;
        const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
        const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
        const chroma = (maxC - minC) / 255;
        if (lum > 0.38 || chroma > 0.42) {
          const edgeX = gx === gx0 || gx === gx1 ? 0.35 : 1.0;
          const k00 = kindBuf[i00];
          const whiteScale =
            k00 === KIND_WRAP
              ? 0.36
              : k00 === KIND_CARN_WHITE_PETAL
                ? 0.76
                : k00 === KIND_ROSE_WHITE_PETAL || k00 === KIND_LILY_WHITE_PETAL
                  ? 0.85
                  : k00 === KIND_RIBBON
                    ? 0.78
                    : 1.0;
          const weight = clamp(lum * 0.90 + chroma * 0.42, 0, 1) * edgeY * edgeX * whiteScale;
          brightData[bp] = (r * weight) | 0;
          brightData[bp + 1] = (g * weight) | 0;
          brightData[bp + 2] = (b * weight) | 0;
          brightData[bp + 3] = (cnt * 56 * edgeY * edgeX) | 0;
        }
      }
    }

    if (floretCount > 0) {
      for (let i = 0; i < floretCount; i++) {
        projectToBufferInto(floretWX[i], floretWY[i], floretWZ[i], nTmp);
        const bc = nTmp[0] | 0;
        const br = nTmp[1] | 0;
        if (bc < 1 || bc >= bufW - 1 || br < 1 || br >= bufH - 1) {
          floretVis[i] = 0;
          continue;
        }
        const cIdx = br * bufW + bc;
        if (aBuf[cIdx] > 32 && zBuf[cIdx] > nTmp[2] + 0.016) {
          floretVis[i] = 0;
          continue;
        }
        floretVis[i] = 1;
        floretSX[i] = nTmp[0] * stepX;
        floretSY[i] = nTmp[1] * stepY;
        const gx = (bc / 3) | 0;
        const gy = (br / 3) | 0;
        if (gx >= gx0 && gx <= gx1 && gy >= gy0 && gy <= gy1) {
          const bp = (gy * bw + gx) * 4;
          const bAdd = 155 * floretAlpha[i];
          brightData[bp] = Math.min(255, Math.max(brightData[bp], (floretR[i] * 0.75) | 0));
          brightData[bp + 1] = Math.min(255, Math.max(brightData[bp + 1], (floretG[i] * 0.75) | 0));
          brightData[bp + 2] = Math.min(255, Math.max(brightData[bp + 2], (floretB[i] * 0.75) | 0));
          brightData[bp + 3] = Math.min(255, Math.max(brightData[bp + 3], bAdd | 0));
        }
      }
    }

    const px0 = Math.max(0, gx0 - 2);
    const py0 = Math.max(0, gy0 - 2);
    const px1 = Math.min(bw - 1, gx1 + 2);
    const py1 = Math.min(bh - 1, gy1 + 2);
    const pw = Math.max(0, px1 - px0 + 1);
    const ph = Math.max(0, py1 - py0 + 1);
    if (pw > 0 && ph > 0) {
      brightCtx.putImageData(brightImageData, 0, 0, px0, py0, pw, ph);
    }

    ctx.save();
    ctx.font = `400 10px ${FONT_FAMILY}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < dustMotes.length; i++) {
      const m = dustMotes[i];
      const mx = ((m.xNorm + Math.sin(time * 0.25 + m.phase) * 0.015) % 1) * layout.width;
      const my = ((m.yNorm + time * m.speedY) % 1) * layout.height;
      const twinkle = 0.55 + 0.45 * Math.sin(time * 1.4 + m.phase);
      ctx.globalAlpha = m.alpha * twinkle;
      ctx.fillStyle = "#faf5eb";
      ctx.fillText(m.glyph, mx, my);
    }

    if (prevFx1 >= prevFx0 && prevFy1 >= prevFy0) {
      const cX0 = prevFx0;
      const cX1 = prevFx1 + 1;
      for (let py = prevFy0; py <= prevFy1; py++) {
        const rowOff = py * frameW;
        frameU32.fill(BG_U32, rowOff + cX0, rowOff + cX1);
      }
    }

    let curFx0 = frameW, curFx1 = -1, curFy0 = frameH, curFy1 = -1;
    const minCX = glyphPadX;
    const maxCX = frameW - 1 - glyphPadX;
    const minCY = glyphPadY;
    const maxCY = frameH - 1 - glyphPadY;

    for (let row = minRow; row <= maxRow; row++) {
      const cyRaw = ((row + 0.5) * stepY + 0.5) | 0;
      if (cyRaw < minCY || cyRaw > maxCY) continue;
      if (cyRaw - glyphPadY < curFy0) curFy0 = cyRaw - glyphPadY;
      if (cyRaw + glyphPadY > curFy1) curFy1 = cyRaw + glyphPadY;
      const rowOff = row * bufW;

      for (let col = minCol; col <= maxCol; col++) {
        const idx = rowOff + col;
        const alphaCell = aBuf[idx];
        if (alphaCell < 32) continue;

        const kd = kindBuf[idx];
        if (kd === KIND_STEM && alphaCell < 195) {
          if (hash2D(col, row, 19) * 165 > alphaCell - 22) continue;
        }

        const cxRaw = ((col + 0.5) * stepX + 0.5) | 0;
        if (cxRaw < minCX || cxRaw > maxCX) continue;
        if (cxRaw - glyphPadX < curFx0) curFx0 = cxRaw - glyphPadX;
        if (cxRaw + glyphPadX > curFx1) curFx1 = cxRaw + glyphPadX;

        const r = GAMMA_LUT[rBuf[idx]];
        const g = GAMMA_LUT[gBuf[idx]];
        const b = GAMMA_LUT[bBuf[idx]];
        const lum = ((r * 77 + g * 150 + b * 29) >> 8) / 255;

        let gi;
        if (kd === KIND_SPECKLE) {
          gi = lum < 0.24 ? CH_AT : CH_AMP;
        } else if (kd === KIND_MIDRIB) {
          const deg = ((dirBuf[idx] * 180) / Math.PI + 180) % 180;
          if (deg < 22 || deg > 158) gi = CH_DASH;
          else if (deg < 66) gi = CH_SLASH;
          else if (deg < 114) gi = CH_PIPE;
          else gi = CH_BSLASH;
        } else if (kd === KIND_STIGMA) {
          gi = CH_STAR;
        } else if (kd === KIND_ANTHER) {
          const isEdge = aBuf[idx - 1] === 0 || aBuf[idx + 1] === 0;
          gi = isEdge ? (aBuf[idx - 1] === 0 ? CH_LPAR : CH_RPAR) : (lum > 0.58 ? CH_AT : CH_HASH);
        } else if (kd === KIND_STEM && alphaCell < 195) {
          gi = alphaCell < 92 ? ((row + col) % 2 === 0 ? CH_MIDDOT : CH_DOT) : alphaCell < 145 ? CH_COMMA : alphaCell < 180 ? CH_COLON : CH_PIPE;
        } else if (kd === KIND_STEM || kd === KIND_FILAMENT) {
          const deg = ((dirBuf[idx] * 180) / Math.PI + 180) % 180;
          if (deg < 20 || deg > 160) gi = kd === KIND_STEM && lum > 0.36 ? CH_EQ : CH_DASH;
          else if (deg < 66) gi = CH_SLASH;
          else if (deg < 114) gi = kd === KIND_STEM && lum > 0.66 ? CH_BANG : CH_PIPE;
          else gi = CH_BSLASH;
        } else {
          const aL = aBuf[idx - 1], aR = aBuf[idx + 1];
          const aU = aBuf[idx - bufW], aD = aBuf[idx + bufW];
          const isSilhouette = aL === 0 || aR === 0 || aU === 0 || aD === 0;

          if ((kd === KIND_BUD || kd === KIND_CALYX) && isSilhouette) {
            gi = aL === 0 ? CH_LPAR : aR === 0 ? CH_RPAR : CH_TILDE;
          } else if (
            kd === KIND_CARN_EDGE ||
            kd === KIND_CARN_RED_EDGE ||
            kd === KIND_CARN_WHITE_EDGE ||
            kd === KIND_CARN_GOLD_EDGE ||
            kd === KIND_LILAC_EDGE
          ) {
            const hashE = (row * 7 + col * 13) % 4;
            gi = isSilhouette ? (hashE === 0 ? CH_TILDE : hashE === 1 ? CH_STAR : hashE === 2 ? CH_SLASH : CH_BSLASH) : (hashE % 2 === 0 ? CH_STAR : CH_TILDE);
          } else if (kd === KIND_WRAP && isSilhouette) {
            const deg = ((dirBuf[idx] * 180) / Math.PI + 180) % 180;
            if (deg < 28 || deg > 152) gi = CH_TILDE;
            else if (deg < 68) gi = CH_SLASH;
            else if (deg < 112) gi = CH_PIPE;
            else gi = CH_BSLASH;
          } else if (kd === KIND_ROSE_EDGE || kd === KIND_ROSE_RED_EDGE || kd === KIND_ROSE_WHITE_EDGE) {
            const lL = aL ? (rBuf[idx - 1] * 77 + gBuf[idx - 1] * 150 + bBuf[idx - 1] * 29) >> 8 : 0;
            const lR = aR ? (rBuf[idx + 1] * 77 + gBuf[idx + 1] * 150 + bBuf[idx + 1] * 29) >> 8 : 0;
            const lU = aU ? (rBuf[idx - bufW] * 77 + gBuf[idx - bufW] * 150 + bBuf[idx - bufW] * 29) >> 8 : 0;
            const lD = aD ? (rBuf[idx + bufW] * 77 + gBuf[idx + bufW] * 150 + bBuf[idx + bufW] * 29) >> 8 : 0;
            const gx = (lR - lL) / 255;
            const gy = (lD - lU) / 255;
            const absX = gx < 0 ? -gx : gx;
            const absY = gy < 0 ? -gy : gy;
            if (absX + absY > 0.06) {
              if (absY > absX * 1.75) gi = (row + col) % 2 === 0 ? CH_TILDE : CH_DASH;
              else if (absX > absY * 1.95) gi = aL === 0 ? CH_LPAR : aR === 0 ? CH_RPAR : CH_PIPE;
              else gi = (gx * gy > 0) ? CH_SLASH : CH_BSLASH;
            } else {
              const deg = ((dirBuf[idx] * 180) / Math.PI + 180) % 180;
              // Fallback edge tangent is +90 deg perpendicular to base-to-tip axis
              if (deg > 66 && deg < 114) gi = (row + col) % 2 === 0 ? CH_TILDE : CH_DASH;
              else if (deg >= 114 && deg < 158) gi = CH_SLASH;
              else if (deg > 22 && deg <= 66) gi = CH_BSLASH;
              else gi = CH_PIPE;
            }
          } else if (kd === KIND_LEAF && isSilhouette) {
            const deg = ((dirBuf[idx] * 180) / Math.PI + 180) % 180;
            if (deg < 28 || deg > 152) gi = CH_TILDE;
            else if (deg < 68) gi = CH_SLASH;
            else if (deg < 112) gi = CH_PIPE;
            else gi = CH_BSLASH;
          } else {
            const lL = aL ? (rBuf[idx - 1] * 77 + gBuf[idx - 1] * 150 + bBuf[idx - 1] * 29) >> 8 : 0;
            const lR = aR ? (rBuf[idx + 1] * 77 + gBuf[idx + 1] * 150 + bBuf[idx + 1] * 29) >> 8 : 0;
            const lU = aU ? (rBuf[idx - bufW] * 77 + gBuf[idx - bufW] * 150 + bBuf[idx - bufW] * 29) >> 8 : 0;
            const lD = aD ? (rBuf[idx + bufW] * 77 + gBuf[idx + bufW] * 150 + bBuf[idx + bufW] * 29) >> 8 : 0;

            const gx = (lR - lL) / 255;
            const gy = (lD - lU) / 255;
            const gradSq = gx * gx + gy * gy;

            if (isSilhouette || gradSq > 0.36) {
              const absX = gx < 0 ? -gx : gx;
              const absY = gy < 0 ? -gy : gy;
              if (absY > absX * 2.2) gi = CH_TILDE;
              else if (absX > absY * 2.2) gi = CH_PIPE;
              else gi = (gx * gy > 0) ? CH_SLASH : CH_BSLASH;
            } else {
              const hashPick = (row * 7 + col * 13) % 5;
              if (lum > 0.72) {
                gi = lum > 0.86
                  ? (hashPick % 3 === 0 ? CH_STAR : hashPick % 2 === 0 ? CH_PLUS : CH_EQ)
                  : GLYPHS_LIGHT_IDX[hashPick % 4];
              } else if (lum > 0.42) {
                const idxM = Math.min(4, Math.max(0, Math.floor(((0.72 - lum) / 0.30) * 5)));
                gi = GLYPHS_MID_IDX[idxM];
              } else {
                const idxD = Math.min(4, Math.max(0, Math.floor(((0.42 - lum) / 0.42) * 5)));
                gi = GLYPHS_DARK_IDX[idxD];
              }
            }
          }
        }

        const gdx = glyphDX[gi];
        const gdy = glyphDY[gi];
        const gal = glyphAlpha[gi];
        const glen = gal.length;
        for (let k = 0; k < glen; k++) {
          const a = gal[k];
          const off = ((cyRaw + gdy[k]) * frameW + (cxRaw + gdx[k])) << 2;
          const inv = 255 - a;
          frameData[off]     = (r * a + frameData[off]     * inv + 128) >> 8;
          frameData[off + 1] = (g * a + frameData[off + 1] * inv + 128) >> 8;
          frameData[off + 2] = (b * a + frameData[off + 2] * inv + 128) >> 8;
        }
      }
    }

    if (floretCount > 0) {
      const fMinX = bbPadX;
      const fMaxX = frameW - 1 - bbPadX;
      const fMinY = bbPadY;
      const fMaxY = frameH - 1 - bbPadY;
      for (let i = 0; i < floretCount; i++) {
        if (floretVis[i] === 0) continue;
        const sxRaw = (floretSX[i] + 0.5) | 0;
        const syRaw = (floretSY[i] + 0.5) | 0;
        if (sxRaw < fMinX || sxRaw > fMaxX || syRaw < fMinY || syRaw > fMaxY) continue;
        if (sxRaw - bbPadX < curFx0) curFx0 = sxRaw - bbPadX;
        if (sxRaw + bbPadX > curFx1) curFx1 = sxRaw + bbPadX;
        if (syRaw - bbPadY < curFy0) curFy0 = syRaw - bbPadY;
        if (syRaw + bbPadY > curFy1) curFy1 = syRaw + bbPadY;
        const bi = BB_CHAR_MAP[floretGlyph[i]] ?? 0;
        const fdx = bbSpriteDX[bi];
        const fdy = bbSpriteDY[bi];
        const fal = bbSpriteAlpha[bi];
        const flen = fal.length;
        const rr = floretR[i], gg = floretG[i], bb = floretB[i];
        const alMul = floretAlpha[i];
        for (let k = 0; k < flen; k++) {
          const a = (fal[k] * alMul + 0.5) | 0;
          const off = ((syRaw + fdy[k]) * frameW + (sxRaw + fdx[k])) << 2;
          const inv = 255 - a;
          frameData[off]     = (rr * a + frameData[off]     * inv + 128) >> 8;
          frameData[off + 1] = (gg * a + frameData[off + 1] * inv + 128) >> 8;
          frameData[off + 2] = (bb * a + frameData[off + 2] * inv + 128) >> 8;
        }
      }
    }

    if (curFx1 >= curFx0 && curFy1 >= curFy0) {
      curFx0 = Math.max(0, curFx0);
      curFy0 = Math.max(0, curFy0);
      curFx1 = Math.min(frameW - 1, curFx1);
      curFy1 = Math.min(frameH - 1, curFy1);
      const fw = curFx1 - curFx0 + 1;
      const fh = curFy1 - curFy0 + 1;
      frameCtx.putImageData(frameImageData, 0, 0, curFx0, curFy0, fw, fh);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(
        frameCanvas,
        curFx0, curFy0, fw, fh,
        curFx0 / GLYPH_SCALE, curFy0 / GLYPH_SCALE, fw / GLYPH_SCALE, fh / GLYPH_SCALE
      );
      prevFx0 = curFx0; prevFy0 = curFy0; prevFx1 = curFx1; prevFy1 = curFy1;
    } else {
      prevFx0 = 0; prevFy0 = 0; prevFx1 = -1; prevFy1 = -1;
    }

    if (pw > 0 && ph > 0) {
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = layout.height > layout.width * 1.15 ? 0.44 : 0.54;
      ctx.imageSmoothingEnabled = true;
      const sx = (px0 / brightCanvas.width) * layout.width;
      const sy = (py0 / brightCanvas.height) * layout.height;
      const sw = (pw / brightCanvas.width) * layout.width;
      const sh = (ph / brightCanvas.height) * layout.height;
      ctx.drawImage(brightCanvas, px0, py0, pw, ph, sx, sy, sw, sh);
    }

    const rootAppear = easeOutCubic(clamp(rootGrow * 3.2, 0, 1));
    if (rootAppear > 0.05) {
      ctx.globalCompositeOperation = "source-over";
      ctx.font = fontMist;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < baseMistMotes.length; i++) {
        const m = baseMistMotes[i];
        const driftX = Math.sin(time * 0.72 + m.phase) * 0.008;
        const driftY = Math.cos(time * 0.58 + m.phase) * 0.004;
        projectToScreenInto(m.wx + driftX, m.wy + driftY, m.wz, projOut);
        const twinkle = 0.60 + 0.40 * Math.sin(time * 1.6 + m.phase);
        ctx.globalAlpha = m.alpha * twinkle * rootAppear;
        ctx.fillStyle = i % 3 === 0 ? "#40916c" : "#2d6a4f";
        ctx.fillText(m.glyph, projOut[0], projOut[1]);
      }
    }

    if (activePollenCount > 0) {
      ctx.globalCompositeOperation = "source-over";
      ctx.font = fontPollen;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < MAX_POLLEN; i++) {
        if (pollenActive[i] === 0) continue;
        const lifeT = pollenAge[i] / pollenLife[i];
        projectToScreenInto(pollenX[i], pollenY[i], pollenZ[i], projOut);
        const edgeFade = clamp((layout.height - projOut[1]) / Math.max(layout.height * 0.14, 1), 0, 1);
        const fade = smoothstep(0, 0.14, pollenAge[i]) * (1 - smoothstep(0.68, 1.0, lifeT)) * edgeFade;
        if (fade <= 0.02) continue;
        const twinkle = 0.72 + 0.28 * Math.sin(time * 5.2 + pollenPhase[i]);
        ctx.globalAlpha = fade * twinkle * 0.94;
        ctx.fillStyle = POLLEN_COLORS[pollenKind[i]];
        ctx.fillText(POLLEN_GLYPHS[pollenGlyph[i]], projOut[0], projOut[1]);
      }
    }

    if (dewdropWorldPts.length > 0) {
      ctx.globalCompositeOperation = "source-over";
      ctx.font = fontDew;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < dewdropWorldPts.length; i++) {
        const d = dewdropWorldPts[i];
        projectToScreenInto(d.x, d.y, d.z, projOut);
        const pulse = 0.52 + 0.48 * Math.sin(time * 2.8 + d.phase);
        ctx.globalAlpha = 0.48 + 0.52 * pulse;
        ctx.fillStyle = "#e0f2fe";
        ctx.fillText(d.glyph, projOut[0], projOut[1]);
      }
    }

    ctx.restore();
  }

  function computeHullBounds(modeId, hullPts) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < hullPts.length; i++) {
      const pt = hullPts[i];
      projectToScreenInto(pt[0], pt[1], pt[2], projOut);
      if (projOut[0] < minX) minX = projOut[0];
      if (projOut[0] > maxX) maxX = projOut[0];
      if (projOut[1] < minY) minY = projOut[1];
      if (projOut[1] > maxY) maxY = projOut[1];
    }
    for (let i = 0; i < cachedBloomAnchors.length; i++) {
      const a = cachedBloomAnchors[i];
      const pad = a.scale * 0.55;
      if (a.screenX - pad < minX) minX = a.screenX - pad;
      if (a.screenX + pad > maxX) maxX = a.screenX + pad;
      if (a.screenY - pad < minY) minY = a.screenY - pad;
      if (a.screenY + pad > maxY) maxY = a.screenY + pad;
    }

    projectToScreenInto(0, 0, 0.01, projOut);
    const rootX = projOut[0], rootY = projOut[1];
    projectToScreenInto(0.01, 0.50, 0.09, projOut);
    const cx = projOut[0], cy = projOut[1];

    return {
      mode: modeId,
      originX: rootX,
      originY: rootY,
      centerX: cx,
      centerY: cy,
      width: Math.max(0, maxX - minX),
      height: Math.max(0, maxY - minY),
      minX, maxX, minY, maxY,
      scale: layout.scale,
      cellW,
      cellH,
      leftSafeEdge: minX,
      rightSafeEdge: maxX,
      orbitYaw,
      orbitPitch,
    };
  }

  function resetPollen() {
    pollenActive.fill(0);
    activePollenCount = 0;
  }

  function triggerOrbitReset() {
    orbitSpringZero = true;
  }

  const floraHitOut = {
    hit: false,
    petalHits: 0,
    foliageHits: 0,
    floretHits: 0,
    localCoverage: 0,
    foliageRatio: 0.35,
    anchorCount: 0,
    floretCount: 0,
    _petal: 0,
    _foliage: 0,
    _floret: 0,
    _visited: 0,
  };

  function sampleFloraPoint(sx, sy, hitRadiusPx) {
    if (!bufW || !bufH || !cellW || !cellH || aBuf.length === 0) return;
    if (!Number.isFinite(sx) || !Number.isFinite(sy)) return;
    const cx = sx / cellW;
    const cy = sy / cellH;
    const rxCells = Math.max(2, Math.ceil(hitRadiusPx / cellW));
    const ryCells = Math.max(2, Math.ceil(hitRadiusPx / cellH));
    const c0 = Math.max(0, Math.floor(cx) - rxCells);
    const c1 = Math.min(bufW - 1, Math.floor(cx) + rxCells);
    const r0 = Math.max(0, Math.floor(cy) - ryCells);
    const r1 = Math.min(bufH - 1, Math.floor(cy) + ryCells);
    const rSq = hitRadiusPx * hitRadiusPx;

    let visited = 0;
    for (let py = r0; py <= r1; py++) {
      const dyPx = (py + 0.5) * cellH - sy;
      const dySq = dyPx * dyPx;
      if (dySq > rSq) continue;
      const rowOff = py * bufW;
      for (let px = c0; px <= c1; px++) {
        const dxPx = (px + 0.5) * cellW - sx;
        if (dxPx * dxPx + dySq > rSq) continue;
        visited++;
        const idx = rowOff + px;
        if (aBuf[idx] < 24) continue;
        const kd = kindBuf[idx];
        if (kd === KIND_BG || kd === KIND_WRAP || kd === KIND_RIBBON) continue;
        if (kd === KIND_STEM || kd === KIND_LEAF || kd === KIND_CALYX) {
          floraHitOut._foliage++;
        } else {
          floraHitOut._petal++;
        }
      }
    }
    floraHitOut._visited += visited;

    if (floretCount > 0) {
      const flRSq = (hitRadiusPx + 5) * (hitRadiusPx + 5);
      const invScale = 1 / GLYPH_SCALE;
      for (let i = 0; i < floretCount; i++) {
        if (floretVis[i] === 0) continue;
        const fx = floretSX[i] * invScale;
        const fy = floretSY[i] * invScale;
        const dx = fx - sx;
        const dy = fy - sy;
        if (dx * dx + dy * dy <= flRSq) {
          floraHitOut._floret++;
        }
      }
    }

    if (floraHitOut._petal === 0 && floraHitOut._foliage === 0 && floraHitOut._floret === 0) {
      for (let i = 0; i < cachedBloomAnchors.length; i++) {
        const a = cachedBloomAnchors[i];
        if (a.kind === "bud" || (a.openProgress ?? 1) <= 0.35) continue;
        const cupR = Math.min(hitRadiusPx * 1.4, (a.scale || 80) * 0.28);
        const dx = sx - a.screenX;
        const dy = sy - a.screenY;
        if (dx * dx + dy * dy <= cupR * cupR) {
          floraHitOut._petal++;
          break;
        }
      }
    }
  }

  function sampleFloraHit(x, y, prevX, prevY, hitRadiusPx = 18) {
    floraHitOut._petal = 0;
    floraHitOut._foliage = 0;
    floraHitOut._floret = 0;
    floraHitOut._visited = 0;

    sampleFloraPoint(x, y, hitRadiusPx);
    if (Number.isFinite(prevX) && Number.isFinite(prevY)) {
      const stepDist = Math.hypot(x - prevX, y - prevY);
      if (stepDist > hitRadiusPx * 1.1) {
        sampleFloraPoint((x + prevX) * 0.5, (y + prevY) * 0.5, hitRadiusPx);
      }
    }

    const totalHits = floraHitOut._petal + floraHitOut._foliage + floraHitOut._floret;
    floraHitOut.hit = totalHits > 0;
    floraHitOut.petalHits = floraHitOut._petal;
    floraHitOut.foliageHits = floraHitOut._foliage;
    floraHitOut.floretHits = floraHitOut._floret;
    floraHitOut.localCoverage = floraHitOut._visited > 0
      ? clamp((floraHitOut._petal + floraHitOut._foliage) / floraHitOut._visited + (floraHitOut._floret > 0 ? 0.12 : 0), 0, 1)
      : (floraHitOut._floret > 0 ? 0.25 : 0);
    floraHitOut.foliageRatio = totalHits > 0
      ? clamp(floraHitOut._foliage / totalHits, 0.15, 0.88)
      : 0.35;
    floraHitOut.anchorCount = cachedBloomAnchors.length;
    floraHitOut.floretCount = floretCount;
    return floraHitOut;
  }

  function getOrbit() {
    return { orbitYaw, orbitPitch, orbitYawVel, orbitPitchVel };
  }

  function getBloomAnchors() {
    return cachedBloomAnchors.slice();
  }

  function getActivePollenCount() {
    return activePollenCount;
  }

  function getElapsed() {
    return elapsed;
  }

  function getCellPitch() {
    return { cellW, cellH };
  }

  function getLayout() {
    return layout;
  }

  allocateBuffers(initialWidth, initialHeight);
  layout = computeLayout(initialWidth, initialHeight, activeLayoutProfile);

  return {
    cam,
    rotOut, projOut, bezOut, tanOut, nTmp, anchorPosTmp, shadeOut,
    meshWX, meshWY, meshWZ, meshPX, meshPY, meshPZ, meshNX, meshNY, meshNZ, meshU, meshV,
    tubeLX, tubeLY, tubeLZ, tubeMX, tubeMY, tubeMZ, tubeRX, tubeRY, tubeRZ, tubeT,
    setLayoutProfile,
    resize,
    beginUpdate,
    updatePollen,
    beginRender,
    finishRender,
    sampleBreeze,
    projectToScreenInto,
    projectToBufferInto,
    computeBrushForce,
    rasterizeTri,
    drawTube,
    drawLeaf,
    spawnPollenBurst,
    resetPollen,
    triggerOrbitReset,
    pushAnchor,
    pushDewdrop,
    drawBranchlet3D,
    pushDepthFloret,
    computeHullBounds,
    getOrbit,
    getBloomAnchors,
    sampleFloraHit,
    getActivePollenCount,
    getElapsed,
    getCellPitch,
    getLayout,
  };
}
