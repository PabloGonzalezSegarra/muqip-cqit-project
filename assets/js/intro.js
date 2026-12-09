/**
 * Cover page (choose a video) and the guided tutorial shown the first time
 * the viewer is entered in each visit. The tutorial can be reopened with "?".
 *
 * While an overlay is open, `document.body.dataset.overlay` is set so the
 * viewer ignores its keyboard shortcuts.
 */
(function (App) {
  "use strict";

  const { byId, countBySeverity, icon } = App.utils;
  const viewer = App.viewer;

  const COVER_FADE_MS = 450;      // matches the #cover transition in main.css
  const SCROLL_SETTLE_MS = 450;   // time for scrollIntoView before measuring
  const HOLE_PADDING = 8;
  const CARD_GAP = 18;
  const VIEWPORT_MARGIN = 12;

  const cursor = icon("cursor", "cursor");

  /**
   * Tutorial steps. `target` is the element highlighted (null = centred card);
   * `demoAlert` / `demoSelect` put the viewer in the state the step describes.
   */
  const STEPS = [
    { target: "#selector", icon: "film", title: "Elige el vídeo",
      visual: () => `<span class="pill">Kaku</span><span class="pill on">Entrelazamiento</span><span class="pill">25 min</span>${cursor}` },
    { target: "#player", icon: "play", title: "Reproduce",
      visual: () => `<span class="k">${icon("play").replace("<svg", '<svg width="14" fill="#fff"')}</span><span class="arrow">=</span><span class="k wide">Espacio</span>` },
    { target: ".controls", icon: "bar", title: "Intervalos de error",
      visual: () => `<div class="mini-bar"><b style="left:8%;width:12%;background:var(--core)"></b><b style="left:34%;width:16%;background:var(--inac)"></b><b style="left:66%;width:9%;background:var(--minor)"></b><div class="base"></div></div>
        <span class="chip core">Grave</span><span class="chip inac">Inexacto</span><span class="chip minor">Menor</span>
        <span style="margin-left:auto;display:flex;align-items:center;gap:6px">${cursor}<span class="arrow">→</span><b style="color:#fff">salta</b></span>` },
    { target: "#player", icon: "bell", title: "Aviso en directo", demoAlert: true,
      visual: () => `<span class="chip core">⚠ Error grave</span><span class="arrow">←</span><span>clic</span>${cursor}` },
    { target: "#mode", icon: "list", title: "Todos o uno",
      visual: () => `<span class="pill swap">Todos</span><span class="arrow">⇄</span><span class="pill swap2">Seleccionado</span>` },
    { target: ".card.sel", icon: "check", title: "La corrección", demoSelect: true,
      visual: () => `<span class="chip core">Afirmación</span><span class="arrow">→</span><span class="chip fix">✓ Corrección</span>` },
    { target: null, icon: "key", title: "Atajos",
      visual: () => `<div class="keys">
          <span class="k wide">Espacio</span><span class="arrow">→</span><span class="res">${icon("play")}${icon("pause")}</span>
          <span style="display:flex;gap:6px"><span class="k">←</span><span class="k">→</span></span><span class="arrow">→</span><span class="res">−5 s · +5 s</span>
          <span class="k">N</span><span class="arrow">→</span><span class="res">siguiente error</span>
          <span style="display:flex;gap:6px">${cursor}</span><span class="arrow">→</span><span class="res"><span class="chip core">&nbsp;</span><span class="chip inac">&nbsp;</span> ir al error</span>
        </div>` },
  ];

  let step = 0;
  let tourDone = false;   // the tutorial is shown automatically once per visit
  let el = null;

  // ---------- cover ----------

  function buildCover(videos) {
    videos.forEach((video, index) => {
      const counts = countBySeverity(video.errors);
      const poster = document.createElement("button");
      poster.type = "button";
      poster.className = "poster";
      poster.innerHTML = `
        <div class="img" style="background-image:url('assets/img/${video.youtubeId}.jpg')">
          <span class="lang"></span><span class="play">${icon("play")}</span></div>
        <div class="info"><div class="t"></div>
          <div class="dots"><span style="color:var(--core)">${counts.core}</span><span style="color:var(--inac)">${counts.inac}</span><span style="color:var(--minor)">${counts.minor}</span></div></div>`;
      poster.querySelector(".lang").textContent = video.language;
      poster.querySelector(".t").textContent = video.title;
      poster.addEventListener("click", () => { viewer.loadVideo(index); enterViewer(); });
      el.posters.appendChild(poster);
    });
  }

  function enterViewer() {
    el.cover.classList.add("hide");
    delete document.body.dataset.overlay;
    if (!tourDone) {
      document.body.dataset.overlay = "tour";
      setTimeout(startTour, COVER_FADE_MS);
    }
  }

  function showCover() {
    viewer.pause();
    el.cover.classList.remove("hide");
    document.body.dataset.overlay = "cover";
  }

  // ---------- tutorial ----------

  function startTour() {
    viewer.pause();
    document.body.dataset.overlay = "tour";
    el.tour.classList.add("on");
    el.dots.innerHTML = STEPS.map(() => "<i></i>").join("");
    showStep(0);
  }

  function endTour() {
    el.tour.classList.remove("on");
    delete document.body.dataset.overlay;
    tourDone = true;
    viewer.update();   // restores the real alert / selection state
  }

  function isTourOpen() {
    return el.tour.classList.contains("on");
  }

  function showStep(index) {
    step = Math.max(0, Math.min(STEPS.length - 1, index));
    const current = STEPS[step];
    const video = viewer.currentVideo;

    if (current.demoSelect && video && video.errors.length) viewer.selectError(video.errors[0], { seek: false });
    viewer.showAlert(current.demoAlert ? { severity: "core" } : null);

    el.step.textContent = `${step + 1} / ${STEPS.length}`;
    el.title.innerHTML = icon(current.icon) + current.title;
    el.visual.innerHTML = current.visual();
    [...el.dots.children].forEach((dot, i) => dot.classList.toggle("on", i === step));
    el.prev.style.visibility = step ? "visible" : "hidden";
    el.next.textContent = step === STEPS.length - 1 ? "¡Listo!" : "→";

    const target = current.target && document.querySelector(current.target);
    if (target) target.scrollIntoView({ block: "center", behavior: "smooth" });
    setTimeout(placeCard, target ? SCROLL_SETTLE_MS : 0);
  }

  /** Positions the highlight around the target and the card next to it. */
  function placeCard() {
    const current = STEPS[step];
    const target = current.target && document.querySelector(current.target);
    const { hole, card } = el;
    card.classList.toggle("center", !target);

    if (!target) {
      hole.classList.add("none");
      card.style.left = `${(innerWidth - card.offsetWidth) / 2}px`;
      card.style.top = `${(innerHeight - card.offsetHeight) / 2}px`;
      return;
    }

    hole.classList.remove("none");
    const r = target.getBoundingClientRect();
    Object.assign(hole.style, {
      left: `${r.left - HOLE_PADDING}px`, top: `${r.top - HOLE_PADDING}px`,
      width: `${r.width + 2 * HOLE_PADDING}px`, height: `${r.height + 2 * HOLE_PADDING}px`,
    });

    // Prefer below the target, then right, then left, then above.
    const cw = card.offsetWidth, ch = card.offsetHeight;
    let x, y;
    if (r.bottom + CARD_GAP + ch < innerHeight) { x = r.left; y = r.bottom + CARD_GAP + HOLE_PADDING; }
    else if (r.right + CARD_GAP + cw < innerWidth) { x = r.right + CARD_GAP + HOLE_PADDING; y = r.top; }
    else if (r.left - CARD_GAP - cw > 0) { x = r.left - CARD_GAP - HOLE_PADDING - cw; y = r.top; }
    else { x = r.left; y = r.top - CARD_GAP - HOLE_PADDING - ch; }
    card.style.left = `${Math.max(VIEWPORT_MARGIN, Math.min(innerWidth - cw - VIEWPORT_MARGIN, x))}px`;
    card.style.top = `${Math.max(VIEWPORT_MARGIN, Math.min(innerHeight - ch - VIEWPORT_MARGIN, y))}px`;
  }

  // ---------- setup ----------

  function init(videos) {
    el = {
      cover: byId("cover"), posters: byId("posters"), tour: byId("tour"),
      hole: byId("tHole"), card: byId("tCard"), step: byId("tStep"), title: byId("tTitle"),
      visual: byId("tVisual"), dots: byId("tDots"), prev: byId("tPrev"), next: byId("tNext"),
    };
    buildCover(videos);

    byId("brand").addEventListener("click", showCover);
    byId("helpBtn").addEventListener("click", startTour);
    el.next.addEventListener("click", () => (step === STEPS.length - 1 ? endTour() : showStep(step + 1)));
    el.prev.addEventListener("click", () => showStep(step - 1));
    addEventListener("resize", () => isTourOpen() && placeCard());
    addEventListener("scroll", () => isTourOpen() && placeCard(), { passive: true });
    document.addEventListener("keydown", (event) => {
      if (!isTourOpen()) return;
      if (event.key === "ArrowRight" || event.key === "Enter") { event.preventDefault(); el.next.click(); }
      else if (event.key === "ArrowLeft") { event.preventDefault(); el.prev.click(); }
    });

    document.body.dataset.overlay = "cover";
  }

  App.intro = Object.freeze({ init });
})(window.App = window.App || {});
