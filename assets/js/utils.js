/**
 * Small helpers shared by the rest of the scripts.
 *
 * The page is opened straight from disk (file://), where browsers refuse ES
 * modules, so every script is a classic script that registers itself on the
 * global `App` namespace. Load order is set in index.html.
 */
(function (App) {
  "use strict";

  /** Visible label of each severity level. */
  const SEVERITY_LABELS = Object.freeze({
    core: "Error grave",
    inac: "Inexacto",
    minor: "Menor",
  });

  const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

  /** Shorthand for document.getElementById that fails loudly on typos. */
  function byId(id) {
    const element = document.getElementById(id);
    if (!element) throw new Error(`Missing element #${id}`);
    return element;
  }

  /** Seconds to "m:ss", or "h:mm:ss" for an hour or more. */
  function formatTime(seconds) {
    const total = Math.max(0, Math.floor(seconds || 0));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = String(total % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
  }

  /** Link to a YouTube video, optionally starting at a given second. */
  function youtubeUrl(videoId, seconds) {
    const start = Math.floor(seconds || 0);
    return `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}` + (start > 0 ? `&t=${start}s` : "");
  }

  function link(href, text) {
    return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a>`;
  }

  /**
   * One bibliographic reference as HTML: the text is escaped and the
   * "doi:…", "arXiv:…" and bare-URL tokens become links. Trailing
   * punctuation such as ")" stays outside the link.
   */
  function sourceToHtml(source) {
    return source.split(/(\s+)/).map((token) => {
      const match = token.match(/^(.*?)([).,;]*)$/);
      const core = match[1], tail = match[2];
      let html = null;
      if (/^doi:\S+$/i.test(core)) html = link(`https://doi.org/${core.slice(4)}`, core);
      else if (/^arXiv:\S+$/i.test(core)) html = link(`https://arxiv.org/abs/${core.slice(6)}`, core);
      else if (/^https?:\/\/\S+$/i.test(core)) html = link(core, core);
      else if (/^(?:[a-z0-9-]+\.)+[a-z]{2,}\/\S*$/i.test(core)) html = link(`https://${core}`, core);
      return html ? html + escapeHtml(tail) : escapeHtml(token);
    }).join("");
  }

  /** Ordered list of references, or an empty string if there are none. */
  function sourcesListHtml(sources) {
    if (!sources || !sources.length) return "";
    return `<ol>${sources.map((s) => `<li>${sourceToHtml(s)}</li>`).join("")}</ol>`;
  }

  /** { core, inac, minor } counts for a list of errors. */
  function countBySeverity(errors) {
    const counts = { core: 0, inac: 0, minor: 0 };
    errors.forEach((e) => { counts[e.severity] += 1; });
    return counts;
  }

  /** Inline SVG icons (24x24 viewBox). */
  const ICON_PATHS = Object.freeze({
    play: "M6 4l15 8-15 8z",
    pause: "M6 4h4v16H6zm8 0h4v16h-4z",
    film: "M4 4h16v16H4zm2 2v2h2V6zm0 4v4h12v-4zm0 6v2h2v-2zm10-10v2h2V6zm0 10v2h2v-2z",
    bar: "M2 15h20v3H2zM3 8h5v4H3zm7 0h3v4h-3zm6 0h5v4h-5z",
    bell: "M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm6-6V11a6 6 0 0 0-5-5.9V4h-2v1.1A6 6 0 0 0 6 11v5l-2 2v1h16v-1z",
    list: "M3 5h18v3H3zm0 5.5h18v3H3zM3 16h18v3H3z",
    check: "M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z",
    key: "M2 6h20v12H2zm2 2v2h2V8zm3 0v2h2V8zm3 0v2h2V8zm3 0v2h2V8zm3 0v2h2V8zM4 11v2h2v-2zm3 0v2h2v-2zm3 0v2h2v-2zm3 0v2h2v-2zm3 0v2h2v-2zM6 14v2h12v-2z",
    cursor: "M5 3l14 8-6 1.5L16 20l-2.6 1-3-7.4L5 17z",
  });

  function icon(name, className) {
    const cls = className ? ` class="${className}"` : "";
    return `<svg${cls} viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON_PATHS[name]}"/></svg>`;
  }

  App.utils = Object.freeze({
    SEVERITY_LABELS, byId, formatTime, youtubeUrl,
    sourcesListHtml, countBySeverity, ICON_PATHS, icon,
  });
})(window.App = window.App || {});
