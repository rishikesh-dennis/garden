// Vintage Letters Room Module
// Edit LETTERS_DATA below to personalize the three sealed envelopes and their letters.

import { clamp, createGyroTracker, createSpringGimbal } from "./tilt-gimbal.js";

export const LETTERS_DATA = [
  {
    id: "letter-01",
    number: "no. 01",
    theme: "parchment",
    sealSymbol: "♥",
    postmark: "vellore → mangalore",
    date: "october 14",
    title: "for the days we are miles apart",
    body: [
      "I wanted you to have something quiet you could unseal whenever the distance between two cities feels a little too loud.",
      "",
      "Even on ordinary evenings when time moves fast and screens stay small, my favorite part of the day is still hearing your voice tell me everything that happened since morning.",
      "",
      "Keep this close until the next train, the next golden hour, and the next time I get to reach for your hand instead of my phone.",
    ].join("\n"),
  },
  {
    id: "letter-02",
    number: "no. 02",
    theme: "rose",
    sealSymbol: "R&N",
    postmark: "written past midnight",
    date: "november 02",
    title: "little things i keep remembering",
    body: [
      "Somewhere between half-finished coffees, late calls, and photos we took without overthinking, you somehow became my favorite habit without even trying.",
      "",
      "It is the way you soften right before you laugh, the quiet honesty in everything you say, and how being near you makes every crowded place feel completely still.",
      "",
      "If you ever wonder whether the smallest moments stay with me — I saved this whole midnight envelope just to tell you they always do.",
    ].join("\n"),
  },
  {
    id: "letter-03",
    number: "no. 03",
    theme: "burgundy",
    sealSymbol: "✦",
    postmark: "open whenever",
    date: "always",
    title: "one quiet promise",
    body: [
      "There will be busy weeks ahead, new places we have not walked yet, and seasons neither of us can map from here.",
      "",
      "Whenever you feel tired or unsure, come back to this small dark room and break this seal again: no matter how much changes around us, I am still choosing you with the same stubborn gentleness.",
      "",
      "Always yours, in every ordinary day and every quiet mile between us.",
    ].join("\n"),
  },
];

export const UNSEALED_STORAGE_KEY = "garden_unsealed_letters";
const SWIPE_UNSEAL_THRESHOLD_PX = 40;
const SWIPE_FULL_PULL_PX = 58;
const OPENED_REST_ANGLE = 118;

const THEME_DEFS = {
  parchment: {
    paperTop: "#ebe1ce",
    paperBottom: "#d4c3a3",
    flapTop: "#e3d6be",
    flapBottom: "#cdb995",
    lining: "#efe6d6",
    ink: "#2c1e16",
    mutedInk: "rgba(44, 30, 22, 0.66)",
    border: "rgba(44, 30, 22, 0.28)",
    foldShadow: "rgba(92, 66, 42, 0.20)",
    sealBg: "#9f1239",
    sealEdge: "#6e0a26",
    sealHighlight: "rgba(255, 224, 230, 0.34)",
    sealInk: "#fde8ec",
    sheetBg: "#ece2cf",
    sheetEdge: "#dbcaa9",
    accent: "#9f1239",
    stain:
      "radial-gradient(circle at 86% 84%, rgba(139, 98, 57, 0.14) 0%, rgba(139, 98, 57, 0.04) 24%, transparent 48%), radial-gradient(circle at 12% 16%, rgba(154, 114, 70, 0.09) 0%, transparent 32%)",
  },
  rose: {
    paperTop: "#dfc0c7",
    paperBottom: "#be8a96",
    flapTop: "#d8adb7",
    flapBottom: "#b67e8b",
    lining: "#ead0d6",
    ink: "#28131d",
    mutedInk: "rgba(40, 19, 29, 0.68)",
    border: "rgba(40, 19, 29, 0.26)",
    foldShadow: "rgba(84, 32, 52, 0.22)",
    sealBg: "#b45309",
    sealEdge: "#78350f",
    sealHighlight: "rgba(254, 243, 199, 0.40)",
    sealInk: "#fef3c7",
    sheetBg: "#e3c5cc",
    sheetEdge: "#cda0ab",
    accent: "#b45309",
    stain:
      "radial-gradient(circle at 18% 82%, rgba(120, 53, 74, 0.10) 0%, transparent 44%)",
  },
  burgundy: {
    paperTop: "#2f1923",
    paperBottom: "#1d1016",
    flapTop: "#361d28",
    flapBottom: "#221219",
    lining: "#422331",
    ink: "#f3e5ab",
    mutedInk: "rgba(243, 229, 171, 0.68)",
    border: "rgba(243, 229, 171, 0.26)",
    foldShadow: "rgba(0, 0, 0, 0.42)",
    sealBg: "#f5f5f4",
    sealEdge: "#cbd5e1",
    sealHighlight: "rgba(255, 255, 255, 0.80)",
    sealInk: "#3f2e36",
    sheetBg: "#27151d",
    sheetEdge: "#190c12",
    accent: "#f3e5ab",
    stain:
      "radial-gradient(circle at 80% 18%, rgba(243, 229, 171, 0.06) 0%, transparent 45%)",
  },
};

export function readUnsealedLetters() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(UNSEALED_STORAGE_KEY));
    if (!Array.isArray(raw)) return new Set();
    return new Set(raw.map((id) => String(id).trim()).filter(Boolean));
  } catch {
    return new Set();
  }
}

function saveUnsealedLetters(set) {
  try {
    window.localStorage.setItem(UNSEALED_STORAGE_KEY, JSON.stringify([...set]));
  } catch {
    // Ignore private-mode storage restrictions cleanly
  }
}

function applyThemeVars(el, themeName) {
  const t = THEME_DEFS[themeName] || THEME_DEFS.parchment;
  el.dataset.theme = themeName || "parchment";
  el.style.setProperty("--env-paper-top", t.paperTop);
  el.style.setProperty("--env-paper-bottom", t.paperBottom);
  el.style.setProperty("--env-flap-top", t.flapTop);
  el.style.setProperty("--env-flap-bottom", t.flapBottom);
  el.style.setProperty("--env-lining", t.lining);
  el.style.setProperty("--env-ink", t.ink);
  el.style.setProperty("--env-muted-ink", t.mutedInk);
  el.style.setProperty("--env-border", t.border);
  el.style.setProperty("--env-fold-shadow", t.foldShadow);
  el.style.setProperty("--env-seal-bg", t.sealBg);
  el.style.setProperty("--env-seal-edge", t.sealEdge);
  el.style.setProperty("--env-seal-highlight", t.sealHighlight);
  el.style.setProperty("--env-seal-ink", t.sealInk);
  el.style.setProperty("--env-sheet-bg", t.sheetBg);
  el.style.setProperty("--env-sheet-edge", t.sheetEdge);
  el.style.setProperty("--env-accent", t.accent);
  el.style.setProperty("--env-stain", t.stain);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function createEnvelopeMarkup(letter, { isInteractive = false } = {}) {
  const symbol = escapeHtml(letter.sealSymbol || "♥");
  const num = escapeHtml(letter.number || "no. 01");
  const postmark = escapeHtml(letter.postmark || "");

  return `
    <div class="envelope-body">
      <div class="envelope-pocket-back" aria-hidden="true"></div>
      <div class="envelope-peek-sheet" aria-hidden="true">
        <span class="peek-rule"></span>
        <span class="peek-rule peek-rule--short"></span>
      </div>

      <svg class="envelope-pocket-folds" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0 L118 112 L0 200 Z" fill="var(--env-paper-top)" opacity="0.96" />
        <path d="M300 0 L182 112 L300 200 Z" fill="var(--env-paper-bottom)" opacity="0.96" />
        <line x1="0" y1="200" x2="118" y2="112" stroke="var(--env-fold-shadow)" stroke-width="1.2" />
        <line x1="300" y1="200" x2="182" y2="112" stroke="var(--env-fold-shadow)" stroke-width="1.2" />
        <path d="M0 200 L150 96 L300 200 Z" fill="var(--env-paper-bottom)" opacity="0.98" />
        <path d="M0 200 L150 96 L300 200" fill="none" stroke="var(--env-border)" stroke-width="1" />
      </svg>

      <div class="envelope-frame" aria-hidden="true">
        <span class="corner corner--tl">╔</span>
        <span class="corner corner--tr">╗</span>
        <span class="corner corner--bl">╚</span>
        <span class="corner corner--br">╝</span>
      </div>

      <div class="envelope-dispatch">${num}</div>

      <div class="envelope-flap-hinge">
        <div class="envelope-flap-front">
          <svg class="flap-svg" viewBox="0 0 300 176" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="flapGrad-${escapeHtml(letter.id)}-${isInteractive ? "fg" : "bg"}" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="var(--env-flap-top)" />
                <stop offset="100%" stop-color="var(--env-flap-bottom)" />
              </linearGradient>
            </defs>
            <path d="M0 0 L300 0 L150 172 Z" fill="url(#flapGrad-${escapeHtml(letter.id)}-${isInteractive ? "fg" : "bg"})" />
            <path d="M0 0 L150 172 L300 0" fill="none" stroke="var(--env-border)" stroke-width="1.25" />
          </svg>
          <div class="envelope-postmark" aria-hidden="true">
            <div class="postmark-top">[ &#10022; post ] &nbsp;&#8776;&#8776;&#8776;</div>
            <div class="postmark-loc">${postmark}</div>
          </div>
        </div>
        <div class="envelope-flap-inner" aria-hidden="true">
          <svg class="flap-svg" viewBox="0 0 300 176" preserveAspectRatio="none">
            <path d="M0 0 L300 0 L150 172 Z" fill="var(--env-lining)" />
            <path d="M0 0 L150 172 L300 0" fill="none" stroke="var(--env-border)" stroke-width="1.25" />
          </svg>
        </div>

        <button
          type="button"
          class="wax-seal ${isInteractive ? "wax-seal--interactive" : ""}"
          aria-label="Wax seal ${symbol}, tap or swipe up to open letter"
          ${isInteractive ? "" : 'tabindex="-1"'}
        >
          <span class="seal-whole">${symbol}</span>
          <span class="seal-half seal-half--left" aria-hidden="true"></span>
          <span class="seal-half seal-half--right" aria-hidden="true"></span>
        </button>
      </div>

      ${
        isInteractive
          ? '<div class="flap-hit-zone" aria-hidden="true"></div>'
          : ""
      }
      <div class="envelope-sheen" aria-hidden="true"></div>
    </div>
  `;
}

/**
 * Interactive Vintage Letters Room Controller
 */
export function createLettersRoom(elements, letters = LETTERS_DATA) {
  const {
    stageEl,
    completionNoteEl,
    inspectOverlayEl,
    inspectVeilEl,
    inspectEnvelopeWrapEl,
    inspectGimbalEl,
    inspectPromptEl,
    btnSetDownEl,
    letterBackdropEl,
    letterSheetEl,
    letterNumberEl,
    letterDateEl,
    letterPostmarkEl,
    letterTitleEl,
    letterBodyEl,
    btnSheetBackEl,
  } = elements;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const unsealedSet = readUnsealedLetters();
  const slotsMap = new Map();
  const bobs = [];

  let mode = "stage"; // "stage" | "inspecting" | "unsealing" | "reading"
  let activeLetter = null;
  let unsealTimers = [];
  let running = false;
  let rafId = 0;
  let lastTimestamp = 0;
  let elapsed = 0;
  let avgCpuMs = 0;

  // Foreground gimbal & gyro
  const MAX_TILT = 18;
  const gimbal = createSpringGimbal({
    maxTiltX: MAX_TILT,
    maxTiltY: MAX_TILT,
    dragStiffness: 185,
    dragDamping: 18,
    restStiffness: 118,
    restDamping: 14,
  });

  const gyro = createGyroTracker({
    maxTiltX: 16,
    maxTiltY: 16,
    gainX: 0.38,
    gainY: 0.42,
    smoothingHz: 8.5,
  });

  // Pointer drag state on raised envelope
  const drag = {
    active: false,
    mode: "tilt", // "tilt" | "flap"
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastMoveTime: 0,
    velTiltX: 0,
    velTiltY: 0,
    anchorTiltX: 0,
    anchorTiltY: 0,
    targetTiltX: 0,
    targetTiltY: 0,
    totalTravel: 0,
    flapAngle: 0,
    swipedPast: false,
  };

  let hoverActive = false;
  let hoverTiltX = 0;
  let hoverTiltY = 0;
  let fgEls = null;

  function clearUnsealTimers() {
    for (const id of unsealTimers) window.clearTimeout(id);
    unsealTimers = [];
  }

  function updateCompletionNote() {
    if (!completionNoteEl) return;
    const allDone = letters.length > 0 && letters.every((l) => unsealedSet.has(l.id));
    completionNoteEl.hidden = !allDone;
    if (allDone) {
      requestAnimationFrame(() => completionNoteEl.classList.add("is-visible"));
    } else {
      completionNoteEl.classList.remove("is-visible");
    }
  }

  function syncSlotStates() {
    for (const letter of letters) {
      const slot = slotsMap.get(letter.id);
      if (!slot) continue;
      const isOpened = unsealedSet.has(letter.id);
      slot.classList.toggle("is-unsealed", isOpened);
      const sealWhole = slot.querySelector(".seal-whole");
      if (sealWhole) sealWhole.setAttribute("aria-hidden", isOpened ? "true" : "false");
    }
    updateCompletionNote();
  }

  function buildStage() {
    stageEl.replaceChildren();
    bobs.length = 0;
    letters.forEach((letter, idx) => {
      const slot = document.createElement("div");
      slot.className = "envelope-slot";
      slot.dataset.letterId = letter.id;
      slot.dataset.slotIdx = String(idx);
      slot.setAttribute("role", "button");
      slot.setAttribute("tabindex", "0");
      slot.setAttribute("aria-label", `Pick up ${letter.number}: ${letter.postmark}`);

      const bob = document.createElement("div");
      bob.className = "envelope-bob";
      const card = document.createElement("div");
      card.className = "envelope-card";
      applyThemeVars(card, letter.theme);
      card.innerHTML = createEnvelopeMarkup(letter, { isInteractive: false });

      bob.appendChild(card);
      slot.appendChild(bob);
      stageEl.appendChild(slot);

      slotsMap.set(letter.id, slot);
      bobs.push({
        slot,
        bob,
        phase: idx * 2.1,
        ampY: 5.5 + (idx % 2) * 1.4,
      });

      slot.addEventListener("click", () => {
        if (mode !== "stage") return;
        pickUpEnvelope(letter.id, slot);
      });
      slot.addEventListener("keydown", (e) => {
        if (mode !== "stage") return;
        if (e.code === "Enter" || e.code === "Space") {
          e.preventDefault();
          pickUpEnvelope(letter.id, slot);
        }
      });
    });

    syncSlotStates();
  }

  function setFgFlapAngle(deg, instant = false) {
    if (!fgEls?.flapHinge) return;
    fgEls.flapHinge.style.transition = instant
      ? "none"
      : "transform 0.34s cubic-bezier(0.22, 1, 0.36, 1)";
    fgEls.flapHinge.style.transform = `rotateX(${clamp(deg, 0, 180).toFixed(1)}deg)`;
    if (fgEls.peekSheet) {
      const peekOpacity = clamp((deg - 28) / 70, 0, 1);
      fgEls.peekSheet.style.opacity = peekOpacity.toFixed(2);
      fgEls.peekSheet.style.transform = `translateY(${(-peekOpacity * 10).toFixed(1)}px)`;
    }
  }

  function paintFgSheen() {
    if (!fgEls?.sheen) return;
    const normY = clamp(gimbal.curY / MAX_TILT, -1, 1);
    const normX = clamp(gimbal.curX / MAX_TILT, -1, 1);
    const tiltMag = Math.hypot(normX, normY);
    const angle = 128 + normY * 26 - normX * 16;
    const shiftPct = 50 + normY * 32 - normX * 24;
    const alpha = clamp(0.10 + tiltMag * 0.16, 0.08, 0.28);
    fgEls.sheen.style.background = `linear-gradient(${angle.toFixed(1)}deg, rgba(255,255,255,0) ${(
      shiftPct - 28
    ).toFixed(1)}%, rgba(255,253,247,${alpha.toFixed(3)}) ${shiftPct.toFixed(
      1
    )}%, rgba(255,255,255,0) ${(shiftPct + 28).toFixed(1)}%)`;
  }

  function emitWaxSparks() {
    if (reducedMotion.matches || !fgEls?.sealBtn) return;
    const rect = fgEls.sealBtn.getBoundingClientRect();
    const ox = rect.left + rect.width * 0.5;
    const oy = rect.top + rect.height * 0.5;
    const theme = THEME_DEFS[activeLetter?.theme || "parchment"] || THEME_DEFS.parchment;
    const colors = [theme.sealBg, "#fde047", "#fffdf7"];
    const glyphs = ["✦", "*", "·"];

    for (let i = 0; i < 14; i++) {
      const spark = document.createElement("span");
      spark.className = "wax-spark";
      spark.textContent = glyphs[i % glyphs.length];
      spark.style.color = colors[i % colors.length];
      spark.style.left = `${ox}px`;
      spark.style.top = `${oy}px`;
      inspectOverlayEl.appendChild(spark);

      const ang = (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const dist = 24 + Math.random() * 44;
      const dx = Math.cos(ang) * dist;
      const dy = Math.sin(ang) * dist - 14;
      const anim = spark.animate(
        [
          { opacity: 0, transform: "translate(-50%, -50%) scale(0.5)" },
          { opacity: 1, transform: `translate(${(dx * 0.45).toFixed(1)}px, ${(dy * 0.45).toFixed(1)}px) scale(1.1)`, offset: 0.3 },
          { opacity: 0, transform: `translate(${dx.toFixed(1)}px, ${(dy + 26).toFixed(1)}px) scale(0.6)` },
        ],
        { duration: 540 + Math.random() * 240, easing: "ease-out" }
      );
      anim.onfinish = () => spark.remove();
    }
  }

  function mountForegroundEnvelope(letter) {
    const isUnsealed = unsealedSet.has(letter.id);
    inspectEnvelopeWrapEl.replaceChildren();

    const fgCard = document.createElement("div");
    fgCard.className = `envelope-card envelope-card--fg ${isUnsealed ? "is-unsealed" : ""}`;
    applyThemeVars(fgCard, letter.theme);
    fgCard.innerHTML = createEnvelopeMarkup(letter, { isInteractive: true });
    inspectEnvelopeWrapEl.appendChild(fgCard);

    fgEls = {
      card: fgCard,
      flapHinge: fgCard.querySelector(".envelope-flap-hinge"),
      flapHit: fgCard.querySelector(".flap-hit-zone"),
      sealBtn: fgCard.querySelector(".wax-seal"),
      peekSheet: fgCard.querySelector(".envelope-peek-sheet"),
      sheen: fgCard.querySelector(".envelope-sheen"),
    };

    const initialFlapDeg = isUnsealed ? OPENED_REST_ANGLE : 0;
    drag.flapAngle = initialFlapDeg;
    setFgFlapAngle(initialFlapDeg, true);

    if (inspectPromptEl) {
      inspectPromptEl.textContent = isUnsealed
        ? "tap seal to open (or swipe up)"
        : "swipe up on the flap to unseal";
      inspectPromptEl.hidden = false;
    }

    // Wire tactile drag & swipe-up unsealing on raised envelope
    fgEls.sealBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (mode !== "inspecting" || drag.totalTravel >= 12) return;
      unsealAndOpen();
    });
  }

  function pickUpEnvelope(letterId, sourceSlot = null) {
    const letter = letters.find((l) => l.id === letterId);
    if (!letter || mode !== "stage") return;

    clearUnsealTimers();
    activeLetter = letter;
    mode = "inspecting";
    drag.active = false;
    drag.totalTravel = 0;
    gimbal.reset(0);
    gyro.resetCalibration();

    mountForegroundEnvelope(letter);

    stageEl.classList.add("is-dimmed");
    inspectOverlayEl.hidden = false;
    if (btnSetDownEl) btnSetDownEl.hidden = false;

    void inspectOverlayEl.offsetWidth;
    inspectOverlayEl.classList.add("is-active");
    inspectVeilEl.classList.add("is-visible");

    // Spatial FLIP zoom-in from clicked floating slot when motion is enabled
    if (sourceSlot && !reducedMotion.matches && typeof inspectEnvelopeWrapEl.animate === "function") {
      const fromRect = sourceSlot.getBoundingClientRect();
      const toRect = inspectEnvelopeWrapEl.getBoundingClientRect();
      if (fromRect.width > 0 && toRect.width > 0) {
        const dx = fromRect.left + fromRect.width / 2 - (toRect.left + toRect.width / 2);
        const dy = fromRect.top + fromRect.height / 2 - (toRect.top + toRect.height / 2);
        const scale = clamp(fromRect.width / toRect.width, 0.45, 0.9);
        inspectEnvelopeWrapEl.animate(
          [
            { opacity: 0.72, transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scale.toFixed(3)})` },
            { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" },
          ],
          { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
      }
    }
  }

  function showLetterSheet(letter) {
    if (!letter || !letterBackdropEl || !letterSheetEl) return;
    mode = "reading";
    applyThemeVars(letterSheetEl, letter.theme);
    if (letterNumberEl) letterNumberEl.textContent = letter.number || "";
    if (letterDateEl) letterDateEl.textContent = letter.date || "";
    if (letterPostmarkEl) letterPostmarkEl.textContent = letter.postmark || "";
    if (letterTitleEl) letterTitleEl.textContent = letter.title || "";
    if (letterBodyEl) letterBodyEl.textContent = letter.body || "";

    if (inspectPromptEl) inspectPromptEl.hidden = true;
    if (btnSetDownEl) btnSetDownEl.hidden = true;

    letterBackdropEl.hidden = false;
    void letterBackdropEl.offsetWidth;
    letterBackdropEl.classList.add("is-visible");
    btnSheetBackEl?.focus({ preventScroll: true });
  }

  function unsealAndOpen() {
    if (!activeLetter || mode !== "inspecting") return;
    mode = "unsealing";
    clearUnsealTimers();

    const wasAlreadyUnsealed = unsealedSet.has(activeLetter.id);
    if (!wasAlreadyUnsealed) {
      unsealedSet.add(activeLetter.id);
      saveUnsealedLetters(unsealedSet);
      emitWaxSparks();
    }

    syncSlotStates();

    if (fgEls?.card) {
      fgEls.card.classList.add("is-unsealed", "is-cracking");
    }
    if (inspectPromptEl) inspectPromptEl.hidden = true;

    window.GardenSound?.playFlipChime?.();
    setFgFlapAngle(176, false);

    if (fgEls?.peekSheet) {
      fgEls.peekSheet.style.transition = "opacity 0.28s ease, transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)";
      fgEls.peekSheet.style.opacity = "1";
      fgEls.peekSheet.style.transform = "translateY(-26px)";
    }

    const delayMs = reducedMotion.matches ? 20 : wasAlreadyUnsealed ? 220 : 360;
    const t = window.setTimeout(() => {
      if (mode !== "unsealing" || !activeLetter) return;
      showLetterSheet(activeLetter);
    }, delayMs);
    unsealTimers.push(t);
  }

  function setBackDown() {
    if (mode === "stage") return;
    clearUnsealTimers();
    mode = "stage";
    drag.active = false;
    activeLetter = null;

    letterBackdropEl?.classList.remove("is-visible");
    inspectOverlayEl?.classList.remove("is-active");
    inspectVeilEl?.classList.remove("is-visible");
    stageEl?.classList.remove("is-dimmed");
    if (btnSetDownEl) btnSetDownEl.hidden = true;
    if (inspectPromptEl) inspectPromptEl.hidden = true;

    const finishDelay = reducedMotion.matches ? 10 : 220;
    const t = window.setTimeout(() => {
      if (mode !== "stage") return;
      if (letterBackdropEl) letterBackdropEl.hidden = true;
      if (inspectOverlayEl) inspectOverlayEl.hidden = true;
      inspectEnvelopeWrapEl?.replaceChildren();
      fgEls = null;
    }, finishDelay);
    unsealTimers.push(t);
  }

  function onInspectPointerDown(e) {
    if (mode !== "inspecting" || !fgEls?.card) return;
    if (e.target.closest?.("button:not(.wax-seal), a")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    const hitFlap = Boolean(e.target.closest?.(".wax-seal, .flap-hit-zone"));
    drag.active = true;
    drag.mode = hitFlap ? "flap" : "tilt";
    drag.pointerId = e.pointerId;
    drag.startX = e.clientX;
    drag.startY = e.clientY;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.lastMoveTime = performance.now();
    drag.velTiltX = 0;
    drag.velTiltY = 0;
    drag.anchorTiltX = gimbal.curX;
    drag.anchorTiltY = gimbal.curY;
    drag.targetTiltX = gimbal.curX;
    drag.targetTiltY = gimbal.curY;
    drag.totalTravel = 0;
    drag.hitSeal = Boolean(e.target.closest?.(".wax-seal"));
    drag.swipedPast = false;
    gimbal.targetScale = 1.02;
  }

  function onInspectPointerMove(e) {
    if (mode !== "inspecting") return;

    if (drag.active && e.pointerId === drag.pointerId) {
      const now = performance.now();
      const dt = Math.max(0.004, (now - drag.lastMoveTime) / 1000);
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      const stepDx = e.clientX - drag.lastX;
      const stepDy = e.clientY - drag.lastY;
      drag.totalTravel += Math.hypot(stepDx, stepDy);
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.lastMoveTime = now;

      const upPull = -dy;
      if (drag.mode === "flap" && upPull > 4) {
        const baseDeg = unsealedSet.has(activeLetter?.id) ? OPENED_REST_ANGLE : 0;
        const progress = clamp(upPull / SWIPE_FULL_PULL_PX, 0, 1);
        const angle = baseDeg + progress * (174 - baseDeg);
        drag.flapAngle = angle;
        setFgFlapAngle(angle, true);

        // Gentle tactile tilt back while lifting flap
        drag.targetTiltX = clamp(-progress * 10, -MAX_TILT, MAX_TILT);
        drag.targetTiltY = clamp(dx * 0.08, -MAX_TILT, MAX_TILT);

        if (upPull >= SWIPE_UNSEAL_THRESHOLD_PX) {
          drag.swipedPast = true;
          drag.active = false;
          drag.pointerId = null;
          gimbal.targetScale = 1.0;
          unsealAndOpen();
        }
        return;
      }

      const sensitivity = window.innerWidth < 640 ? 0.14 : 0.11;
      drag.targetTiltY = clamp(drag.anchorTiltY + dx * sensitivity, -MAX_TILT, MAX_TILT);
      drag.targetTiltX = clamp(drag.anchorTiltX - dy * sensitivity, -MAX_TILT, MAX_TILT);

      if (dt < 0.12) {
        drag.velTiltY = drag.velTiltY * 0.45 + ((stepDx * sensitivity) / dt) * 0.55;
        drag.velTiltX = drag.velTiltX * 0.45 + ((-stepDy * sensitivity) / dt) * 0.55;
      }
      return;
    }

    if (e.pointerType !== "touch") {
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      const nx = (e.clientX / vw - 0.5) * 2;
      const ny = (e.clientY / vh - 0.5) * 2;
      hoverActive = true;
      hoverTiltY = clamp(nx * 5.2, -6, 6);
      hoverTiltX = clamp(-ny * 4.6, -5.5, 5.5);
    }
  }

  function onInspectPointerUp(e) {
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    const upPull = drag.startY - e.clientY;
    const wasFlapMode = drag.mode === "flap";
    const smallTap = drag.totalTravel < 12;

    drag.active = false;
    drag.pointerId = null;
    gimbal.targetScale = 1.0;

    if (mode === "inspecting" && wasFlapMode) {
      if (upPull >= SWIPE_UNSEAL_THRESHOLD_PX) {
        unsealAndOpen();
        return;
      }
      if (smallTap && (drag.hitSeal || unsealedSet.has(activeLetter?.id))) {
        unsealAndOpen();
        return;
      }
      // Spring flap back cleanly if released before threshold
      const restDeg = unsealedSet.has(activeLetter?.id) ? OPENED_REST_ANGLE : 0;
      setFgFlapAngle(restDeg, false);
    }

    if (drag.totalTravel >= 12) {
      gimbal.injectVelocity(
        clamp(drag.velTiltX * 0.25, -75, 75),
        clamp(drag.velTiltY * 0.25, -75, 75)
      );
    }
  }

  function stepFrame(dt) {
    elapsed += dt;
    gyro.step(dt);

    // Stage idle float
    if (!reducedMotion.matches) {
      for (const item of bobs) {
        const y = Math.sin(elapsed * 1.15 + item.phase) * item.ampY;
        const rot = Math.cos(elapsed * 0.8 + item.phase) * 0.85;
        item.bob.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      }
    }

    if (mode === "inspecting" || mode === "unsealing") {
      const gyroState = gyro.getState();
      const idleX = Math.sin(elapsed * 0.9) * 1.1;
      const idleY = Math.cos(elapsed * 0.72) * 1.1;

      let goalX = idleX;
      let goalY = idleY;
      if (drag.active) {
        goalX = drag.targetTiltX;
        goalY = drag.targetTiltY;
      } else {
        if (gyroState.enabled && gyroState.calibrated) {
          goalX += gyroState.tiltX;
          goalY += gyroState.tiltY;
        }
        if (hoverActive) {
          goalX += hoverTiltX;
          goalY += hoverTiltY;
        }
      }

      gimbal.step(dt, goalX, goalY, drag.active);
      if (inspectGimbalEl) {
        const bobY = Math.sin(elapsed * 1.1) * 4.2;
        inspectGimbalEl.style.transform = `translate3d(0, ${bobY.toFixed(2)}px, 0) rotateX(${gimbal.curX.toFixed(
          2
        )}deg) rotateY(${gimbal.curY.toFixed(2)}deg) scale(${gimbal.scale.toFixed(4)})`;
      }
      paintFgSheen();
    }
  }

  function frame(timestamp) {
    if (!running) return;
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = clamp((timestamp - lastTimestamp) / 1000, 0.001, 0.033);
    lastTimestamp = timestamp;

    const t0 = performance.now();
    stepFrame(dt);
    const cpu = performance.now() - t0;
    avgCpuMs = avgCpuMs ? avgCpuMs * 0.92 + cpu * 0.08 : cpu;

    rafId = requestAnimationFrame(frame);
  }

  function start() {
    buildStage();
    gyro.start();

    inspectOverlayEl?.addEventListener("pointerdown", onInspectPointerDown);
    window.addEventListener("pointermove", onInspectPointerMove, { passive: true });
    window.addEventListener("pointerup", onInspectPointerUp);
    window.addEventListener("pointercancel", onInspectPointerUp);

    if (!running) {
      running = true;
      lastTimestamp = 0;
      rafId = requestAnimationFrame(frame);
    }
  }

  function destroy() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    clearUnsealTimers();
    inspectOverlayEl?.removeEventListener("pointerdown", onInspectPointerDown);
    window.removeEventListener("pointermove", onInspectPointerMove);
    window.removeEventListener("pointerup", onInspectPointerUp);
    window.removeEventListener("pointercancel", onInspectPointerUp);
    gyro.destroy();
  }

  return {
    start,
    destroy,
    pickUpEnvelope,
    unsealAndOpen,
    setBackDown,
    getState: () => ({
      mode,
      activeId: activeLetter?.id || null,
      unsealedIds: [...unsealedSet],
      allUnsealed: letters.every((l) => unsealedSet.has(l.id)),
      curTiltX: +gimbal.curX.toFixed(2),
      curTiltY: +gimbal.curY.toFixed(2),
      gyroEnabled: gyro.getState().enabled,
      avgCpuMs: +avgCpuMs.toFixed(2),
    }),
  };
}
