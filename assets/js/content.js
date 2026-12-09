/**
 * Checks and completes the content in assets/data/videos.js before the page
 * uses it, so videos can be added or removed by editing that file alone.
 *
 * - Required per video: youtubeId, title and a list of errors.
 * - Optional per video: shortTitle (defaults to the title), language,
 *   duration (if missing, the timeline is drawn once YouTube reports it) and
 *   poster (defaults to YouTube's own thumbnail).
 * - Required per error: severity, start, end, claim and correction.
 *   number defaults to its position; sources default to none.
 * - Errors are sorted by start time. Anything malformed is skipped with a
 *   warning in the browser console instead of breaking the page.
 */
(function (App) {
  "use strict";

  const SEVERITIES = ["core", "inac", "minor"];
  const isText = (value) => typeof value === "string" && value.trim() !== "";
  const isTime = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;

  function warn(message) {
    console.warn(`[videos.js] ${message}`);
  }

  function prepareError(raw, index, videoId) {
    const where = `${videoId}, error ${index + 1}`;
    if (!raw || typeof raw !== "object") { warn(`${where}: not an object, skipped`); return null; }
    if (!SEVERITIES.includes(raw.severity)) { warn(`${where}: severity must be one of ${SEVERITIES.join(", ")}, skipped`); return null; }
    if (!isTime(raw.start) || !isTime(raw.end) || raw.end < raw.start) { warn(`${where}: start/end must be seconds with end >= start, skipped`); return null; }
    if (!isText(raw.claim) || !isText(raw.correction)) { warn(`${where}: claim and correction are required, skipped`); return null; }
    return {
      number: Number.isInteger(raw.number) ? raw.number : index + 1,
      severity: raw.severity,
      start: raw.start,
      end: raw.end,
      claim: raw.claim.trim(),
      correction: raw.correction.trim(),
      sources: Array.isArray(raw.sources) ? raw.sources.filter(isText) : [],
    };
  }

  function prepareVideo(raw, index) {
    if (!raw || !isText(raw.youtubeId) || !isText(raw.title)) {
      warn(`video ${index + 1}: youtubeId and title are required, skipped`);
      return null;
    }
    const id = raw.youtubeId.trim();
    const errors = (Array.isArray(raw.errors) ? raw.errors : [])
      .map((e, i) => prepareError(e, i, id))
      .filter(Boolean)
      .sort((a, b) => a.start - b.start);

    // Error numbers identify errors in links (#video/number): keep them unique.
    const seen = new Set();
    errors.forEach((error) => {
      while (seen.has(error.number)) error.number += 1000;
      seen.add(error.number);
    });
    if (!errors.length) warn(`${id}: has no valid errors`);

    return Object.freeze({
      youtubeId: id,
      title: raw.title.trim(),
      shortTitle: isText(raw.shortTitle) ? raw.shortTitle.trim() : raw.title.trim(),
      language: isText(raw.language) ? raw.language.trim() : "",
      duration: isTime(raw.duration) ? raw.duration : 0,
      poster: isText(raw.poster) ? raw.poster : `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`,
      errors,
    });
  }

  /** Valid, completed videos in the order of the data file (duplicates skipped). */
  function prepareVideos(raw) {
    const ids = new Set();
    return (Array.isArray(raw) ? raw : [])
      .map(prepareVideo)
      .filter((video) => {
        if (!video) return false;
        if (ids.has(video.youtubeId)) { warn(`${video.youtubeId}: listed twice, second copy skipped`); return false; }
        ids.add(video.youtubeId);
        return true;
      });
  }

  App.content = Object.freeze({ prepareVideos });
})(window.App = window.App || {});
