/**
 * Checks and completes the content in assets/data/videos.js before the page
 * uses it, so videos and errors can be added or removed by editing that file
 * alone. The header of videos.js documents every field.
 *
 * - Categories: code -> { name, original, color }.
 * - Required per video: youtubeId, title and a list of errors; optional:
 *   shortTitle, language, duration, poster and speaker { name, credentials, sources }.
 * - Required per error: category (a known code), at least one interval,
 *   claim and explanation (the old field name "correction" is accepted too).
 * - Optional per error: number, severity, title,
 *   correctPart (+ correctPartLabel), figures and sources.
 * - Intervals are sorted; each error also gets start/end (first start, last
 *   end) and errors are sorted by start. Anything malformed is skipped with a
 *   warning in the browser console instead of breaking the page.
 */
(function (App) {
  "use strict";

  const SEVERITIES = ["core", "inac", "minor"];
  const FIGURE_MARK = /\[\[figure:([\w-]+)\]\]/g;
  const isText = (value) => typeof value === "string" && value.trim() !== "";
  const isTime = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;
  const text = (value) => (isText(value) ? value.trim() : "");

  function warn(message) {
    console.warn(`[videos.js] ${message}`);
  }

  /** Categories: keeps those with a name; colour defaults to the ink colour. */
  function prepareCategories(raw) {
    const out = {};
    Object.entries(raw && typeof raw === "object" ? raw : {}).forEach(([code, c]) => {
      if (!c || !isText(c.name)) { warn(`category ${code}: name is required, skipped`); return; }
      out[code] = Object.freeze({
        code,
        name: c.name.trim(),
        original: text(c.original),
        color: /^#[0-9a-f]{3,8}$/i.test(c.color || "") ? c.color : "#3f3a33",
      });
    });
    return Object.freeze(out);
  }

  function prepareIntervals(raw) {
    const list = Array.isArray(raw.intervals) ? raw.intervals : [{ start: raw.start, end: raw.end }];
    const intervals = list.filter((i) => i && isTime(i.start) && isTime(i.end) && i.end >= i.start)
      .map((i) => Object.freeze({ start: i.start, end: i.end }))
      .sort((a, b) => a.start - b.start);
    return intervals.length === list.length ? intervals : null;
  }

  function prepareFigures(raw, where) {
    const figures = {};
    Object.entries(raw && typeof raw === "object" ? raw : {}).forEach(([id, f]) => {
      if (!f || !isText(f.src)) { warn(`${where}: figure ${id} needs "src", skipped`); return; }
      if (!isText(f.alt)) warn(`${where}: figure ${id} has no "alt" description`);
      figures[id] = Object.freeze({ src: f.src.trim(), alt: text(f.alt) });
    });
    return Object.freeze(figures);
  }

  function prepareError(raw, index, videoId, categories) {
    const where = `${videoId}, error ${index + 1}`;
    if (!raw || typeof raw !== "object") { warn(`${where}: not an object, skipped`); return null; }
    if (!categories[raw.category]) { warn(`${where}: category must be one of ${Object.keys(categories).join(", ")}, skipped`); return null; }
    if (raw.severity !== undefined && !SEVERITIES.includes(raw.severity)) { warn(`${where}: severity must be one of ${SEVERITIES.join(", ")}, skipped`); return null; }
    const intervals = prepareIntervals(raw);
    if (!intervals) { warn(`${where}: every interval needs start/end in seconds with end >= start, skipped`); return null; }
    const explanation = text(raw.explanation) || text(raw.correction);
    if (!isText(raw.claim) || !explanation) { warn(`${where}: claim and explanation are required, skipped`); return null; }

    const figures = prepareFigures(raw.figures, where);
    for (const [, id] of explanation.matchAll(FIGURE_MARK)) {
      if (!figures[id]) warn(`${where}: [[figure:${id}]] has no entry in "figures"`);
    }

    return Object.freeze({
      number: Number.isInteger(raw.number) ? raw.number : index + 1,
      category: raw.category,
      severity: raw.severity || null,
      title: text(raw.title),
      intervals,
      start: intervals[0].start,
      end: intervals[intervals.length - 1].end,
      claim: raw.claim.trim(),
      explanation,
      correctPart: text(raw.correctPart),
      correctPartLabel: text(raw.correctPartLabel) || "A more accurate statement",
      figures,
      sources: Array.isArray(raw.sources) ? raw.sources.filter(isText) : [],
    });
  }

  function prepareVideo(raw, index, categories) {
    if (!raw || !isText(raw.youtubeId) || !isText(raw.title)) {
      warn(`video ${index + 1}: youtubeId and title are required, skipped`);
      return null;
    }
    const id = raw.youtubeId.trim();
    const errors = (Array.isArray(raw.errors) ? raw.errors : [])
      .map((e, i) => prepareError(e, i, id, categories))
      .filter(Boolean)
      .sort((a, b) => a.start - b.start);

    // Error numbers identify errors in links (#video/number): keep them unique.
    const seen = new Set();
    const unique = errors.map((error) => {
      let number = error.number;
      while (seen.has(number)) number += 1000;
      seen.add(number);
      return number === error.number ? error : Object.freeze({ ...error, number });
    });
    if (!unique.length) warn(`${id}: has no valid errors`);

    return Object.freeze({
      youtubeId: id,
      title: raw.title.trim(),
      shortTitle: text(raw.shortTitle) || raw.title.trim(),
      language: text(raw.language),
      duration: isTime(raw.duration) ? raw.duration : 0,
      speaker: raw.speaker && isText(raw.speaker.name)
        ? Object.freeze({
          name: raw.speaker.name.trim(),
          credentials: text(raw.speaker.credentials),
          sources: (Array.isArray(raw.speaker.sources) ? raw.speaker.sources : [])
            .filter((s) => s && isText(s.label) && /^https?:\/\//.test(s.url || ""))
            .map((s) => Object.freeze({ label: s.label.trim(), url: s.url.trim() })),
        })
        : null,
      poster: text(raw.poster) || `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`,
      errors: unique,
    });
  }

  /**
   * @returns {{ categories: object, videos: object[] }} valid, completed
   *   content; videos keep the order of the data file (duplicates skipped).
   */
  function prepare(rawCategories, rawVideos) {
    const categories = prepareCategories(rawCategories);
    const ids = new Set();
    const videos = (Array.isArray(rawVideos) ? rawVideos : [])
      .map((v, i) => prepareVideo(v, i, categories))
      .filter((video) => {
        if (!video) return false;
        if (ids.has(video.youtubeId)) { warn(`${video.youtubeId}: listed twice, second copy skipped`); return false; }
        ids.add(video.youtubeId);
        return true;
      });
    return { categories, videos };
  }

  App.content = Object.freeze({ prepare });
})(window.App = window.App || {});
