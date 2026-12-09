// Interactive ASCII butterflies & click/tap stardust bursts

const FONT_FAMILY =
  '"JetBrains Mono", "Fira Code", "Cascadia Code", "SF Mono", Menlo, Consolas, monospace';

const BUTTERFLY_PALETTE = [
  { color: "#d8b4fe", glow: "#c084fc" }, // soft lavender
  { color: "#fde68a", glow: "#fbbf24" }, // warm gold
  { color: "#fbcfe8", glow: "#f472b6" }, // blush pink
  { color: "#bae6fd", glow: "#7dd3fc" }, // ice blue
];

const BUTTERFLY_VARIANTS = [
  ["\\v/", "-v-", "/^\\"],
  ["}i{", ")i(", ">i<"],
  ["~*~", "-*-", "_*_"],
  [">|<", ")|( ", "/|\\"],
];

const SPARKLE_GLYPHS = ["*", "+", "·", "✦"];
const SPARKLE_COLORS = ["#fffdf7", "#fde68a", "#fbcfe8", "#d8b4fe", "#bae6fd"];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

export function createButterflies(initialWidth, initialHeight) {
  const butterflies = [];
  const sparkles = [];
  const BUTTERFLY_COUNT = 9;

  function initButterflies(width, height) {
    butterflies.length = 0;
    const cx = width * 0.5;
    const cy = height * 0.52;

    for (let i = 0; i < BUTTERFLY_COUNT; i++) {
      const palette = BUTTERFLY_PALETTE[i % BUTTERFLY_PALETTE.length];
      const frames = BUTTERFLY_VARIANTS[i % BUTTERFLY_VARIANTS.length];
      const angle = (i / BUTTERFLY_COUNT) * Math.PI * 2;
      const orbitR = Math.min(width, height) * randomRange(0.14, 0.28);

      butterflies.push({
        id: i,
        x: cx + Math.cos(angle) * orbitR,
        y: cy + Math.sin(angle) * orbitR * 0.7 - 36,
        vx: randomRange(-18, 18),
        vy: randomRange(-14, 14),
        homeIndex: i,
        orbitAngle: angle,
        orbitSpeed: (i % 2 === 0 ? 1 : -1) * randomRange(0.32, 0.58),
        orbitRadiusX: randomRange(36, 84),
        orbitRadiusY: randomRange(22, 54),
        bobPhase: randomRange(0, Math.PI * 2),
        flapPhase: randomRange(0, Math.PI * 2),
        flapSpeed: randomRange(7.8, 11.2),
        curiosityAngle: (i / BUTTERFLY_COUNT) * Math.PI * 2,
        curiosityDist: randomRange(18, 50),
        trailTimer: randomRange(0, 0.3),
        color: palette.color,
        glowColor: palette.glow,
        frames,
        scale: randomRange(0.94, 1.14),
        tilt: 0,
      });
    }
  }

  function resize(width, height) {
    if (butterflies.length === 0) {
      initButterflies(width, height);
    }
    for (const b of butterflies) {
      b.x = clamp(b.x, 16, Math.max(20, width - 16));
      b.y = clamp(b.y, 16, Math.max(20, height - 16));
    }
  }

  function emitBurst(x, y, count = Math.floor(randomRange(18, 26))) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + randomRange(-0.22, 0.22);
      const speed = randomRange(44, 168);
      sparkles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - randomRange(6, 26),
        drag: randomRange(2.1, 3.3),
        gravity: randomRange(16, 40),
        life: 0,
        maxLife: randomRange(0.7, 1.38),
        glyph: SPARKLE_GLYPHS[Math.floor(Math.random() * SPARKLE_GLYPHS.length)],
        color: SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)],
        size: randomRange(10, 15.5),
        twinklePhase: randomRange(0, Math.PI * 2),
      });
    }

    // Playful flutter impulse to nearby butterflies
    for (const b of butterflies) {
      const dx = b.x - x;
      const dy = b.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist < 190 && dist > 1) {
        const push = (1 - dist / 190) * 105;
        b.vx += (dx / dist) * push;
        b.vy += (dy / dist) * push - 22;
      }
    }
  }

  function emitTrailSparkle(x, y, color) {
    if (sparkles.length > 200) {
      return;
    }
    sparkles.push({
      x: x + randomRange(-4, 4),
      y: y + randomRange(-4, 4),
      vx: randomRange(-12, 12),
      vy: randomRange(-8, 16),
      drag: 2.5,
      gravity: 10,
      life: 0,
      maxLife: randomRange(0.35, 0.68),
      glyph: Math.random() > 0.45 ? "·" : "+",
      color,
      size: randomRange(8.5, 11.5),
      twinklePhase: randomRange(0, Math.PI * 2),
    });
  }

  function update(dt, time, width, height, pointer, flora) {
    const targets = flora ? flora.getBloomTargets() : [];
    const bounds = flora
      ? flora.getBounds()
      : { centerX: width * 0.5, centerY: height * 0.54, unit: 400 };

    const pointerIdle = time - pointer.lastActiveTime > 2.6;
    const pointerEngaged = pointer.active && !pointerIdle;
    const attractRadius = clamp(Math.min(width, height) * 0.54, 220, 460);

    for (let i = 0; i < butterflies.length; i++) {
      const b = butterflies[i];
      b.orbitAngle += b.orbitSpeed * dt;
      b.curiosityAngle += (i % 2 === 0 ? 0.95 : -0.95) * dt;

      let targetX = bounds.centerX + Math.cos(b.orbitAngle) * b.orbitRadiusX * 1.35;
      let targetY = bounds.centerY + Math.sin(b.orbitAngle) * b.orbitRadiusY;

      if (targets.length > 0) {
        const flowerTarget = targets[b.homeIndex % targets.length];
        targetX =
          flowerTarget.x +
          Math.cos(b.orbitAngle) * b.orbitRadiusX +
          Math.sin(time * 0.65 + b.bobPhase) * 18;
        targetY =
          flowerTarget.y -
          16 +
          Math.sin(b.orbitAngle * 1.2) * b.orbitRadiusY * 0.72 +
          Math.cos(time * 1.1 + b.bobPhase) * 12;
      }

      let isChasing = false;
      if (pointerEngaged) {
        const dxp = pointer.x - b.x;
        const dyp = pointer.y - b.y;
        const distToPointer = Math.hypot(dxp, dyp);
        if (distToPointer < attractRadius) {
          isChasing = true;
          const weight = clamp(1 - distToPointer / attractRadius, 0.25, 0.95);
          const hoverX =
            pointer.x + Math.cos(b.curiosityAngle) * b.curiosityDist;
          const hoverY =
            pointer.y + Math.sin(b.curiosityAngle) * b.curiosityDist * 0.75 - 10;

          targetX = targetX * (1 - weight) + hoverX * weight;
          targetY = targetY * (1 - weight) + hoverY * weight;
        }
      }

      const dx = targetX - b.x;
      const dy = targetY - b.y;
      const steerGain = isChasing ? 4.0 : 2.15;
      const flutterX = Math.sin(time * 3.1 + b.bobPhase) * 28;
      const flutterY = Math.cos(time * 3.7 + b.bobPhase * 1.3) * 22;

      // Clamped acceleration steering
      const ax = clamp(dx * steerGain + flutterX, -380, 380);
      const ay = clamp(dy * steerGain + flutterY, -380, 380);

      b.vx += ax * dt;
      b.vy += ay * dt;

      const damping = Math.exp(-2.35 * dt);
      b.vx *= damping;
      b.vy *= damping;

      const maxSpeed = isChasing ? 215 : 130;
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > maxSpeed) {
        b.vx = (b.vx / speed) * maxSpeed;
        b.vy = (b.vy / speed) * maxSpeed;
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      const pad = 24;
      if (b.x < pad) b.vx += 85 * dt;
      if (b.x > width - pad) b.vx -= 85 * dt;
      if (b.y < pad) b.vy += 85 * dt;
      if (b.y > height - pad) b.vy -= 85 * dt;

      const desiredTilt = clamp(b.vx / 180, -0.38, 0.38);
      b.tilt += (desiredTilt - b.tilt) * Math.min(1, dt * 8);

      const speedBoost = 1 + (speed / maxSpeed) * 0.85;
      b.flapPhase += b.flapSpeed * speedBoost * dt;

      b.trailTimer -= dt;
      if (b.trailTimer <= 0) {
        b.trailTimer = isChasing ? randomRange(0.14, 0.24) : randomRange(0.3, 0.52);
        emitTrailSparkle(b.x, b.y, b.color);
      }
    }

    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        sparkles.splice(i, 1);
        continue;
      }
      const damp = Math.exp(-s.drag * dt);
      s.vx *= damp;
      s.vy = s.vy * damp + s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
  }

  function render(ctx, time, width) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // 1. Stardust bursts & trail sparkles
    for (const s of sparkles) {
      const t = s.life / s.maxLife;
      const fade = Math.pow(1 - t, 1.5);
      const twinkle = 0.72 + 0.28 * Math.sin(time * 14 + s.twinklePhase);
      ctx.globalAlpha = clamp(fade * twinkle, 0, 1);
      ctx.fillStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 7;
      ctx.font = `600 ${s.size.toFixed(1)}px ${FONT_FAMILY}`;
      ctx.fillText(s.glyph, s.x, s.y);
    }

    // 2. 9 ASCII butterflies
    const baseButterflyFont = width < 640 ? 13.5 : 15;
    for (const b of butterflies) {
      const wave = (Math.sin(b.flapPhase) + 1) * 0.5;
      const frameIdx = wave < 0.33 ? 0 : wave < 0.67 ? 1 : 2;
      const glyph = b.frames[frameIdx].trim();
      const fontSize = baseButterflyFont * b.scale;

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.tilt);
      ctx.globalAlpha = 0.94;
      ctx.fillStyle = b.color;
      ctx.shadowColor = b.glowColor;
      ctx.shadowBlur = 10;
      ctx.font = `600 ${fontSize.toFixed(1)}px ${FONT_FAMILY}`;
      ctx.fillText(glyph, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  initButterflies(initialWidth, initialHeight);

  return {
    resize,
    emitBurst,
    update,
    render,
  };
}
