/**
 * Entry point: builds the viewer and the cover, and opens the video named in
 * the URL anchor (index.html#<youtubeId>) or the first one.
 */
(function (App) {
  "use strict";

  const videos = App.VIDEOS;
  App.viewer.init(videos);
  App.intro.init(videos);

  const fromHash = videos.findIndex((video) => `#${video.youtubeId}` === location.hash);
  App.viewer.loadVideo(Math.max(0, fromHash));
})(window.App);
