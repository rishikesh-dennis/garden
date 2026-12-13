(function () {
  "use strict";

  const CURTAIN_ID = "garden-transition-curtain";
  const REVEAL_MS = 280;
  const EXIT_MS = 220;

  const reducedMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

  let curtain = document.getElementById(CURTAIN_ID);
  if (!curtain) {
    curtain = document.createElement("div");
    curtain.id = CURTAIN_ID;
    curtain.setAttribute("aria-hidden", "true");
    curtain.style.cssText = [
      "position:fixed",
      "inset:0",
      "z-index:2147483640",
      "background:#050507",
      "opacity:1",
      "pointer-events:auto",
      "transition:none",
    ].join(";");
    (document.body || document.documentElement).appendChild(curtain);
  }

  let activeAnim = null;
  let safetyTimer = 0;
  let navigating = false;
  let revealedInitial = false;

  function ensureInBody() {
    if (document.body && curtain.parentNode !== document.body) {
      document.body.appendChild(curtain);
    }
  }

  function clearTimersAndAnims() {
    if (safetyTimer) {
      window.clearTimeout(safetyTimer);
      safetyTimer = 0;
    }
    if (activeAnim) {
      activeAnim.onfinish = null;
      activeAnim.cancel();
      activeAnim = null;
    }
    if (typeof curtain.getAnimations === "function") {
      for (const a of curtain.getAnimations()) {
        a.onfinish = null;
        a.cancel();
      }
    }
    for (const dlg of document.querySelectorAll("dialog")) {
      if (typeof dlg.getAnimations === "function") {
        for (const a of dlg.getAnimations()) {
          a.onfinish = null;
          a.cancel();
        }
      }
      dlg.style.opacity = "";
    }
  }

  function finishReveal() {
    if (safetyTimer) {
      window.clearTimeout(safetyTimer);
      safetyTimer = 0;
    }
    const anim = activeAnim;
    activeAnim = null;
    curtain.style.opacity = "0";
    curtain.style.pointerEvents = "none";
    if (anim) {
      anim.onfinish = null;
      anim.cancel();
    }
  }

  function revealPage() {
    ensureInBody();
    navigating = false;
    clearTimersAndAnims();

    if (reducedMotion.matches) {
      finishReveal();
      return;
    }

    curtain.style.opacity = "1";
    curtain.style.pointerEvents = "auto";
    void curtain.offsetWidth;

    if (typeof curtain.animate === "function") {
      activeAnim = curtain.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: REVEAL_MS,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "forwards",
      });
      activeAnim.onfinish = finishReveal;
      safetyTimer = window.setTimeout(finishReveal, REVEAL_MS + 60);
    } else {
      curtain.style.transition = `opacity ${REVEAL_MS}ms ease-out`;
      requestAnimationFrame(() => {
        curtain.style.opacity = "0";
      });
      safetyTimer = window.setTimeout(finishReveal, REVEAL_MS + 40);
    }
  }

  function navigateWithFade(url) {
    if (!url || navigating) return;
    ensureInBody();
    const targetUrl = String(url);
    navigating = true;
    clearTimersAndAnims();

    if (reducedMotion.matches) {
      curtain.style.opacity = "1";
      curtain.style.pointerEvents = "auto";
      window.location.href = targetUrl;
      return;
    }

    curtain.style.opacity = "0";
    curtain.style.pointerEvents = "auto";

    // Also fade any top-layer open <dialog> elements so nothing sits above the curtain.
    const openDialogs = document.querySelectorAll("dialog[open]");
    for (const dlg of openDialogs) {
      if (typeof dlg.animate === "function") {
        dlg.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: Math.max(160, EXIT_MS - 20),
          easing: "ease-in-out",
          fill: "forwards",
        });
      }
    }

    const go = () => {
      if (safetyTimer) {
        window.clearTimeout(safetyTimer);
        safetyTimer = 0;
      }
      curtain.style.opacity = "1";
      window.location.href = targetUrl;
    };

    if (typeof curtain.animate === "function") {
      activeAnim = curtain.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: EXIT_MS,
        easing: "ease-in-out",
        fill: "forwards",
      });
      activeAnim.onfinish = go;
      safetyTimer = window.setTimeout(go, EXIT_MS + 50);
    } else {
      curtain.style.transition = `opacity ${EXIT_MS}ms ease-in-out`;
      requestAnimationFrame(() => {
        curtain.style.opacity = "1";
      });
      safetyTimer = window.setTimeout(go, EXIT_MS + 30);
    }
  }

  window.navigateWithFade = navigateWithFade;

  function onDomReady() {
    revealedInitial = true;
    revealPage();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onDomReady, { once: true });
  } else {
    onDomReady();
  }

  window.addEventListener("pageshow", (event) => {
    if (event.persisted || !revealedInitial) {
      revealedInitial = true;
      revealPage();
    }
  });

  document.addEventListener("click", (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    ) {
      return;
    }
    const anchor = event.target?.closest?.("a[href]");
    if (!anchor) return;
    if (
      (anchor.target && anchor.target !== "_self") ||
      anchor.hasAttribute("download")
    ) {
      return;
    }
    const rawHref = anchor.getAttribute("href");
    if (
      !rawHref ||
      rawHref.startsWith("#") ||
      rawHref.startsWith("mailto:") ||
      rawHref.startsWith("tel:") ||
      rawHref.startsWith("javascript:")
    ) {
      return;
    }

    let resolved;
    try {
      resolved = new URL(anchor.href, window.location.href);
    } catch {
      return;
    }
    if (resolved.origin !== window.location.origin) return;
    const isHtmlRoute =
      /\.html$/i.test(resolved.pathname) || resolved.pathname === "/";
    if (!isHtmlRoute) return;

    // Skip pure same-URL hash scrolling
    if (
      resolved.pathname === window.location.pathname &&
      resolved.search === window.location.search &&
      resolved.hash
    ) {
      return;
    }

    event.preventDefault();
    navigateWithFade(resolved.href);
  });
})();
