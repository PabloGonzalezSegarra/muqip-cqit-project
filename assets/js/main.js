/**
 * Entry point: builds the landing page and the viewer and switches between
 * them. A link such as index.html#<youtubeId>/<errorNumber> opens the viewer
 * directly on that video and error.
 */
(function (App) {
  "use strict";

  const { byId, countBySeverity, formatTime, LANGUAGE_NAMES } = App.utils;
  const videos = App.VIDEOS;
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
      const counts = countBySeverity(video.errors);
      const item = document.createElement("li");
      item.innerHTML = `<button class="video-row" type="button">
          <span class="thumb" style="background-image:url('assets/img/${video.youtubeId}.jpg')"></span>
          <span>
            <span class="row-title"></span>
            <span class="meta">
              <span class="label">${LANGUAGE_NAMES[video.language] || video.language}</span>
              <span class="label">${formatTime(video.duration)}</span>
              <span class="label">${video.errors.length} errores:</span>
              <span class="sev core">${counts.core} graves</span><span class="sev inac">${counts.inac} inexactos</span><span class="sev minor">${counts.minor} menores</span>
            </span>
          </span>
          <span class="go">Abrir</span>
        </button>`;
      item.querySelector(".row-title").textContent = video.title;
      item.firstElementChild.addEventListener("click", () => showViewer(index));
      list.appendChild(item);
    });
    byId("landingHelp").addEventListener("click", () => showViewer(0, undefined, { tour: true }));
  }

  /** "#<youtubeId>" or "#<youtubeId>/<errorNumber>" -> { index, errorNumber } or null. */
  function parseHash() {
    const [id, number] = decodeURIComponent(location.hash.slice(1)).split("/");
    const index = videos.findIndex((video) => video.youtubeId === id);
    return index < 0 ? null : { index, errorNumber: number ? Number(number) : undefined };
  }

  App.viewer.init(videos, { onHome: showLanding });
  App.tour.init();
  buildLanding();

  /** Shows whatever the address points to (also when the user edits it). */
  function route() {
    const target = parseHash();
    if (target) showViewer(target.index, target.errorNumber);
    else showLanding();
  }

  addEventListener("hashchange", route);
  route();
})(window.App);
