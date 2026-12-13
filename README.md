# landing-page-skill — AI landing page skill: fast, accessible pages with CSS scroll animations

[![CI](https://github.com/NHTanvir/landing-page-skill/actions/workflows/ci.yml/badge.svg)](https://github.com/NHTanvir/landing-page-skill/actions/workflows/ci.yml)
[![Node.js 22.18+](https://img.shields.io/badge/node-22.18%2B-blue)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

Your coding agent starts from a page in plain HTML and CSS, fills in your facts, and runs a checker that finds slow images, dead buttons, weak contrast, missing search tags and motion that can't be turned off. It is for people who let an agent build a landing page and want to know that it is ready.

![The top of the example page](examples/site/preview.png)

There are two example pages, both made with `init` and filled with true facts:

- [examples/site](examples/site/index.html), in the picture, is about this repo and keeps the look that `init` writes.
- [examples/slides](examples/slides/index.html) is about [agent-slides-skill](https://github.com/NHTanvir/agent-slides-skill). It has other colours and fonts, a section with a quote and a measured number, and all six motion recipes.

To look at one, run `node skills/landing-page/scripts/landing-page.mjs serve examples/slides`.

## Install

For Claude Code, Codex and other agents that read [Agent Skills](https://agentskills.io):

```sh
npx skills add NHTanvir/landing-page-skill
```

Or copy `skills/landing-page/` into your project's `.claude/skills/`. The tool is one file in that folder. It needs Node.js 22.18 or newer and no `npm install`.

Then ask: "Build a landing page for the product in this repo. The main action is joining the waitlist."

## Use it without an agent

Check a page that you already have:

```console
$ node skills/landing-page/scripts/landing-page.mjs check old
index.html:22: dead-link: "Choose a box" goes nowhere: href="#"
index.html:12: contrast: .note has a contrast of 2.8:1, text needs 4.5:1
index.html:13: reduced-motion: .box is animated for everybody. Put it inside @media (prefers-reduced-motion: no-preference)
3 findings in 1 page
```

Or start a new one:

```console
$ node skills/landing-page/scripts/landing-page.mjs init site --name Teabox
Wrote index.html, styles.css, hero.svg to site
Next: replace every [[placeholder]] with a fact, then run landing-page check site
```

`npx github:NHTanvir/landing-page-skill check old` does the same without a copy of this repo.

### Commands

| Command | What it does |
| --- | --- |
| `init FOLDER [--name TEXT] [--url URL] [--sections a,b]` | writes a page. If one of its files exists, it writes nothing |
| `check PATH [--json] [--budget 500]` | checks an HTML file, or every HTML file in a folder. The budget is in KB per page |
| `serve FOLDER [--port 4174]` | serves the folder on 127.0.0.1 only |
| `sections` | lists the sections: `hero`, `logos`, `problem`, `features`, `steps`, `proof`, `pricing`, `faq`, `cta` |

Exit codes: 0 fine, 1 findings, 2 wrong use or a path that can't be read.

### What `check` finds

| Area | Rules |
| --- | --- |
| Performance | `page-weight`, `image-weight` (over 200 KB), `image-size`, `hero-image`, `image-lazy`, `render-blocking`, `fonts`, `missing-file` |
| Search and previews | `title`, `description`, `h1`, `canonical`, `open-graph`, `json-ld`, `noindex` |
| Accessibility | `lang`, `viewport`, `landmark`, `alt`, `heading-order`, `link-name`, `label`, `duplicate-id`, `contrast` |
| Motion | `reduced-motion`, `scroll-timeline`, `slow-animation` |
| Next step | `cta-missing`, `cta-many`, `cta-text`, `dead-link` |
| Content | `placeholder`, `quote-source` |

A primary action is a link or button with `data-cta="primary"` or a class like `btn-primary`. The lengths for title and description are common advice, not a rule of a search engine.

### No invented facts

The sections hold no sample customers, quotes or numbers. Everything that needs a fact is a `[[placeholder]]`, and `check` lists each one until it is gone. The sections for proof, customer names and prices are off by default.

## When to use something else

[scroll-craft](https://github.com/nateherkai/scroll-craft) builds art-directed scroll stories with video, depth and a special effect for each site. Choose it when the experience is the point. Choose this repo when you want a small page that loads fast, works for more people and passes automatic checks.

## Questions

### How do I add scroll animations without JavaScript?

Use [CSS scroll-driven animations](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll-driven_animations) inside `@supports (animation-timeline: view())` and `@media (prefers-reduced-motion: no-preference)`. Browsers without them show the finished page. [motion.md](skills/landing-page/reference/motion.md) has six recipes: blocks that move in, cards that follow each other, a progress line, a picture that grows, a background that drifts, and a line under a header that stays. `init` writes the first one.

### Why is there no JavaScript fallback for older browsers?

Because nothing is missing without it. The motion is decoration, and a browser without scroll timelines shows the same text and pictures at once. A fallback would need a script that hides content first and shows it again later. If that script is slow or fails, people see an empty page.

### Why is my AI-built landing page slow?

Often because of large images, images that load before they are needed, scripts in the head, and fonts and styles from other hosts. `check` names each of these with the line. It reads files and doesn't measure a real load, so use your browser's tools for that.

### How do I add FAQPage JSON-LD to a landing page?

Choose the `faq` section in `init`. It writes the questions on the page and as JSON-LD. `check` reports JSON-LD that doesn't parse, has no type, or has a question that visitors can't see on the page.

### Is the preview server safe?

It listens on 127.0.0.1 and answers only to that address. Dotfiles like `.env`, `..` in any spelling and links that lead out of the folder get a 404. It is for previews, not for hosting.

## Limits

- `check` reads HTML and CSS. It doesn't run scripts, so content that JavaScript adds is not seen.
- Contrast is checked where one CSS rule sets both text and background, as hex, `rgb()` or variables. Other colours and text on images are not.
- Automatic checks find only a part of all accessibility problems. Try the page with a keyboard and a screen reader too.
- `srcset`, `<picture>` sources, fonts and CSS images don't count for the page weight.
- Links to other sites are not opened, and there is no hosting or form backend.
- The example pages were viewed in Chrome on Linux, in light and dark mode and at phone width, and the six recipes were measured there. Other browsers, Windows and macOS were not tested. The behaviour without scroll timelines comes from the `@supports` rule and was not seen in an older browser.

## Contributing

```sh
npm ci --ignore-scripts
npm run check
```

This checks the types, builds the bundle and runs the tests. Commit the new bundle together with a change in `src/`.

## License

[MIT](LICENSE). The bundle contains [parse5](https://github.com/inikulin/parse5) and [entities](https://github.com/fb55/entities), see [their licenses](skills/landing-page/THIRD_PARTY_LICENSES.md).
