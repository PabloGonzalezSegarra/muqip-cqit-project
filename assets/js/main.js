/**
 * Entry point: builds the landing page and the viewer and switches between
 * them. A link such as index.html#<youtubeId>/<errorNumber> opens the viewer
 * directly on that video and error.
 */
(function (App) {
  "use strict";

  const { byId, formatTime, escapeHtml, LANGUAGE_NAMES, severitySummary, countByCategory, categoryTag } = App.utils;
  const { categories, videos } = App.content.prepare(App.CATEGORIES, App.VIDEOS);
  const landing = byId("landing");
  const app = byId("app");

  function showLanding() {
    app.hidden = true;
    landing.hidden = false;
    document.body.dataset.overlay = "landing";
    history.replaceState(null, "", location.pathname + location.search);
    scrollTo(0, 0);
  }

  /** Opens the viewer on a video (and error), then the tour on the first visit. */
  function showViewer(index, errorNumber, options) {
    landing.hidden = true;
    app.hidden = false;
    delete document.body.dataset.overlay;
    scrollTo(0, 0);
    App.viewer.openVideo(index, errorNumber);
    if (options && options.tour) App.tour.start();
    else App.tour.startIfFirstVisit();
  }

  function buildLanding() {
    const list = byId("videoList");
    videos.forEach((video, index) => {
      const item = document.createElement("li");
      item.className = "video-row";
      item.innerHTML = `
          <span class="step-marker" aria-label="Step ${index + 1}">${index + 1}</span>
          <span class="thumb"></span>
          <span>
            <span class="row-title"></span>
            ${video.speaker ? `<span class="speaker"><b></b><span class="credentials"></span></span>` : ""}
            <span class="meta">
              ${video.language ? `<span class="label">${LANGUAGE_NAMES[video.language] || escapeHtml(video.language)}</span>` : ""}
              ${video.duration ? `<span class="label">${formatTime(video.duration)}</span>` : ""}
              <span class="label">${video.errors.length} ${video.errors.length === 1 ? "error" : "errors"}</span>
              ${countByCategory(video.errors, categories).map((row) => categoryTag(row.category, true)).join("")}
              ${severitySummary(video.errors)}
            </span>
          </span>`;
      item.querySelector(".row-title").textContent = video.title;
      if (video.speaker) {
        item.querySelector(".speaker b").textContent = video.speaker.name;
        item.querySelector(".speaker .credentials").textContent = video.speaker.credentials ? `, ${video.speaker.credentials}` : "";
      }
      item.querySelector(".thumb").style.backgroundImage = `url("${video.poster}")`;
      list.appendChild(item);
    });
    // Category key: every category, with the professor's original wording.
    byId("categoryKey").innerHTML = Object.values(categories)
      .map((c) => `<li>${categoryTag(c)}${c.original ? `<span class="original">${escapeHtml(c.original)}</span>` : ""}</li>`).join("");

    // The tour runs from start to finish: first video, with the tutorial.
    byId("startBtn").addEventListener("click", () => showViewer(0, undefined, { tour: true }));
  }

  /** "#<youtubeId>" or "#<youtubeId>/<errorNumber>" -> { index, errorNumber } or null. */
  function parseHash() {
    const [id, number] = decodeURIComponent(location.hash.slice(1)).split("/");
    const index = videos.findIndex((video) => video.youtubeId === id);
    return index < 0 ? null : { index, errorNumber: number ? Number(number) : undefined };
  }

  App.viewer.init(videos, { onHome: showLanding, categories });
  App.tour.init();
  buildLanding();
  if (!videos.length) {
    // Nothing valid to show (see the warnings in the console).
    byId("startBtn").disabled = true;
    byId("videoList").textContent = "There are no videos to show.";
  }

  /** Shows whatever the address points to (also when the user edits it). */
  function route() {
    const target = parseHash();
    if (target && videos.length) showViewer(target.index, target.errorNumber);
    else showLanding();
  }

  addEventListener("hashchange", route);
  route();
})(window.App);
