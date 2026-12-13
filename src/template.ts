// The stylesheet and the hero picture that `init` writes.

export const STYLES = `/* Change the colours here. \`landing-page check\` tests the contrast in light and dark mode. */
:root {
  color-scheme: light dark;
  --page: #f8f6f1;
  --panel: #eeeae0;
  --text: #1c211e;
  --muted: #555d57;
  --line: #d5d0c3;
  --accent: #1c5b40;
  --on-accent: #ffffff;
  --heading: Charter, "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif;
  --body: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}
@media (prefers-color-scheme: dark) {
  :root {
    --page: #141816;
    --panel: #1d2320;
    --text: #edf0ec;
    --muted: #a9b3ac;
    --line: #37403b;
    --accent: #8fd3b1;
    --on-accent: #10221a;
  }
}

*, *::before, *::after { box-sizing: border-box; }
html { scroll-padding-top: 1.5rem; -webkit-text-size-adjust: 100%; }
body { margin: 0; background: var(--page); color: var(--text); font: 1.0625rem/1.6 var(--body); overflow-wrap: break-word; }
h1, h2, h3 { font-family: var(--heading); line-height: 1.15; letter-spacing: -0.01em; text-wrap: balance; margin: 0 0 0.6em; }
h1 { font-size: clamp(2.2rem, 1.4rem + 3.4vw, 3.9rem); margin-bottom: 0.4em; }
h2 { font-size: clamp(1.7rem, 1.3rem + 1.6vw, 2.5rem); }
h3 { font-size: 1.25rem; }
p { margin: 0 0 1rem; }
img { max-width: 100%; height: auto; display: block; border-radius: 0.75rem; }
a { color: var(--accent); text-underline-offset: 0.2em; }
:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }

.wrap { width: min(100% - 2.5rem, 70rem); margin-inline: auto; }
.narrow { max-width: 44rem; }
.skip { position: absolute; left: -999rem; }
.skip:focus { left: 1rem; top: 1rem; padding: 0.5rem 1rem; background: var(--accent); color: var(--on-accent); z-index: 1; }
section { padding-block: clamp(3.5rem, 2.5rem + 4vw, 6.5rem); }
.panel { background: var(--panel); color: var(--text); }
.lead { font-size: 1.2rem; color: var(--muted); max-width: 38rem; }
.small { font-size: 0.95rem; color: var(--muted); }
.label { font: 600 1rem var(--body); color: var(--muted); letter-spacing: 0; }

.site-header .wrap, .site-footer .wrap { display: flex; flex-wrap: wrap; gap: 0.75rem 2rem; align-items: center; justify-content: space-between; padding-block: 1.25rem; }
.site-header nav { display: flex; flex-wrap: wrap; gap: 0.5rem 1.5rem; }
.site-header nav a { color: var(--text); text-decoration: none; padding-block: 0.35rem; }
.site-header nav a:hover { text-decoration: underline; }
.name { font: 700 1.2rem var(--heading); color: var(--text); text-decoration: none; }
.site-footer { border-top: 1px solid var(--line); }
.site-footer p { margin: 0; }

.hero { padding-block: clamp(2rem, 1rem + 4vw, 4.5rem) clamp(1.5rem, 1rem + 1.5vw, 2.5rem); }
.split { display: grid; gap: 2.5rem clamp(2rem, 5vw, 4.5rem); align-items: center; }
@media (min-width: 52rem) { .split { grid-template-columns: 1.1fr 1fr; } }
.actions { display: flex; flex-wrap: wrap; gap: 0.75rem 1rem; align-items: center; margin-top: 1.75rem; }
.button, .button-plain { display: inline-block; padding: 0.8rem 1.35rem; border-radius: 0.5rem; border: 2px solid var(--accent); font-weight: 600; text-decoration: none; }
.button { background: var(--accent); color: var(--on-accent); }
.button-plain { background: var(--page); color: var(--accent); }
.button:hover, .button-plain:hover { text-decoration: underline; }

.grid, .steps, .logos { list-style: none; padding: 0; margin: 2rem 0 0; display: grid; gap: 1.25rem; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); }
.grid > li { background: var(--page); color: var(--text); border: 1px solid var(--line); border-radius: 0.75rem; padding: 1.5rem; }
.grid p:last-child, .steps p:last-child { margin-bottom: 0; }
.steps { counter-reset: step; gap: 2rem; }
.steps > li { counter-increment: step; border-top: 2px solid var(--accent); padding-top: 1rem; }
.steps > li::before { content: counter(step); font: 700 1.1rem var(--heading); color: var(--accent); }
.steps h3 { margin-top: 0.4rem; }
.logos { margin-top: 1rem; }
.logos > li { color: var(--muted); font-weight: 600; }
.price { font: 700 1.6rem var(--heading); }

figure { margin: 0; }
blockquote { margin: 0 0 1rem; padding-left: 1.25rem; border-left: 4px solid var(--accent); font: 1.4rem/1.45 var(--heading); }
figcaption { color: var(--muted); }
details { border-top: 1px solid var(--line); padding-block: 1rem; }
details:last-of-type { border-bottom: 1px solid var(--line); }
summary { cursor: pointer; font-weight: 600; }
details p { margin: 0.75rem 0 0; color: var(--muted); }
.final { background: var(--accent); color: var(--on-accent); text-align: center; }
.final .lead { color: inherit; margin-inline: auto; }
.final .actions { justify-content: center; }
.final .button { background: var(--on-accent); color: var(--accent); border-color: var(--on-accent); }
.final :focus-visible { outline-color: var(--on-accent); }

/* Motion needs no JavaScript. Without scroll timelines, or with reduced motion, everything is simply there. */
@media screen and (prefers-reduced-motion: no-preference) {
  html { scroll-behavior: smooth; }
  @supports (animation-timeline: view()) {
    .reveal { animation: reveal linear both; animation-timeline: view(); animation-range: entry 5% entry 70%; }
  }
}
@keyframes reveal { from { opacity: 0; transform: translateY(1.5rem); } }
`;

export const HERO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720" viewBox="0 0 960 720">
  <rect width="960" height="720" fill="#dfe6dc"/>
  <rect x="90" y="90" width="780" height="540" rx="18" fill="#fbfaf6" stroke="#1c5b40" stroke-width="4"/>
  <path d="M90 160h780" stroke="#1c5b40" stroke-width="4"/>
  <g fill="#1c5b40"><circle cx="128" cy="126" r="9"/><circle cx="158" cy="126" r="9"/><circle cx="188" cy="126" r="9"/></g>
  <g fill="#c4d3c6"><rect x="130" y="200" width="200" height="390" rx="10"/><rect x="370" y="390" width="460" height="200" rx="10"/></g>
  <g fill="#1c5b40"><rect x="370" y="205" width="330" height="30" rx="8"/><rect x="370" y="315" width="150" height="42" rx="10"/></g>
  <g fill="#9db3a2"><rect x="370" y="255" width="440" height="14" rx="7"/><rect x="370" y="281" width="380" height="14" rx="7"/></g>
</svg>
`;
