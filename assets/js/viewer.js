/**
 * Viewer: video tabs, player and controls, timeline marks, error index and
 * the side panel with the claim and its correction.
 *
 * Flow:
 *  - With no error selected, the panel introduces the video.
 *  - Selecting an error (index, timeline mark, arrows, N/P keys) shows its
 *    claim and correction in the panel and moves the video to just before it.
 *  - While the video plays, entering an error interval selects it.
 *  - Guided mode ("Pausar en cada error"): when playback reaches the end of an
 *    error, the video pauses so the correction can be read; "Continuar"
 *    resumes and "Siguiente error" plays the next fragment.
 *  - If YouTube cannot play inside the page, every play action opens the
 *    video on YouTube at the right second instead.
 */
(function (App) {
  "use strict";

  const { byId, formatTime, escapeHtml, SEVERITY_LABELS, SEVERITY_SHORT, LANGUAGE_NAMES, countBySeverity, sourcesListHtml, renderMath, youtubeUrl, icon, ICON_PATHS } = App.utils;

  const PREROLL_SECONDS = 2;        // fragments start a little before the claim
  const KEY_SEEK_SECONDS = 5;
  const SEEK_AWAY_MARGIN = 2;
  const LOADING_NOTICE_MS = 1500;   // how long YouTube may load silently before we say so       // leaving an interval by this much cancels its guided pause
  const LANE = { height: 10, stackedHeight: 7, gap: 2, top: 6 };

  const state = {
    videos: [],
    index: -1,           // index of the current video
    video: null,
    current: null,       // selected error
    lastActive: null,    // number of the error under the playhead in the last update
    guided: true,
    pauseTarget: null,   // error whose end will pause playback (guided mode)
    lastPaused: null,    // number of the error that already paused, so it doesn't pause twice
    readingPause: null,  // number of the error the video is paused for
    marksPending: false, // timeline waits for the video length
  };

  let player = null;
  let el = null;
  let onHome = () => {};

  // ---------- setup ----------

  function init(videos, options) {
    state.videos = videos;
    if (options && options.onHome) onHome = options.onHome;
    el = {
      tabs: byId("tabs"), title: byId("videoTitle"), meta: byId("videoMeta"),
      player: byId("player"), shield: byId("shield"), chip: byId("readingChip"), loadingChip: byId("loadingChip"), poster: byId("posterCover"),
      fallback: byId("fallback"), fallbackText: byId("fallbackText"),
      onlineLink: byId("onlineLink"), youtubeLink: byId("youtubeLink"),
      timeline: byId("timeline"), rail: byId("rail"), loaded: byId("loaded"), progress: byId("progress"),
      marks: byId("marks"), tip: byId("tip"), clock: byId("clock"),
      playIcon: byId("playIcon"), muteIcon: byId("muteIcon"),
      index: byId("errorIndex"), panel: byId("panel"), guided: byId("guided"),
    };

    player = new App.YouTubePlayer("ytPlayer", {
      onTimeUpdate: update,
      onPlayingChange: handlePlayingChange,
      onModeChange: handleModeChange,
      onUnavailable: showFallback,
    });

    buildTabs();
    bindControls();
    bindTimeline();
    bindKeyboard();
  }

  function buildTabs() {
    state.videos.forEach((video, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = `${i + 1}. ${video.shortTitle}`;   // numbered: it is the route order
      button.addEventListener("click", () => openVideo(i));
      el.tabs.appendChild(button);
    });
  }

  // ---------- opening a video ----------

  /**
   * Shows the video at `index`. If `errorNumber` matches one of its errors,
   * that error is selected.
   */
  function openVideo(index, errorNumber) {
    const video = state.videos[index];
    if (!video) return;
    const sameVideo = index === state.index;
    state.index = index;
    state.video = video;

    if (!sameVideo) {
      Object.assign(state, { current: null, lastActive: null, pauseTarget: null, lastPaused: null, readingPause: null });
      [...el.tabs.children].forEach((button, i) => button.setAttribute("aria-current", String(i === index)));
      el.title.textContent = video.title;
      const counts = countBySeverity(video.errors);
      el.meta.innerHTML =
        `<span class="label">Vídeo ${index + 1} de ${state.videos.length}</span>` +
        (video.language ? `<span class="label">${LANGUAGE_NAMES[video.language] || escapeHtml(video.language)}</span>` : "") +
        (video.duration ? `<span class="label">${formatTime(video.duration)}</span>` : "") +
        `<span class="sev core">${counts.core} graves</span><span class="sev inac">${counts.inac} inexactos</span><span class="sev minor">${counts.minor} menores</span>`;
      player.load(video.youtubeId, video.duration);
      el.player.classList.remove("started");
      el.poster.style.backgroundImage = `url("${video.poster}")`;
      buildMarks();
      buildIndex();
    }

    const error = video.errors.find((e) => e.number === errorNumber);
    if (error) select(error, { seek: true });
    else if (!sameVideo) { renderPanel(); syncHash(); }
    update();
  }

  // ---------- selection and navigation ----------

  /**
   * Selects an error.
   * @param {object} error
   * @param {{seek?: boolean, play?: boolean}} [options]
   *   seek: move the video to just before the error; play: and play it.
   */
  function select(error, options) {
    const opts = options || {};
    const changed = state.current !== error;
    state.current = error;
    if (state.readingPause !== error.number) state.readingPause = null;
    if (opts.play) playFragment(error);
    else if (opts.seek) player.seek(error.start - PREROLL_SECONDS);
    if (changed) renderPanel(); else renderReadingNote();
    markCurrent();
    syncHash();
  }

  /** Plays an error's fragment from a little before it starts. */
  function playFragment(error) {
    if (!player.available) { openOnYouTube(error.start - PREROLL_SECONDS); return; }
    state.lastPaused = null;
    state.pauseTarget = null;
    player.seek(error.start - PREROLL_SECONDS);
    player.play();
  }

  /** The error after (direction 1) or before (-1) the current one, or the playhead. */
  function neighbour(direction) {
    const errors = state.video.errors;
    if (state.current) return errors[errors.indexOf(state.current) + direction] || null;
    const time = player.currentTime;
    return direction > 0
      ? errors.find((e) => e.start > time + 0.5) || null
      : [...errors].reverse().find((e) => e.start < time - 0.5) || null;
  }

  /** Goes to the next / previous error, keeping the video playing if it was. */
  function step(direction) {
    const target = neighbour(direction);
    if (!target) return;
    const keepPlaying = player.playing || state.readingPause !== null;
    select(target, { seek: true, play: keepPlaying });
  }

  // ---------- playback ----------

  function togglePlayback() {
    if (!player.available) { openOnYouTube(player.currentTime); return; }
    player.toggle();
  }

  function pause() {
    player.pause();
  }

  function openOnYouTube(seconds) {
    window.open(youtubeUrl(state.video.youtubeId, seconds), "_blank", "noopener");
  }

  /**
   * YouTube is showing its own content (loading, or an ad before the video):
   * let clicks reach its player and, if it lasts, say what is going on.
   */
  let loadingTimer = null;
  function handleModeChange(passthrough) {
    el.player.classList.toggle("passthrough", passthrough);
    clearTimeout(loadingTimer);
    el.loadingChip.hidden = true;
    if (passthrough) loadingTimer = setTimeout(() => { el.loadingChip.hidden = !player.passthrough; }, LOADING_NOTICE_MS);
  }

  function handlePlayingChange(playing) {
    el.player.classList.toggle("playing", playing);
    if (playing) el.player.classList.add("started");
    el.playIcon.innerHTML = `<path d="${playing ? ICON_PATHS.pause : ICON_PATHS.play}"/>`;
    el.playIcon.parentElement.setAttribute("aria-label", playing ? "Pausar" : "Reproducir");
    if (playing && state.readingPause !== null) {
      state.readingPause = null;
      renderReadingNote();
    }
  }

  /** Syncs everything that depends on the playback position. */
  function update() {
    if (!state.video) return;
    const time = player.currentTime;
    const duration = player.duration;
    el.progress.style.width = duration ? `${Math.min(100, (time / duration) * 100)}%` : "0";
    el.loaded.style.width = `${player.loadedFraction * 100}%`;
    el.clock.textContent = `${formatTime(time)} / ${formatTime(duration)}`;
    if (!player.available) updateExternalLinks();
    if (state.marksPending && duration) { buildMarks(); markCurrent(); }

    // The error under the playhead (the latest-starting one if they overlap).
    const active = state.video.errors.filter((e) => time >= e.start && time <= e.end).pop() || null;
    if (active && player.playing && active.number !== state.lastActive && active !== state.current) select(active);
    state.lastActive = active ? active.number : null;
    markPlaying(active);

    if (player.playing) guidedPause(time, active);
  }

  /** Guided mode: pauses at the end of the error being played. */
  function guidedPause(time, active) {
    if (!state.guided) { state.pauseTarget = null; return; }
    if (active && active !== state.pauseTarget && active.number !== state.lastPaused) state.pauseTarget = active;
    const target = state.pauseTarget;
    if (!target) return;
    if (time < target.start - PREROLL_SECONDS - SEEK_AWAY_MARGIN || time > target.end + SEEK_AWAY_MARGIN) {
      state.pauseTarget = null;   // the user jumped elsewhere
      return;
    }
    if (time < target.end) return;

    player.pause();
    state.pauseTarget = null;
    if (state.current !== target) select(target);
    state.lastPaused = target.number;
    state.readingPause = target.number;
    renderReadingNote();
    const correction = el.panel.querySelector(".fixed");
    if (correction) {
      correction.classList.remove("emphasis");
      void correction.offsetWidth;   // restart the animation
      correction.classList.add("emphasis");
    }
  }

  // ---------- timeline ----------

  /**
   * Draws the error marks. Needs the video length: from the data file, or
   * from YouTube once it reports it (update() calls this again then).
   */
  function buildMarks() {
    const { errors } = state.video;
    const duration = state.video.duration || player.duration;
    el.marks.innerHTML = "";
    state.marksPending = !duration;
    if (!duration) return;
    // Greedy lanes so overlapping intervals don't hide each other (errors are sorted by start).
    const laneEnds = [];
    const lanes = errors.map((error) => {
      let lane = laneEnds.findIndex((end) => error.start >= end);
      if (lane < 0) { lane = laneEnds.length; laneEnds.push(0); }
      laneEnds[lane] = error.end;
      return lane;
    });
    const height = laneEnds.length > 1 ? LANE.stackedHeight : LANE.height;
    el.timeline.style.height = `${LANE.top + laneEnds.length * (height + LANE.gap) + 18}px`;

    errors.forEach((error, i) => {
      const mark = document.createElement("button");
      mark.type = "button";
      mark.className = `mark ${error.severity}`;
      mark.dataset.number = error.number;
      mark.setAttribute("aria-label", `Error ${i + 1}: ${SEVERITY_LABELS[error.severity]}, ${formatTime(error.start)}`);
      Object.assign(mark.style, {
        top: `${LANE.top + lanes[i] * (height + LANE.gap)}px`,
        height: `${height}px`,
        left: `${(error.start / duration) * 100}%`,
        width: `${((error.end - error.start) / duration) * 100}%`,
      });
      mark.addEventListener("click", (event) => { event.stopPropagation(); select(error, { seek: true }); });
      mark.addEventListener("mouseenter", () => showTip(error.start / duration, `Error ${i + 1}, en ${formatTime(error.start)}: ${error.claim}`));
      mark.addEventListener("mouseleave", hideTip);
      el.marks.appendChild(mark);
    });
  }

  function railFraction(event) {
    const rect = el.rail.getBoundingClientRect();
    return Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
  }

  function bindTimeline() {
    el.timeline.addEventListener("click", (event) => player.seek(railFraction(event) * player.duration));
    el.timeline.addEventListener("mousemove", (event) => {
      if (event.target.classList.contains("mark")) return;
      const fraction = railFraction(event);
      showTip(fraction, formatTime(fraction * player.duration));
    });
    el.timeline.addEventListener("mouseleave", hideTip);
  }

  function showTip(fraction, text) {
    el.tip.textContent = text;
    el.tip.hidden = false;
    // keep the tooltip inside the timeline
    const half = el.tip.offsetWidth / 2, width = el.timeline.offsetWidth;
    el.tip.style.left = `${Math.min(width - half, Math.max(half, fraction * width))}px`;
  }

  function hideTip() {
    el.tip.hidden = true;
  }

  // ---------- error index ----------

  function buildIndex() {
    el.index.innerHTML = "";
    state.video.errors.forEach((error, i) => {
      const item = document.createElement("li");
      item.innerHTML = `<button class="index-item" type="button" data-number="${error.number}">
          <span class="n">${i + 1}</span>
          <span class="time-code">${formatTime(error.start)}</span>
          <span class="sev ${error.severity}">${SEVERITY_SHORT[error.severity]}</span>
          <span class="claim-line"></span>
        </button>`;
      item.querySelector(".claim-line").textContent = error.claim;
      renderMath(item.querySelector(".claim-line"));
      item.firstElementChild.addEventListener("click", () => select(error, { seek: true }));
      el.index.appendChild(item);
    });
  }

  function markCurrent() {
    const number = state.current ? state.current.number : null;
    el.index.querySelectorAll(".index-item").forEach((item) => item.setAttribute("aria-current", String(Number(item.dataset.number) === number)));
    el.marks.querySelectorAll(".mark").forEach((mark) => mark.classList.toggle("current", Number(mark.dataset.number) === number));
  }

  function markPlaying(active) {
    const number = active && player.playing ? active.number : null;
    el.index.querySelectorAll(".index-item").forEach((item) => item.classList.toggle("playing-now", Number(item.dataset.number) === number));
  }

  // ---------- panel ----------

  function renderPanel() {
    el.panel.innerHTML = "";
    el.panel.appendChild(state.current ? errorView(state.current) : introView());
    el.panel.scrollTop = 0;
    renderReadingNote();
  }

  function introView() {
    const { errors } = state.video;
    const counts = countBySeverity(errors);
    const body = document.createElement("div");
    body.className = "panel-body panel-intro";
    body.innerHTML = `
      <h2>${errors.length} errores en este vídeo</h2>
      <table class="sev-table">
        <tr><td><span class="sev core">Graves</span></td><td>${counts.core}</td><td>La física está mal en un concepto central.</td></tr>
        <tr><td><span class="sev inac">Inexactos</span></td><td>${counts.inac}</td><td>Errores de hecho, históricos o verdades a medias.</td></tr>
        <tr><td><span class="sev minor">Menores</span></td><td>${counts.minor}</td><td>Expresiones imprecisas o simplificaciones.</td></tr>
      </table>
      <p>Reproduce el vídeo: cuando llegue a una afirmación incorrecta, aquí aparecerá lo que se dice y la corrección.</p>
      <p>Con «Pausar en cada error» activado, el vídeo se detiene al final de cada fragmento para leer la corrección con calma.</p>
      ${errors.length ? `<div class="panel-actions"><button class="btn primary advance" type="button" data-action="first">${icon("play")} Empezar por el primer error</button></div>` : ""}`;
    const first = body.querySelector('[data-action="first"]');
    if (first) first.addEventListener("click", () => select(errors[0], { play: true }));
    return body;
  }

  function errorView(error) {
    const errors = state.video.errors;
    const position = errors.indexOf(error);
    const next = errors[position + 1] || null;
    const nextVideo = state.videos[state.index + 1] || null;

    const body = document.createElement("article");
    body.className = "panel-body";
    body.innerHTML = `
      <header class="sheet-head">
        <div>
          <div class="sheet-meta">
            <span class="sev-tag ${error.severity}">${SEVERITY_SHORT[error.severity]}</span>
            <span class="label">de <span class="time-code">${formatTime(error.start)}</span> a <span class="time-code">${formatTime(error.end)}</span></span>
          </div>
          <h2 class="count">Error ${position + 1} <small>de ${errors.length}</small></h2>
        </div>
        <div class="nav">
          <button class="icon-btn" type="button" data-action="prev" aria-label="Error anterior" ${position === 0 ? "disabled" : ""}>${icon("prev")}</button>
          <button class="icon-btn" type="button" data-action="next" aria-label="Error siguiente" ${next ? "" : "disabled"}>${icon("next")}</button>
        </div>
      </header>
      <div class="reading-slot"></div>
      <section class="said">
        <h3 class="section-label">Lo que dice el vídeo</h3>
        <blockquote class="claim"></blockquote>
      </section>
      <section class="fixed">
        <h3 class="section-label">Corrección</h3>
        <p class="correction-text"></p>
      </section>
      ${error.sources.length ? `<details class="sources"><summary>Referencias (${error.sources.length})</summary>${sourcesListHtml(error.sources)}</details>` : ""}
      <div class="panel-actions">
        <button class="btn" type="button" data-action="fragment">${icon("play")} Ver el fragmento</button>
        ${next ? `<button class="btn primary" type="button" data-action="next">Siguiente error</button>`
          : nextVideo ? `<button class="btn primary advance" type="button" data-action="next-video">Siguiente vídeo</button>` : ""}
      </div>`;
    body.querySelector(".claim").textContent = error.claim;
    body.querySelector(".correction-text").textContent = error.correction;
    renderMath(body.querySelector(".claim"));
    renderMath(body.querySelector(".correction-text"));

    body.querySelectorAll('[data-action="prev"]').forEach((b) => b.addEventListener("click", () => step(-1)));
    body.querySelectorAll('[data-action="next"]').forEach((b) => b.addEventListener("click", () => step(1)));
    body.querySelector('[data-action="fragment"]').addEventListener("click", () => playFragment(error));
    const nextVideoButton = body.querySelector('[data-action="next-video"]');
    if (nextVideoButton) nextVideoButton.addEventListener("click", () => openVideo(state.index + 1));
    return body;
  }

  /** Shows or hides the "paused to read" note in the panel and the chip on the player. */
  function renderReadingNote() {
    const paused = state.readingPause !== null && !!state.current && state.current.number === state.readingPause;
    el.chip.hidden = !paused;
    const slot = el.panel.querySelector(".reading-slot");
    if (!slot) return;
    slot.innerHTML = "";
    if (!paused) return;
    const note = document.createElement("div");
    note.className = "reading-note";
    note.innerHTML = `<span>Vídeo en pausa al final del fragmento.</span>
      <button class="btn primary" type="button">${icon("play")} Continuar</button>`;
    note.querySelector("button").addEventListener("click", () => player.play());
    slot.appendChild(note);
  }

  // ---------- links and fallback ----------

  function syncHash() {
    const hash = `#${state.video.youtubeId}` + (state.current ? `/${state.current.number}` : "");
    if (location.hash !== hash) history.replaceState(null, "", hash);
    updateExternalLinks();
  }

  function updateExternalLinks() {
    if (!state.video) return;
    el.youtubeLink.href = youtubeUrl(state.video.youtubeId, player.currentTime);
    if (App.CONFIG.SITE_URL) el.onlineLink.href = App.CONFIG.SITE_URL + location.hash;
  }

  function showFallback(reason) {
    const fromDisk = location.protocol === "file:";
    el.player.classList.add("unavailable");
    el.shield.hidden = true;
    el.fallbackText.textContent = fromDisk
      ? "YouTube no permite reproducir vídeos dentro de una página abierta como archivo local."
      : "No se ha podido cargar el reproductor de YouTube. Comprueba la conexión a internet.";
    el.onlineLink.hidden = !(fromDisk && App.CONFIG.SITE_URL);
    el.fallback.hidden = false;
    updateExternalLinks();
    console.warn(`YouTube player unavailable (${reason})`);
  }

  // ---------- controls and keyboard ----------

  function bindControls() {
    byId("playBtn").addEventListener("click", togglePlayback);
    el.shield.addEventListener("click", togglePlayback);
    byId("prevBtn").addEventListener("click", () => step(-1));
    byId("nextBtn").addEventListener("click", () => step(1));
    byId("home").addEventListener("click", () => { pause(); onHome(); });
    byId("muteBtn").addEventListener("click", () => {
      const muted = player.toggleMute();
      el.muteIcon.innerHTML = `<path d="${muted ? ICON_PATHS.muted : ICON_PATHS.volume}"/>`;
      el.muteIcon.parentElement.setAttribute("aria-label", muted ? "Activar sonido" : "Silenciar");
    });
    byId("fsBtn").addEventListener("click", () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (el.player.requestFullscreen) el.player.requestFullscreen();
    });
    el.guided.addEventListener("change", () => {
      state.guided = el.guided.checked;
      if (!state.guided) state.pauseTarget = null;
    });
  }

  function bindKeyboard() {
    document.addEventListener("keydown", (event) => {
      // Landing and tutorial handle their own keys; modified keys are left to the browser.
      if (document.body.dataset.overlay || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target.closest("input, textarea, select, summary, a")) return;
      switch (event.key) {
        case " ":
          event.preventDefault();
          togglePlayback();
          break;
        case "ArrowLeft":
          event.preventDefault();
          player.seek(player.currentTime - KEY_SEEK_SECONDS);
          break;
        case "ArrowRight":
          event.preventDefault();
          player.seek(player.currentTime + KEY_SEEK_SECONDS);
          break;
        case "n": case "N":
          step(1);
          break;
        case "p": case "P":
          step(-1);
          break;
        default:
      }
    });
  }

  App.viewer = Object.freeze({ init, openVideo, pause });
})(window.App = window.App || {});
