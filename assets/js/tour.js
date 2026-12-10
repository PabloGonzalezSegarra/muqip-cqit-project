/**
 * Short guided tour of the viewer: it highlights one part of the page per
 * step with a card next to it. It can be skipped at any time (button or Esc)
 * and reopened with "Cómo funciona". It opens by itself only the first time;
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
    { target: "#tabs", title: "Los vídeos, en orden",
      text: "Los vídeos van en este orden. Al terminar uno, la web te lleva al siguiente; si quieres, también puedes saltar a otro desde aquí." },
    { target: "#controls", title: "Cada marca es un error",
      text: "Las marcas sobre la barra señalan los fragmentos con errores; su color indica el tipo de error (T1 a T4). Haz clic en una para ir a ese momento." },
    { target: "#panel", title: "Lo que se dice y lo que pasa en realidad",
      text: "Aquí aparecen el tipo de error, la cita del vídeo y nuestra explicación de por qué es incorrecta, con fórmulas, figuras y fuentes. Las flechas pasan de un error al siguiente." },
    { target: "#guidedSwitch", title: "Recorrido guiado",
      text: "Con esta opción activada, el vídeo se detiene al final de cada error para que leas la corrección con calma. «Continuar» sigue reproduciendo." },
    { target: null, title: "Atajos de teclado",
      html: `<ul class="keys">
          <li><kbd>Espacio</kbd> reproduce o pausa el vídeo.</li>
          <li><kbd>N</kbd> va al error siguiente y <kbd>P</kbd> al anterior.</li>
          <li>Las flechas izquierda y derecha mueven el vídeo cinco segundos.</li>
        </ul>
        <p style="margin-top:12px">Puedes volver a ver este tutorial cuando quieras desde «Cómo funciona».</p>` },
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

    el.step.textContent = `Paso ${step + 1} de ${STEPS.length}`;
    el.title.textContent = current.title;
    if (current.html) el.text.innerHTML = current.html; else el.text.textContent = current.text;
    el.prev.hidden = step === 0;
    el.next.textContent = last ? "Empezar" : "Siguiente";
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
