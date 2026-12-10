# Quantum errors

A review of conceptual errors in popular-science videos on quantum physics.
Each error is marked on the video timeline with its type, its severity, the
statement as it is made, why it is wrong, the correct version and the sources.

## How to view it

- **Online:** <https://pablogonzalezsegarra.github.io/muqip-cqit-project/>
- **Locally:** open `index.html` in a browser. YouTube does not play videos
  embedded in a page opened as a file, so in that case the site links to the
  online version and every error can be opened on YouTube at the exact
  second. To try it with the player, serve it with `python3 -m http.server`.

An internet connection is needed: the videos are loaded from YouTube.

## Structure

```
index.html              the site
assets/
  css/main.css          styles
  data/videos.js        content: error types, videos, errors, explanations and sources
  img/                  icon; figuras/ holds the figures used in the explanations
  js/
    config.js           settings (public address of the site)
    utils.js            shared helpers (formatting, labels, LaTeX and rich text)
    content.js          checks and completes the data in videos.js
    youtube-player.js   wrapper around the YouTube IFrame Player API
    viewer.js           tabs, player, timeline, error index and correction panel
    tour.js             tutorial (can be skipped and reopened)
    main.js             start-up, landing page and navigation
```

No dependencies and no build step: these are static files. The scripts are
classic scripts (not ES modules) so the page also works when opened from
disk, and they are loaded in order at the end of `index.html`. Formulas are
typeset with KaTeX, loaded from a CDN.

## Adding or removing videos and errors

All the content lives in `assets/data/videos.js`; its header documents every
field and includes a template. Nothing else needs to change.

- **Videos:** append them to `VIDEOS` (the route follows that order) or delete
  them. Required: `youtubeId`, `title` and the errors. Without `poster` the
  YouTube thumbnail is used; without `duration` the timeline is drawn once
  YouTube reports the length.
  `speaker` (`name`, `credentials` and `sources`, a list of links with
  `label` and `url`) shows who makes the statements, their background and
  where that information comes from, on the landing page and on each video's
  first panel.
- **Error types:** `CATEGORIES` defines each type (code, name, optional
  original wording and colour). Every error has a `category`; `severity`
  (major error or inaccuracy) is optional.
- **Intervals:** `intervals` takes one or more stretches of the video; each is
  a mark on the timeline, and the guided pause stops at the end of each one.
- **Texts:** `claim` (the quote), `explanation` (why it is wrong),
  `correctPart` (what is right, or how to say it instead, with its heading in
  `correctPartLabel`) and `sources`. In `explanation`, paragraphs are separated by a
  blank line, lines starting with `- ` form a list, `*text*` is italic and
  `[text](#<youtubeId>/<number>)` links to another error.
- **Formulas:** LaTeX through KaTeX: `$...$` or `\(...\)` inline and `$$...$$`
  or `\[...\]` as a block. In the file every backslash is written twice, e.g.
  `"$\\hbar/2$"`.
- **Figures:** stored as SVG in `assets/img/figuras/` and placed with a
  paragraph `[[figure:ID]]` in the explanation; `figures` maps each ID to its
  file and its alternative text. A TikZ figure is converted by compiling it
  with the `standalone` class (`pdflatex`) and turning the PDF into SVG with
  `pdftocairo -svg`.
- **Checking:** open the site and look at the browser console; if some data
  is wrong, a `[videos.js]` warning appears and that video or error is
  skipped instead of breaking the page.

## Development

```
python3 -m http.server          # http://localhost:8000, with the YouTube player
git push                        # GitHub Pages publishes the main branch within a minute
```

GitHub Pages lets browsers cache files for 10 minutes. When CSS, JS or data
change, bump the `?v=` number of their links in `index.html` so they are
downloaded again.
