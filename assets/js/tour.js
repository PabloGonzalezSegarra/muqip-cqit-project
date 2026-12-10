/**
 * Short guided tour of the viewer: it highlights one part of the page per
 * step with a card next to it. It can be skipped at any time (button or Esc)
 * and reopened with "How it works". It opens by itself only the first time;
 * that is remembered in localStorage when the browser allows it.
 */
(function (App) {
  "use strict";

  const { byId } = App.utils;

  const STORAGE_KEY = "errores-cuanticos.tour-seen";
  const HOLE_PADDING = 8;
  const CARD_GAP = 16;
  const VIEWPORT_MARGIN = 16;
  const SCROLL_SETTLE_MS = 350;

  /** target: element to highlight (null = card centred on screen). */
  const STEPS = [
    { target: "#tabs", title: "The videos, in order",
      text: "The videos follow this order. When one ends, the site takes you to the next; you can also jump to another one from here." },
    { target: "#controls", title: "Each mark is an error",
      text: "The marks above the bar show the clips with errors; their colour gives the type of error (T1 to T4). Click one to go to that moment." },
    { target: "#panel", title: "What is said and why it is wrong",
      text: "Here you see the type of error, the quote from the video and the explanation of why it is wrong, with formulas, figures and sources. The arrows move from one error to the next." },
    { target: "#guidedSwitch", title: "Guided route",
      text: "With this option on, the video stops at the end of each error so you can read the correction calmly. “Continue” resumes playback." },
    { target: null, title: "Keyboard shortcuts",
      html: `<ul class="keys">
          <li><kbd>Space</kbd> plays or pauses the video.</li>
          <li><kbd>N</kbd> goes to the next error and <kbd>P</kbd> to the previous one.</li>
          <li>The left and right arrows move the video five seconds.</li>
        </ul>
        <p style="margin-top:12px">You can see this tutorial again at any time from “How it works”.</p>` },
  ];

  let el = null;
  let step = 0;
  let returnFocus = null;
  let placeTimer = null;

  function storageGet() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  function storageSet() {
    try { localStorage.setItem(STORAGE_KEY, "1"); } catch (e) { /* private mode: not remembered */ }
  }

  function isOpen() {
    return !el.root.hidden;
  }

  function start() {
    App.viewer.pause();
    returnFocus = document.activeElement;
    document.body.dataset.overlay = "tour";
    el.root.hidden = false;
    show(0);
  }

  function close() {
    if (!isOpen()) return;
    clearTimeout(placeTimer);
    el.root.hidden = true;
    delete document.body.dataset.overlay;
    storageSet();
    if (returnFocus && document.contains(returnFocus)) returnFocus.focus();
  }

  /** Starts the tour the first time only. */
  function startIfFirstVisit() {
    if (!storageGet()) start();
  }

  function show(index) {
    step = Math.max(0, Math.min(STEPS.length - 1, index));
    const current = STEPS[step];
    const last = step === STEPS.length - 1;

    el.step.textContent = `Step ${step + 1} of ${STEPS.length}`;
    el.title.textContent = current.title;
    if (current.html) el.text.innerHTML = current.html; else el.text.textContent = current.text;
    el.prev.hidden = step === 0;
    el.next.textContent = last ? "Start" : "Next";
    el.skip.hidden = last;

    const target = current.target && document.querySelector(current.target);
    if (target) target.scrollIntoView({ block: "nearest", behavior: "smooth" });
    clearTimeout(placeTimer);
    placeTimer = setTimeout(place, target ? SCROLL_SETTLE_MS : 0);
    place();
    el.next.focus();
  }

  /** Positions the highlight around the target and the card beside it. */
  function place() {
    const current = STEPS[step];
    const target = current.target && document.querySelector(current.target);
    const { hole, card } = el;
    const cw = card.offsetWidth, ch = card.offsetHeight;

    if (!target) {
      hole.classList.add("none");
      card.style.left = `${(innerWidth - cw) / 2}px`;
      card.style.top = `${(innerHeight - ch) / 2}px`;
      return;
    }

    const r = target.getBoundingClientRect();
    hole.classList.remove("none");
    Object.assign(hole.style, {
      left: `${r.left - HOLE_PADDING}px`, top: `${r.top - HOLE_PADDING}px`,
      width: `${r.width + 2 * HOLE_PADDING}px`, height: `${r.height + 2 * HOLE_PADDING}px`,
    });

    // Prefer below the target, then left, then right, then above.
    const gap = CARD_GAP + HOLE_PADDING;
    let x, y;
    if (r.bottom + gap + ch < innerHeight) { x = r.left; y = r.bottom + gap; }
    else if (r.left - gap - cw > 0) { x = r.left - gap - cw; y = r.top; }
    else if (r.right + gap + cw < innerWidth) { x = r.right + gap; y = r.top; }
    else { x = r.left; y = r.top - gap - ch; }
    card.style.left = `${Math.max(VIEWPORT_MARGIN, Math.min(innerWidth - cw - VIEWPORT_MARGIN, x))}px`;
    card.style.top = `${Math.max(VIEWPORT_MARGIN, Math.min(innerHeight - ch - VIEWPORT_MARGIN, y))}px`;
  }

  function init() {
    el = {
      root: byId("tour"), hole: byId("tourHole"), card: byId("tourCard"), step: byId("tourStep"),
      title: byId("tourTitle"), text: byId("tourText"),
      prev: byId("tourPrev"), next: byId("tourNext"), skip: byId("tourSkip"),
    };
    el.next.addEventListener("click", () => (step === STEPS.length - 1 ? close() : show(step + 1)));
    el.prev.addEventListener("click", () => show(step - 1));
    el.skip.addEventListener("click", close);
    byId("helpBtn").addEventListener("click", start);
    addEventListener("resize", () => isOpen() && place());
    addEventListener("scroll", () => isOpen() && place(), { passive: true });
    document.addEventListener("keydown", (event) => {
      if (!isOpen()) return;
      if (event.key === "Escape") { event.preventDefault(); close(); }
      else if (event.key === "ArrowRight") { event.preventDefault(); el.next.click(); }
      else if (event.key === "ArrowLeft") { event.preventDefault(); if (step > 0) show(step - 1); }
      else if (event.key === "Tab") {
        // keep focus inside the card
        const focusable = [...el.card.querySelectorAll("button:not([hidden])")];
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });
  }

  App.tour = Object.freeze({ init, start, startIfFirstVisit });
})(window.App = window.App || {});
