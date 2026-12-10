/**
 * Viewer: video tabs, player and controls, timeline marks, error index and
 * the side panel with the claim and its correction.
 *
 * Flow:
 *  - With no error selected, the panel introduces the video.
 *  - Selecting an error (index, timeline mark, arrows, N/P keys) shows its
 *    category, the quote, why it is wrong and what is right in the panel, and
 *    moves the video to just before it.
 *  - An error may span several intervals of the video; each one is a mark on
 *    the timeline. While the video plays, entering an interval selects its error.
 *  - Guided mode ("Pause at each error"): when playback reaches the end of an
 *    interval, the video pauses so the correction can be read; "Continue"
 *    resumes and "Next error" plays the next clip.
 *  - If YouTube cannot play inside the page, every play action opens the
 *    video on YouTube at the right second instead.
 */
(function (App) {
  "use strict";

  const {
    byId, formatTime, escapeHtml, SEVERITY_LABELS, SEVERITY_SHORT, LANGUAGE_NAMES, severitySummary,
    countByCategory, categoryTag, renderSpeaker, renderPublication, sourcesListHtml, renderMath, renderRichText, youtubeUrl, icon, ICON_PATHS,
  } = App.utils;

  const PREROLL_SECONDS = 2;        // fragments start a little before the claim
  const KEY_SEEK_SECONDS = 5;
  const SEEK_AWAY_MARGIN = 2;       // leaving an interval by this much cancels its guided pause
  const LOADING_NOTICE_MS = 1500;   // how long YouTube may load silently before we say so
  const LANE = { height: 10, stackedHeight: 7, gap: 2, top: 6 };

  const state = {
    videos: [],
    index: -1,           // index of the current video
    video: null,
    current: null,       // selected error
    categories: {},
    lastActive: null,    // number of the error under the playhead in the last update
    guided: true,
    pauseTarget: null,   // { error, interval } whose end will pause playback (guided mode)
    lastPaused: null,    // "number:interval" that already paused, so it doesn't pause twice
    readingPause: null,  // number of the error the video is paused for
    marksPending: false, // timeline waits for the video length
  };

  let player = null;
  let el = null;
  let onHome = () => {};

  // ---------- setup ----------

  function init(videos, options) {
    state.videos = videos;
    state.categories = (options && options.categories) || {};
    if (options && options.onHome) onHome = options.onHome;
    el = {
      tabs: byId("tabs"), title: byId("videoTitle"), meta: byId("videoMeta"),
      player: byId("player"), shield: byId("shield"), chip: byId("readingChip"), loadingChip: byId("loadingChip"), poster: byId("posterCover"),
      fallback: byId("fallback"), fallbackText: byId("fallbackText"),
      onlineLink: byId("onlineLink"), youtubeLink: byId("youtubeLink"), retryBtn: byId("retryBtn"),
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
      renderPublication(byId("videoPublication"), video.youtubeId);
      el.meta.innerHTML =
        `<span class="label">Video ${index + 1} of ${state.videos.length}</span>` +
        (video.language ? `<span class="label">${LANGUAGE_NAMES[video.language] || escapeHtml(video.language)}</span>` : "") +
        (video.duration ? `<span class="label">${formatTime(video.duration)}</span>` : "") +
        countByCategory(video.errors, state.categories).map((row) => categoryTag(row.category, true)).join("") +
        severitySummary(video.errors);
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
    else if (opts.seek) player.seek(error.intervals[0].start - PREROLL_SECONDS);
    if (changed) renderPanel(); else renderReadingNote();
    markCurrent();
    syncHash();
  }

  /** Plays one interval of an error (the first by default) from a little before it starts. */
  function playFragment(error, intervalIndex) {
    const interval = error.intervals[intervalIndex || 0];
    if (!player.available) { openOnYouTube(interval.start - PREROLL_SECONDS); return; }
    state.lastPaused = null;
    state.pauseTarget = null;
    player.seek(interval.start - PREROLL_SECONDS);
    player.play();
  }

  /** The interval of `error` that contains `time`, or null. */
  function intervalAt(error, time) {
    return error.intervals.find((i) => time >= i.start && time <= i.end) || null;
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
    el.playIcon.parentElement.setAttribute("aria-label", playing ? "Pause" : "Play");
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
    const active = state.video.errors.filter((e) => intervalAt(e, time)).pop() || null;
    if (active && player.playing && active.number !== state.lastActive && active !== state.current) select(active);
    state.lastActive = active ? active.number : null;
    markPlaying(active);

    if (player.playing) guidedPause(time, active);
  }

  /** Guided mode: pauses at the end of the interval being played. */
  function guidedPause(time, active) {
    if (!state.guided) { state.pauseTarget = null; return; }
    if (active) {
      const interval = intervalAt(active, time);
      const key = `${active.number}:${active.intervals.indexOf(interval)}`;
      const current = state.pauseTarget;
      if ((!current || current.interval !== interval) && key !== state.lastPaused) state.pauseTarget = { error: active, interval, key };
    }
    const target = state.pauseTarget;
    if (!target) return;
    if (time < target.interval.start - PREROLL_SECONDS - SEEK_AWAY_MARGIN || time > target.interval.end + SEEK_AWAY_MARGIN) {
      state.pauseTarget = null;   // the user jumped elsewhere
      return;
    }
    if (time < target.interval.end) return;

    player.pause();
    state.pauseTarget = null;
    if (state.current !== target.error) select(target.error);
    state.lastPaused = target.key;
    state.readingPause = target.error.number;
    renderReadingNote();
    const explanation = el.panel.querySelector(".fixed");
    if (explanation) {
      explanation.classList.remove("emphasis");
      void explanation.offsetWidth;   // restart the animation
      explanation.classList.add("emphasis");
    }
  }

  // ---------- timeline ----------

  /**
   * Draws one mark per error interval, coloured by category. Needs the video
   * length: from the data file, or from YouTube once it reports it (update()
   * calls this again then).
   */
  function buildMarks() {
    const { errors } = state.video;
    const duration = state.video.duration || player.duration;
    el.marks.innerHTML = "";
    state.marksPending = !duration;
    if (!duration) return;
    const spans = errors.flatMap((error, i) => error.intervals.map((interval) => ({ error, i, interval })))
      .sort((a, b) => a.interval.start - b.interval.start);
    // Greedy lanes so overlapping intervals don't hide each other.
    const laneEnds = [];
    spans.forEach((span) => {
      let lane = laneEnds.findIndex((end) => span.interval.start >= end);
      if (lane < 0) { lane = laneEnds.length; laneEnds.push(0); }
      laneEnds[lane] = span.interval.end;
      span.lane = lane;
    });
    const height = laneEnds.length > 1 ? LANE.stackedHeight : LANE.height;
    el.timeline.style.height = `${LANE.top + laneEnds.length * (height + LANE.gap) + 18}px`;

    spans.forEach(({ error, i, interval, lane }) => {
      const category = state.categories[error.category];
      const label = `Error ${i + 1} (${error.category}${error.severity ? `, ${SEVERITY_LABELS[error.severity].toLowerCase()}` : ""}), at ${formatTime(interval.start)}`;
      const mark = document.createElement("button");
      mark.type = "button";
      mark.className = "mark";
      mark.dataset.number = error.number;
      mark.setAttribute("aria-label", label);
      mark.style.setProperty("--cat", category.color);
      Object.assign(mark.style, {
        top: `${LANE.top + lane * (height + LANE.gap)}px`,
        height: `${height}px`,
        left: `${(interval.start / duration) * 100}%`,
        width: `${((interval.end - interval.start) / duration) * 100}%`,
      });
      mark.addEventListener("click", (event) => { event.stopPropagation(); select(error); player.seek(interval.start - PREROLL_SECONDS); });
      mark.addEventListener("mouseenter", () => showTip(interval.start / duration, `${label}: ${error.title || error.claim}`));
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
          ${categoryTag(state.categories[error.category], true)}
          <span class="claim-line">${error.severity ? `<span class="sev ${error.severity}">${SEVERITY_SHORT[error.severity]}</span> ` : ""}<span class="line-text"></span></span>
        </button>`;
      item.querySelector(".line-text").textContent = error.title || error.claim;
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
    const rows = countByCategory(errors, state.categories);
    const severities = severitySummary(errors);
    const body = document.createElement("div");
    body.className = "panel-body panel-intro";
    body.innerHTML = `
      <h2>${errors.length} ${errors.length === 1 ? "error" : "errors"} in this video</h2>
      ${state.video.speaker ? `<div class="speaker-box"><span class="label">Speaker</span><p class="speaker"></p></div>` : ""}
      <table class="sev-table">
        ${rows.map((row) => `<tr><td>${categoryTag(row.category)}</td><td>${row.count}</td></tr>`).join("")}
      </table>
      ${severities ? `<p class="intro-sev">Severity: ${severities}</p>` : ""}
      <p>Play the video: when it reaches a wrong statement, this panel shows what is said and why it is wrong.</p>
      <p>With “Pause at each error” on, the video stops at the end of each clip so you can read the correction calmly.</p>
      ${errors.length ? `<div class="panel-actions"><button class="btn primary advance" type="button" data-action="first">${icon("play")} Start with the first error</button></div>` : ""}`;
    if (state.video.speaker) renderSpeaker(body.querySelector(".speaker-box .speaker"), state.video.speaker);
    const first = body.querySelector('[data-action="first"]');
    if (first) first.addEventListener("click", () => select(errors[0], { play: true }));
    return body;
  }

  /** "from 4:18 to 4:35 and from 5:06 to 5:24" */
  function intervalsLabel(intervals) {
    return intervals.map((i) => `from <span class="time-code">${formatTime(i.start)}</span> to <span class="time-code">${formatTime(i.end)}</span>`).join(" and ");
  }

  function errorView(error) {
    const errors = state.video.errors;
    const position = errors.indexOf(error);
    const next = errors[position + 1] || null;
    const nextVideo = state.videos[state.index + 1] || null;
    const several = error.intervals.length > 1;

    const body = document.createElement("article");
    body.className = "panel-body";
    body.innerHTML = `
      <header class="sheet-head">
        <div>
          <div class="sheet-meta">
            ${categoryTag(state.categories[error.category])}
            ${error.severity ? `<span class="sev-tag ${error.severity}">${SEVERITY_LABELS[error.severity]}</span>` : ""}
          </div>
          <h2 class="count">Error ${position + 1} <small>of ${errors.length}</small></h2>
          ${error.title ? `<p class="error-title"></p>` : ""}
          <p class="label error-time">${intervalsLabel(error.intervals)}</p>
        </div>
        <div class="nav">
          <button class="icon-btn" type="button" data-action="prev" aria-label="Previous error" ${position === 0 ? "disabled" : ""}>${icon("prev")}</button>
          <button class="icon-btn" type="button" data-action="next" aria-label="Next error" ${next ? "" : "disabled"}>${icon("next")}</button>
        </div>
      </header>
      <div class="reading-slot"></div>
      <section class="said">
        <h3 class="section-label">What the video says</h3>
        <blockquote class="claim"></blockquote>
      </section>
      <section class="fixed">
        <h3 class="section-label">Why it is wrong</h3>
        <div class="rich explanation"></div>
      </section>
      ${error.correctPart ? `<section class="right"><h3 class="section-label"></h3><div class="rich correct-part"></div></section>` : ""}
      ${error.sources.length ? `<details class="sources"><summary>References (${error.sources.length})</summary>${sourcesListHtml(error.sources)}</details>` : ""}
      <div class="panel-actions">
        ${error.intervals.map((_, k) => `<button class="btn" type="button" data-fragment="${k}">${icon("play")} ${several ? `Play clip ${k + 1}` : "Play the clip"}</button>`).join("")}
        ${next ? `<button class="btn primary" type="button" data-action="next">Next error</button>`
          : nextVideo ? `<button class="btn primary advance" type="button" data-action="next-video">Next video</button>` : ""}
      </div>`;
    if (error.title) body.querySelector(".error-title").textContent = error.title;
    body.querySelector(".claim").textContent = error.claim;
    renderMath(body.querySelector(".claim"));
    renderRichText(body.querySelector(".explanation"), error.explanation, error.figures);
    if (error.correctPart) {
      body.querySelector(".right .section-label").textContent = error.correctPartLabel;
      renderRichText(body.querySelector(".correct-part"), error.correctPart, error.figures);
    }

    body.querySelectorAll('[data-action="prev"]').forEach((b) => b.addEventListener("click", () => step(-1)));
    body.querySelectorAll('[data-action="next"]').forEach((b) => b.addEventListener("click", () => step(1)));
    body.querySelectorAll("[data-fragment]").forEach((b) => b.addEventListener("click", () => playFragment(error, Number(b.dataset.fragment))));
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
    note.innerHTML = `<span>Video paused at the end of the clip.</span>
      <button class="btn primary" type="button">${icon("play")} Continue</button>`;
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

  function showFallback() {
    const fromDisk = location.protocol === "file:";
    el.player.classList.add("unavailable");
    el.shield.hidden = true;
    el.fallbackText.textContent = fromDisk
      ? "YouTube does not allow embedded playback on a page opened as a local file."
      : "The YouTube player could not be loaded after several attempts. Check the connection and try again.";
    el.onlineLink.hidden = !(fromDisk && App.CONFIG.SITE_URL);
    el.retryBtn.hidden = fromDisk;   // from disk YouTube will always refuse
    el.fallback.hidden = false;
    updateExternalLinks();
  }

  // ---------- controls and keyboard ----------

  function bindControls() {
    byId("playBtn").addEventListener("click", togglePlayback);
    el.retryBtn.addEventListener("click", () => {
      el.fallback.hidden = true;
      el.player.classList.remove("unavailable");
      el.shield.hidden = false;
      player.retry();
    });
    el.shield.addEventListener("click", togglePlayback);
    byId("prevBtn").addEventListener("click", () => step(-1));
    byId("nextBtn").addEventListener("click", () => step(1));
    byId("home").addEventListener("click", () => { pause(); onHome(); });
    const volumeRange = byId("volumeRange");
    const showSound = (muted) => {
      el.muteIcon.innerHTML = `<path d="${muted ? ICON_PATHS.muted : ICON_PATHS.volume}"/>`;
      el.muteIcon.parentElement.setAttribute("aria-label", muted ? "Unmute" : "Mute");
      volumeRange.value = String(player.level);
    };
    byId("muteBtn").addEventListener("click", () => showSound(player.toggleMute()));
    volumeRange.addEventListener("input", () => showSound(player.setVolume(Number(volumeRange.value))));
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
