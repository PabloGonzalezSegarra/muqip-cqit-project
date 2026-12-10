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
    core: "Major error",
    inac: "Inaccuracy",
    minor: "Minor error",
  });

  /** Language codes used in the data, as shown to the reader. */
  const LANGUAGE_NAMES = Object.freeze({ ES: "In Spanish", EN: "In English" });

  /** Short labels for tight spaces (error index). */
  const SEVERITY_SHORT = Object.freeze({ core: "Major", inac: "Inaccuracy", minor: "Minor" });

  /** Singular and plural phrases for counts ("2 major errors"). */
  const SEVERITY_PLURAL = Object.freeze({ core: ["major error", "major errors"], inac: ["inaccuracy", "inaccuracies"], minor: ["minor error", "minor errors"] });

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

  /** { core, inac, minor } counts for a list of errors (errors without severity are not counted). */
  function countBySeverity(errors) {
    const counts = { core: 0, inac: 0, minor: 0 };
    errors.forEach((e) => { if (e.severity) counts[e.severity] += 1; });
    return counts;
  }

  /** "3 major errors, 1 inaccuracy" for the severities present, or "". */
  function severitySummary(errors) {
    const counts = countBySeverity(errors);
    return Object.keys(counts).filter((k) => counts[k])
      .map((k) => `<span class="sev ${k}">${counts[k]} ${SEVERITY_PLURAL[k][counts[k] === 1 ? 0 : 1]}</span>`).join("");
  }

  /** "Publication: youtube.com/watch?v=ID" with the full link, opened in a new tab. */
  function renderPublication(container, videoId) {
    const url = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
    container.textContent = "Publication: ";
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = url.replace("https://www.", "");
    container.appendChild(a);
  }

  /** Fills a speaker line: bold name, credentials and source links (all as text, never HTML). */
  function renderSpeaker(container, speaker) {
    container.textContent = "";
    const name = document.createElement("b");
    name.textContent = speaker.name;
    container.appendChild(name);
    if (speaker.credentials) container.appendChild(document.createTextNode(`, ${speaker.credentials}.`));
    if (speaker.sources.length) {
      const links = document.createElement("span");
      links.className = "speaker-sources";
      links.appendChild(document.createTextNode(speaker.sources.length > 1 ? "Sources: " : "Source: "));
      speaker.sources.forEach((source, i) => {
        if (i) links.appendChild(document.createTextNode(", "));
        const a = document.createElement("a");
        a.href = source.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = source.label;
        links.appendChild(a);
      });
      container.appendChild(links);
    }
  }

  /** Category codes present in a list of errors, in category order, with counts. */
  function countByCategory(errors, categories) {
    return Object.keys(categories)
      .map((code) => ({ category: categories[code], count: errors.filter((e) => e.category === code).length }))
      .filter((row) => row.count);
  }

  /** Category label: coloured code box plus the name (or the code alone when short). */
  function categoryTag(category, short) {
    const style = `style="--cat:${escapeHtml(category.color)}"`;
    const title = escapeHtml(category.original ? `${category.name} (${category.original})` : category.name);
    return short
      ? `<span class="cat-tag short" ${style} title="${title}"><b>${escapeHtml(category.code)}</b></span>`
      : `<span class="cat-tag" ${style} title="${title}"><b>${escapeHtml(category.code)}</b>${escapeHtml(category.name)}</span>`;
  }

  // ---------- rich text (explanations) ----------

  // Math is left untouched (KaTeX typesets it afterwards); *text* elsewhere is italic.
  const MATH_SPLIT = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$]+?\$)/;

  // [text](#video/error) or [text](https://...) outside math
  const LINK = /\[([^\]\n]+)\]\((#[\w/-]+|https?:\/\/[^\s)]+)\)/;

  function appendText(parent, text) {
    text.split(/\*([^*\n]+)\*/).forEach((piece, j) => {
      if (!piece) return;
      if (j % 2) {
        const em = document.createElement("em");
        em.textContent = piece;
        parent.appendChild(em);
      } else {
        parent.appendChild(document.createTextNode(piece));
      }
    });
  }

  function appendInline(parent, source) {
    source.split(MATH_SPLIT).forEach((part, i) => {
      if (i % 2) { parent.appendChild(document.createTextNode(part)); return; }
      let rest = part;
      let match;
      while ((match = rest.match(LINK))) {
        appendText(parent, rest.slice(0, match.index));
        const a = document.createElement("a");
        a.href = match[2];
        a.textContent = match[1];
        if (!match[2].startsWith("#")) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
        parent.appendChild(a);
        rest = rest.slice(match.index + match[0].length);
      }
      appendText(parent, rest);
    });
  }

  /**
   * Fills `container` from the small markup used in videos.js: paragraphs
   * separated by blank lines, "- " lists, [[figure:ID]] blocks (looked up in
   * `figures`), *italic*, [links](#video/error) and LaTeX. Text is never
   * parsed as HTML.
   */
  function renderRichText(container, source, figures) {
    container.textContent = "";
    String(source || "").split(/\n\s*\n/).forEach((rawBlock) => {
      const block = rawBlock.trim();
      if (!block) return;
      const figureMatch = block.match(/^\[\[figure:([\w-]+)\]\]$/);
      if (figureMatch) {
        const figure = figures && figures[figureMatch[1]];
        if (!figure) return;
        const wrap = document.createElement("figure");
        wrap.className = "figure";
        const img = document.createElement("img");
        img.src = figure.src;
        img.alt = figure.alt;
        img.decoding = "async";
        wrap.appendChild(img);
        container.appendChild(wrap);
        return;
      }
      const lines = block.split("\n");
      if (lines.every((line) => /^\s*-\s+/.test(line))) {
        const list = document.createElement("ul");
        lines.forEach((line) => {
          const item = document.createElement("li");
          appendInline(item, line.replace(/^\s*-\s+/, ""));
          list.appendChild(item);
        });
        container.appendChild(list);
        return;
      }
      const paragraph = document.createElement("p");
      appendInline(paragraph, block.replace(/\s*\n\s*/g, " "));
      container.appendChild(paragraph);
    });
    renderMath(container);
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
    sourcesListHtml, renderMath, renderRichText, countBySeverity, severitySummary,
    countByCategory, categoryTag, renderSpeaker, renderPublication, ICON_PATHS, icon,
  });
})(window.App = window.App || {});
