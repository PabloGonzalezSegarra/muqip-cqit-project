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

  /** Language codes used in the data, as shown to the reader. */
  const LANGUAGE_NAMES = Object.freeze({ ES: "En español", EN: "En inglés" });

  /** Short labels for tight spaces (error index). */
  const SEVERITY_SHORT = Object.freeze({ core: "Grave", inac: "Inexacto", minor: "Menor" });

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

  /**
   * Typesets LaTeX inside an element with KaTeX: $…$ or \(…\) inline,
   * $$…$$ or \[…\] as a display block. Text must already be in the element
   * (set with textContent). If KaTeX could not load, the text stays as is.
   */
  const MATH_DELIMITERS = [
    { left: "$$", right: "$$", display: true },
    { left: "\\[", right: "\\]", display: true },
    { left: "$", right: "$", display: false },
    { left: "\\(", right: "\\)", display: false },
  ];
  function renderMath(element) {
    if (!element || typeof window.renderMathInElement !== "function") return;
    try {
      window.renderMathInElement(element, { delimiters: MATH_DELIMITERS, throwOnError: false });
    } catch (error) {
      console.warn("Could not typeset a formula", error);
    }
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
    prev: "M6 5h2v14H6zm3.5 7L19 5v14z",
    next: "M16 5h2v14h-2zM5 5l9.5 7L5 19z",
    volume: "M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z",
    muted: "M3 9v6h4l5 5V4L7 9H3zm13.6 3 2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4z",
  });

  function icon(name, className) {
    const cls = className ? ` class="${className}"` : "";
    return `<svg${cls} viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON_PATHS[name]}"/></svg>`;
  }

  App.utils = Object.freeze({
    SEVERITY_LABELS, SEVERITY_SHORT, LANGUAGE_NAMES, byId, formatTime, escapeHtml, youtubeUrl,
    sourcesListHtml, renderMath, countBySeverity, ICON_PATHS, icon,
  });
})(window.App = window.App || {});
