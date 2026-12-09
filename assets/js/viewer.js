/**
 * Main view: video selector, player, timeline with the error intervals and
 * the list of errors with their corrections.
 *
 * Behaviour:
 *  - Each error is an interval on the timeline, coloured by severity.
 *    Overlapping intervals are stacked in separate lanes.
 *  - While the video plays, entering an interval selects that error, shows
 *    a live alert on the player and opens its card.
 *  - The list shows every error ("Todos") or only the selected one
 *    ("Seleccionado").
 *  - If YouTube cannot play the video inside the page, everything else keeps
 *    working and "play" opens the video on YouTube at the right second.
 */
(function (App) {
  "use strict";

  const { byId, formatTime, SEVERITY_LABELS, countBySeverity, sourcesListHtml, youtubeUrl, ICON_PATHS } = App.utils;

  const KEY_SEEK_SECONDS = 5;       // arrow keys
  const BUTTON_SEEK_SECONDS = 10;   // back / forward buttons
  const NEXT_ERROR_MARGIN = 0.5;    // "N" skips errors starting this close to the current time
  const LANE_HEIGHT = { single: 12, stacked: 8 };
  const LANE_GAP = 2;

  const state = {
    videos: [],
    video: null,      // current video
    selected: null,   // selected error
    lastAuto: null,   // number of the error last selected by playback
    mode: "all",      // "all" | "sel"
  };

  let player = null;
  let el = null;      // cached DOM elements

  // ---------- setup ----------

  function init(videos) {
    state.videos = videos;
    el = {
      selector: byId("selector"), title: byId("title"), sub: byId("sub"),
      player: byId("player"), shield: byId("shield"), alert: byId("alert"),
      fallback: byId("fallback"), fallbackText: byId("fallbackText"), fallbackLink: byId("fallbackLink"),
      onlineLink: byId("onlineLink"),
      trackWrap: byId("trackWrap"), track: byId("track"), played: byId("played"), buffered: byId("buffered"),
      segments: byId("segs"), tip: byId("tip"), time: byId("time"),
      playButton: byId("playBtn"), playIcon: byId("playIcon"),
      mode: byId("mode"), list: byId("list"),
    };

    player = new App.YouTubePlayer("ytPlayer", {
      onTimeUpdate: update,
      onPlayingChange: (playing) => {
        el.player.classList.toggle("playing", playing);
        el.playIcon.innerHTML = `<path d="${playing ? ICON_PATHS.pause : ICON_PATHS.play}"/>`;
      },
      onUnavailable: showFallback,
    });

    buildSelector();
    bindTimeline();
    bindControls();
    bindKeyboard();
    el.mode.addEventListener("click", (event) => {
      const mode = event.target.dataset.mode;
      if (mode) { state.mode = mode; renderList(); }
    });
  }

  function buildSelector() {
    state.videos.forEach((video, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = video.shortTitle;
      const lang = document.createElement("span");
      lang.className = "lang";
      lang.textContent = video.language;
      button.appendChild(lang);
      button.addEventListener("click", () => loadVideo(index));
      el.selector.appendChild(button);
    });
  }

  /** Shows the video at `index` and resets the selection. */
  function loadVideo(index) {
    const video = state.videos[index];
    state.video = video;
    state.selected = null;
    state.lastAuto = null;

    [...el.selector.children].forEach((button, i) => button.classList.toggle("active", i === index));
    el.title.textContent = video.title;
    const counts = countBySeverity(video.errors);
    el.sub.innerHTML = `<b>${video.errors.length} errores</b> · <span class="core">${counts.core} graves</span>` +
      ` · <span class="inac">${counts.inac} inexactos</span> · <span class="minor">${counts.minor} menores</span>`;
    history.replaceState(null, "", `#${video.youtubeId}`);
    if (!el.onlineLink.hidden) el.onlineLink.href = App.CONFIG.SITE_URL + location.hash;

    player.load(video.youtubeId, video.duration);
    updateFallbackLink();
    drawSegments();
    renderList();
    update();
  }

  // ---------- playback helpers ----------

  /** Plays from `seconds`, or opens YouTube there if it cannot play here. */
  function playFrom(seconds) {
    if (!player.available) { openOnYouTube(seconds); return; }
    player.seek(seconds);
    player.play();
  }

  function togglePlayback() {
    if (player.available) player.toggle();
    else openOnYouTube(player.currentTime);
  }

  function openOnYouTube(seconds) {
    window.open(youtubeUrl(state.video.youtubeId, seconds), "_blank", "noopener");
  }

  function pause() {
    player.pause();
  }

  function showFallback(reason) {
    const fromDisk = location.protocol === "file:";
    el.player.classList.add("unavailable");
    el.shield.hidden = true;
    el.fallbackText.textContent = fromDisk
      ? "YouTube no permite reproducir vídeos dentro de una página abierta como archivo local."
      : "No se ha podido cargar el reproductor de YouTube. Comprueba la conexión a internet.";
    // Opened from disk: the published copy plays the videos inside the page.
    if (fromDisk && App.CONFIG.SITE_URL) {
      el.onlineLink.href = App.CONFIG.SITE_URL + location.hash;
      el.onlineLink.hidden = false;
    }
    el.fallback.hidden = false;
    updateFallbackLink();
    console.warn(`YouTube player unavailable (${reason})`);
  }

  function updateFallbackLink() {
    if (state.video) el.fallbackLink.href = youtubeUrl(state.video.youtubeId, player.currentTime);
  }

  // ---------- timeline ----------

  /** Draws one button per error interval, stacking overlaps in lanes. */
  function drawSegments() {
    const duration = player.duration;
    el.segments.innerHTML = "";
    if (!duration) return;

    // Greedy lane assignment: errors are sorted by start time.
    const laneEnds = [];
    const lanes = state.video.errors.map((error) => {
      let lane = laneEnds.findIndex((end) => error.start >= end);
      if (lane < 0) { lane = laneEnds.length; laneEnds.push(0); }
      laneEnds[lane] = error.end;
      return lane;
    });
    const laneHeight = laneEnds.length > 1 ? LANE_HEIGHT.stacked : LANE_HEIGHT.single;
    const laneStep = laneHeight + LANE_GAP;
    el.trackWrap.style.height = `${22 + laneEnds.length * laneStep}px`;
    el.track.style.top = `${8 + laneEnds.length * laneStep}px`;

    state.video.errors.forEach((error, i) => {
      const label = `${SEVERITY_LABELS[error.severity]} · ${formatTime(error.start)}–${formatTime(error.end)}`;
      const segment = document.createElement("button");
      segment.type = "button";
      segment.className = `seg ${error.severity}`;
      segment.dataset.number = error.number;
      segment.setAttribute("aria-label", label);
      Object.assign(segment.style, {
        top: `${4 + lanes[i] * laneStep}px`,
        height: `${laneHeight}px`,
        left: `${(error.start / duration) * 100}%`,
        width: `${((error.end - error.start) / duration) * 100}%`,
      });
      segment.addEventListener("click", (event) => { event.stopPropagation(); selectError(error, { seek: true }); });
      segment.addEventListener("mouseenter", () => showTip(error.start / duration, label));
      segment.addEventListener("mouseleave", hideTip);
      el.segments.appendChild(segment);
    });
    markSelectedSegment();
  }

  function trackFraction(event) {
    const rect = el.track.getBoundingClientRect();
    return Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
  }

  function bindTimeline() {
    el.trackWrap.addEventListener("click", (event) => player.seek(trackFraction(event) * player.duration));
    el.trackWrap.addEventListener("mousemove", (event) => {
      if (event.target.classList.contains("seg") || !player.duration) return;
      const fraction = trackFraction(event);
      showTip(fraction, formatTime(fraction * player.duration));
    });
    el.trackWrap.addEventListener("mouseleave", hideTip);
  }

  function showTip(fraction, text) {
    el.tip.textContent = text;
    el.tip.style.left = `${fraction * 100}%`;
    el.tip.style.display = "block";
  }

  function hideTip() {
    el.tip.style.display = "none";
  }

  // ---------- selection and error list ----------

  /**
   * Selects an error and opens its card.
   * @param {object} error
   * @param {{seek?: boolean}} options  seek: also move the video to its start
   */
  function selectError(error, options) {
    state.selected = error;
    state.lastAuto = error.number;
    if (options && options.seek) player.seek(error.start);
    renderList();
  }

  function markSelectedSegment() {
    el.segments.querySelectorAll(".seg").forEach((segment) => {
      segment.classList.toggle("sel", !!state.selected && Number(segment.dataset.number) === state.selected.number);
    });
  }

  function createCard(error) {
    const open = !!state.selected && state.selected.number === error.number;
    const card = document.createElement("div");
    card.className = `card ${error.severity}` + (open ? " sel open" : "");
    card.dataset.number = error.number;
    card.innerHTML = `
      <div class="top"><span class="badge ${error.severity}">${SEVERITY_LABELS[error.severity]}</span>
        <span class="stamp">${open ? `${formatTime(error.start)} – ${formatTime(error.end)}` : formatTime(error.start)}</span></div>
      <p></p>
      <div class="more">
        <div class="fixbox"><div class="label">Corrección</div><div class="fix"></div></div>
        ${error.sources.length ? `<div class="refs"><div class="label">Fuentes</div>${sourcesListHtml(error.sources)}</div>` : ""}
        <button class="go" type="button">▶ Ver este momento</button>
      </div>`;
    card.querySelector("p").textContent = error.claim;
    card.querySelector(".fix").textContent = error.correction;
    card.querySelector(".go").addEventListener("click", (event) => { event.stopPropagation(); playFrom(error.start); });
    if (!open) card.addEventListener("click", () => selectError(error, { seek: true }));
    return card;
  }

  function renderList() {
    [...el.mode.children].forEach((button) => button.classList.toggle("active", button.dataset.mode === state.mode));
    el.list.innerHTML = "";
    if (state.mode === "all") {
      state.video.errors.forEach((error) => el.list.appendChild(createCard(error)));
    } else if (state.selected) {
      el.list.appendChild(createCard(state.selected));
    } else {
      el.list.innerHTML = `<div class="placeholder">Ningún error seleccionado. Haz clic en un intervalo de la barra,
        o reproduce el vídeo: al llegar a un error se seleccionará solo.</div>`;
    }
    markSelectedSegment();
    highlightActiveCards(player.currentTime);
    const selectedCard = el.list.querySelector(".card.sel");
    if (selectedCard && state.mode === "all") selectedCard.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function errorsAt(time) {
    return state.video.errors.filter((error) => time >= error.start && time <= error.end);
  }

  function highlightActiveCards(time) {
    const active = new Set(errorsAt(time).map((error) => error.number));
    el.list.querySelectorAll(".card").forEach((card) => card.classList.toggle("active", active.has(Number(card.dataset.number))));
  }

  // ---------- live update ----------

  /** Syncs progress bar, clock, auto-selection and alert with the playback position. */
  function update() {
    if (!state.video) return;
    const time = player.currentTime, duration = player.duration;
    el.played.style.width = duration ? `${(time / duration) * 100}%` : "0";
    el.buffered.style.width = `${player.loadedFraction * 100}%`;
    el.time.textContent = `${formatTime(time)} / ${formatTime(duration)}`;
    if (!player.available) updateFallbackLink();

    // Entering an error's interval selects it (the latest-starting one if several overlap).
    const active = errorsAt(time);
    const newest = active[active.length - 1];
    if (newest && newest.number !== state.lastAuto) {
      state.lastAuto = newest.number;
      state.selected = newest;
      renderList();
    }
    if (!newest) state.lastAuto = null;
    highlightActiveCards(time);
    showAlert(newest || null);
  }

  /** Shows the live alert for `error`, or hides it when `error` is null. */
  function showAlert(error) {
    if (!error) { el.alert.className = "alert"; el.alert.onclick = null; return; }
    el.alert.className = `alert show ${error.severity}`;
    el.alert.textContent = `⚠ ${SEVERITY_LABELS[error.severity]}`;
    el.alert.onclick = () => selectError(error, { seek: false });
  }

  // ---------- controls and keyboard ----------

  function bindControls() {
    el.playButton.addEventListener("click", togglePlayback);
    el.shield.addEventListener("click", togglePlayback);
    byId("back").addEventListener("click", () => player.seek(player.currentTime - BUTTON_SEEK_SECONDS));
    byId("fwd").addEventListener("click", () => player.seek(player.currentTime + BUTTON_SEEK_SECONDS));
    byId("vol").addEventListener("input", (event) => player.setVolume(Number(event.target.value)));
    byId("mute").addEventListener("click", () => player.toggleMute());
    byId("fs").addEventListener("click", () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else el.player.requestFullscreen();
    });
  }

  function bindKeyboard() {
    document.addEventListener("keydown", (event) => {
      // Overlays (cover, tutorial) handle their own keys.
      if (event.target.tagName === "INPUT" || document.body.dataset.overlay) return;
      if (event.code === "Space") {
        event.preventDefault();
        togglePlayback();
      } else if (event.key === "ArrowLeft") {
        player.seek(player.currentTime - KEY_SEEK_SECONDS);
      } else if (event.key === "ArrowRight") {
        player.seek(player.currentTime + KEY_SEEK_SECONDS);
      } else if (event.key.toLowerCase() === "n") {
        const next = state.video.errors.find((error) => error.start > player.currentTime + NEXT_ERROR_MARGIN);
        if (next) selectError(next, { seek: true });
      }
    });
  }

  App.viewer = Object.freeze({
    init,
    loadVideo,
    selectError,
    pause,
    update,
    showAlert,
    get currentVideo() { return state.video; },
  });
})(window.App = window.App || {});
