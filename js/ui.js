// Typewriter letter modal, interactive 3D flip-cards, & seasonal HUD

// --- Easy-to-customize gift copy & keepsake cards ---
const GIFT_CONFIG = {
  letterTitle: "a winter note",
  letterSubtitle: "christmas & new year 2027",
  letterText: `dear friend,

somewhere between the quiet snow of late december and the first soft light of 2027, i wanted to leave you a small garden that never wilts.

here are three tall ivory lilies for calm mornings, and five light-pink carnations for every small joy worth keeping close.

thank you for the warmth, the unhurried conversations, and the steady light you brought into this past year. may the months ahead greet you with gentle mornings, bright skies, and quiet magic around every corner.

merry christmas & happy new year.

— always,
  with warmth`,
  cards: [
    {
      id: "01",
      tag: "memory",
      frontTitle: "winter quiet",
      frontHint: "tap to open",
      backMessage:
        "for the late december evenings when the world slowed down just enough for us to laugh and breathe.",
    },
    {
      id: "02",
      tag: "lily",
      frontTitle: "three tall lilies",
      frontHint: "tap to open",
      backMessage:
        "may the new year bring you steady peace, clear skies, and room to grow at your own unhurried pace.",
    },
    {
      id: "03",
      tag: "bloom",
      frontTitle: "pink carnations",
      frontHint: "tap to open",
      backMessage:
        "a reminder that small kindnesses, inside jokes, and ordinary afternoons are often the truest keepsakes.",
    },
    {
      id: "04",
      tag: "wish",
      frontTitle: "fresh beginnings",
      frontHint: "tap to open",
      backMessage:
        "wishing you projects that spark curiosity, rest that actually restores you, and courage for every leap.",
    },
    {
      id: "05",
      tag: "stardust",
      frontTitle: "little sparks",
      frontHint: "tap to open",
      backMessage:
        "even on the darkest nights, small bright things keep drifting gently across the sky whenever you look up.",
    },
    {
      id: "06",
      tag: "2027",
      frontTitle: "ahead of us",
      frontHint: "tap to open",
      backMessage:
        "here is to another year of shared playlists, warm coffee, and favorite memories we haven't even made yet.",
    },
  ],
};

const SPEED_PRESETS = {
  slow: 46,
  normal: 25,
  fast: 11,
};

export function initUI({ onToggleSeason, getSeasonMode } = {}) {
  const btnOpenLetter = document.getElementById("btn-open-letter");
  const btnOpenCards = document.getElementById("btn-open-cards");
  const btnSeasonToggle = document.getElementById("btn-season-toggle");
  const letterModal = document.getElementById("letter-modal");
  const cardsModal = document.getElementById("cards-modal");
  const letterTitleEl = document.getElementById("letter-modal-title");
  const letterSubtitleEl = document.getElementById("letter-modal-subtitle");
  const letterTextEl = document.getElementById("letter-text");
  const letterCursorEl = document.getElementById("letter-cursor");
  const letterScrollEl = document.querySelector(".letter-scroll");
  const btnSkipLetter = document.getElementById("btn-skip-letter");
  const btnReplayLetter = document.getElementById("btn-replay-letter");
  const speedButtons = Array.from(document.querySelectorAll("[data-speed]"));
  const closeButtons = Array.from(document.querySelectorAll("[data-close-modal]"));
  const cardsGrid = document.getElementById("cards-grid");

  if (!letterModal || !cardsModal || !letterTextEl || !cardsGrid) {
    return { isModalOpen: () => false };
  }

  let activeModal = null;
  let typeTimerId = null;
  let charIndex = 0;
  let currentSpeed = "normal";
  let isTypingDone = false;

  if (letterTitleEl) {
    letterTitleEl.textContent = GIFT_CONFIG.letterTitle;
  }
  if (letterSubtitleEl) {
    letterSubtitleEl.textContent = GIFT_CONFIG.letterSubtitle;
  }

  function syncSeasonButton(mode) {
    if (!btnSeasonToggle) {
      return;
    }
    const isNewYear = mode === "newyear";
    btnSeasonToggle.textContent = isNewYear ? "[ ✦ 2027 ]" : "[ ❄ winter ]";
    btnSeasonToggle.setAttribute("aria-pressed", String(isNewYear));
  }

  if (getSeasonMode) {
    syncSeasonButton(getSeasonMode());
  }

  function clearTypeTimer() {
    if (typeTimerId !== null) {
      window.clearTimeout(typeTimerId);
      typeTimerId = null;
    }
  }

  function finishTypewriter() {
    clearTypeTimer();
    charIndex = GIFT_CONFIG.letterText.length;
    letterTextEl.textContent = GIFT_CONFIG.letterText;
    isTypingDone = true;

    if (letterCursorEl) {
      letterCursorEl.classList.add("is-done");
    }
    if (btnSkipLetter) {
      btnSkipLetter.hidden = true;
    }
    if (btnReplayLetter) {
      btnReplayLetter.hidden = false;
    }
  }

  function getCharDelay(char) {
    const base = SPEED_PRESETS[currentSpeed] || SPEED_PRESETS.normal;
    if (char === "\n") return base * 5.0;
    if (char === "." || char === "!" || char === "?") return base * 4.4;
    if (char === "," || char === "—") return base * 2.3;
    return base;
  }

  function stepTypewriter() {
    if (charIndex >= GIFT_CONFIG.letterText.length) {
      finishTypewriter();
      return;
    }

    charIndex += 1;
    const typedChar = GIFT_CONFIG.letterText[charIndex - 1];
    letterTextEl.textContent = GIFT_CONFIG.letterText.slice(0, charIndex);

    if (letterScrollEl) {
      letterScrollEl.scrollTop = letterScrollEl.scrollHeight;
    }

    typeTimerId = window.setTimeout(stepTypewriter, getCharDelay(typedChar));
  }

  function startTypewriter() {
    clearTypeTimer();
    charIndex = 0;
    isTypingDone = false;
    letterTextEl.textContent = "";

    if (letterScrollEl) {
      letterScrollEl.scrollTop = 0;
    }
    if (letterCursorEl) {
      letterCursorEl.classList.remove("is-done");
    }
    if (btnSkipLetter) {
      btnSkipLetter.hidden = false;
    }
    if (btnReplayLetter) {
      btnReplayLetter.hidden = true;
    }

    typeTimerId = window.setTimeout(stepTypewriter, 160);
  }

  function setSpeed(speedKey) {
    if (!SPEED_PRESETS[speedKey]) {
      return;
    }
    currentSpeed = speedKey;
    for (const btn of speedButtons) {
      btn.classList.toggle("is-active", btn.dataset.speed === speedKey);
    }
  }

  function renderFlipCards() {
    cardsGrid.replaceChildren();

    GIFT_CONFIG.cards.forEach((card) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "flip-card";
      button.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-label", `Card ${card.id}: ${card.frontTitle}`);

      const inner = document.createElement("div");
      inner.className = "flip-card-inner";

      // Front face
      const front = document.createElement("div");
      front.className = "flip-card-face flip-card-front";

      const frontTop = document.createElement("div");
      frontTop.className = "flip-card-top";

      const idEl = document.createElement("span");
      idEl.className = "flip-card-id";
      idEl.textContent = card.id;

      const tagEl = document.createElement("span");
      tagEl.className = "flip-card-tag";
      tagEl.textContent = card.tag;

      frontTop.append(idEl, tagEl);

      const title = document.createElement("div");
      title.className = "flip-card-title";
      title.textContent = card.frontTitle;

      const hint = document.createElement("div");
      hint.className = "flip-card-hint";
      hint.textContent = card.frontHint;

      front.append(frontTop, title, hint);

      // Back face
      const back = document.createElement("div");
      back.className = "flip-card-face flip-card-back";

      const backTop = document.createElement("div");
      backTop.className = "flip-card-top";

      const backId = document.createElement("span");
      backId.className = "flip-card-id";
      backId.textContent = card.id;

      const backTag = document.createElement("span");
      backTag.className = "flip-card-tag";
      backTag.textContent = card.frontTitle;

      backTop.append(backId, backTag);

      const message = document.createElement("p");
      message.className = "flip-card-message";
      message.textContent = card.backMessage;

      const backHint = document.createElement("span");
      backHint.className = "flip-card-hint";
      backHint.textContent = "tap to flip back";

      back.append(backTop, message, backHint);
      inner.append(front, back);
      button.append(inner);

      button.addEventListener("click", () => {
        const flipped = button.classList.toggle("is-flipped");
        button.setAttribute("aria-pressed", String(flipped));
      });

      cardsGrid.append(button);
    });
  }

  function closeModal(modal) {
    if (!modal) {
      return;
    }
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");

    if (modal === letterModal) {
      clearTypeTimer();
      btnOpenLetter?.classList.remove("is-active");
    }
    if (modal === cardsModal) {
      btnOpenCards?.classList.remove("is-active");
    }
    if (activeModal === modal) {
      activeModal = null;
    }
  }

  function openModal(modal) {
    if (!modal) {
      return;
    }

    if (activeModal && activeModal !== modal) {
      closeModal(activeModal);
    }

    activeModal = modal;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");

    if (modal === letterModal) {
      btnOpenLetter?.classList.add("is-active");
      if (!isTypingDone || charIndex === 0) {
        startTypewriter();
      }
    } else if (modal === cardsModal) {
      btnOpenCards?.classList.add("is-active");
    }
  }

  btnOpenLetter?.addEventListener("click", () => {
    if (activeModal === letterModal) {
      closeModal(letterModal);
    } else {
      openModal(letterModal);
    }
  });

  btnOpenCards?.addEventListener("click", () => {
    if (activeModal === cardsModal) {
      closeModal(cardsModal);
    } else {
      openModal(cardsModal);
    }
  });

  btnSeasonToggle?.addEventListener("click", () => {
    if (onToggleSeason) {
      const nextMode = onToggleSeason();
      syncSeasonButton(nextMode);
    }
  });

  btnSkipLetter?.addEventListener("click", finishTypewriter);
  btnReplayLetter?.addEventListener("click", startTypewriter);

  for (const btn of speedButtons) {
    btn.addEventListener("click", () => {
      setSpeed(btn.dataset.speed);
    });
  }

  for (const btn of closeButtons) {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.closeModal;
      const target = targetId ? document.getElementById(targetId) : activeModal;
      closeModal(target);
    });
  }

  for (const backdrop of [letterModal, cardsModal]) {
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) {
        closeModal(backdrop);
      }
    });
  }

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && activeModal) {
      closeModal(activeModal);
    }
  });

  renderFlipCards();

  return {
    isModalOpen: () => activeModal !== null,
  };
}
