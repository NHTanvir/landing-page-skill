import assert from "node:assert/strict";
import { symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { checkSite } from "../src/check.ts";
import { GOOD, root, rules, site } from "./helpers.ts";

const style = (css: string): Record<string, string> => ({ "<!--HEAD-->": `<style>${css}</style>` });

test("a good page and the filled examples have no findings", (t) => {
  assert.deepEqual(rules(t), []);
  for (const name of ["site", "slides"]) assert.deepEqual(checkSite(join(root, "examples", name), { budgetKb: 500 }).findings, [], name);
});

test("weight: the page budget counts local files once, and a single heavy image is named", (t) => {
  const css = { "<!--HEAD-->": '<link rel="stylesheet" href="a.css"><link rel="stylesheet" href="/a.css?v=2">' };
  assert.deepEqual(rules(t, css, { "a.css": `/*${"x".repeat(9000)}*/` }, 12), []);
  assert.deepEqual(rules(t, css, { "a.css": `/*${"x".repeat(13000)}*/` }, 12), ["page-weight"]);
  assert.deepEqual(rules(t, { "<!--HERO-->": '<img src="a.png" alt="" width="1" height="1" fetchpriority="high">' }, { "a.png": Buffer.alloc(201 * 1024) }), ["image-weight"]);
});

test("images: size, priority at the top, lazy further down, missing files", (t) => {
  const files = { "a.png": "x" };
  const img = (more: string): string => `<img src="a.png" alt="" ${more}>`;
  assert.deepEqual(rules(t, { "<!--HERO-->": img('width="9" height="9"') }, files), ["hero-image"]);
  assert.deepEqual(rules(t, { "<!--HERO-->": img('width="9" height="9" fetchpriority="high" loading="lazy"') }, files), ["hero-image"]);
  assert.deepEqual(rules(t, { "<!--HERO-->": img('fetchpriority="high" width="100%" height="9"') }, files), ["image-size"]);
  assert.deepEqual(rules(t, { "<!--MORE-->": img('width="9" height="9"') }, files), ["image-lazy"]);
  assert.deepEqual(rules(t, { "<!--MORE-->": img('width="9" height="9" loading="lazy"') }, files), []);
  assert.deepEqual(rules(t, { "<!--MORE-->": img('width="9" height="9" loading="lazy"') }), ["missing-file"]);
});

test("what blocks rendering: scripts in the head, foreign styles, @import, hidden font text", (t) => {
  const files = { "a.js": "" };
  assert.deepEqual(rules(t, { "<!--HEAD-->": '<script src="a.js"></script>' }, files), ["render-blocking"]);
  assert.deepEqual(rules(t, { "<!--HEAD-->": '<script defer src="a.js"></script><script type="module" src="a.js"></script>' }, files), []);
  assert.deepEqual(rules(t, { "<!--HEAD-->": '<link rel="stylesheet" href="https://fonts.test/css">' }), ["render-blocking"]);
  assert.deepEqual(rules(t, style('@import url("b.css");')), ["render-blocking"]);
  assert.deepEqual(rules(t, style("@font-face { font-family: A; src: url(a.woff2) }")), ["fonts"]);
});

test("search: title, description, one h1, canonical, Open Graph, noindex", (t) => {
  assert.deepEqual(rules(t, { "<title>A good small page": "<title>Hi" }), ["title"]);
  assert.deepEqual(rules(t, { "A page that has everything": "x".repeat(140) }), ["description"]);
  assert.deepEqual(rules(t, { "<!--HERO-->": "<h1>Two</h1>" }), ["h1"]);
  assert.deepEqual(rules(t, { 'href="https://site.test/"': 'href="/"' }), ["canonical"]);
  assert.deepEqual(rules(t, { "https://site.test/og.png": "og.png" }), ["open-graph"]);
  assert.deepEqual(rules(t, { "<!--HEAD-->": '<meta name="robots" content="noindex">' }), ["noindex"]);
});

test("JSON-LD must parse, have a type, and ask only questions that are on the page", (t) => {
  const ld = (json: string): Record<string, string> => ({ "<!--HEAD-->": `<script type="application/ld+json">${json}</script>`, "<!--MORE-->": "<p>Is it   free?</p>" });
  const faq = (name: string): string => `{"@context":"https://schema.org","@graph":[{"@type":"FAQPage","mainEntity":[{"@type":"Question","name":"${name}"}]}]}`;
  assert.deepEqual(rules(t, ld("{oops")), ["json-ld"]);
  assert.deepEqual(rules(t, ld('{"@context":"https://schema.org","name":"A"}')), ["json-ld"]);
  assert.deepEqual(rules(t, ld(faq("Is it free?"))), []);
  assert.deepEqual(rules(t, ld(faq("Is it fast?"))), ["json-ld"]);
});

test("access: language, zoom, alt, heading order, names, labels, ids", (t) => {
  const more = (html: string): string[] => rules(t, { "<!--MORE-->": html });
  assert.deepEqual(rules(t, { ' lang="en"': "" }), ["lang"]);
  assert.deepEqual(rules(t, { "initial-scale=1": "initial-scale=1, user-scalable=no" }), ["viewport"]);
  assert.deepEqual(rules(t, { "<main>": "<div>", "</main>": "</div>" }), ["landmark"]);
  assert.deepEqual(more('<img src="data:," width="1" height="1" loading="lazy">'), ["alt"]);
  assert.deepEqual(more("<h4>Deep</h4>"), ["heading-order"]);
  assert.deepEqual(more('<a href="#more"><svg></svg></a>'), ["link-name"]);
  assert.deepEqual(more('<a href="#more">Read more.</a>'), ["link-name"]);
  assert.deepEqual(more('<a href="#more" aria-label="All plans"><svg></svg></a>'), []);
  assert.deepEqual(more('<input type="email" placeholder="Email">'), ["label"]);
  assert.deepEqual(more('<label for="e">Email</label><input id="e"><label>Name <input></label>'), []);
  assert.deepEqual(more('<p id="more"></p>'), ["duplicate-id"]);
});

test("contrast follows variables in light and dark mode", (t) => {
  const css = (dark: string): string => `:root { --a: #333; --b: #fff } @media (prefers-color-scheme: dark) { :root { --b: ${dark} } } p { color: var(--a); background: var(--b) }`;
  assert.deepEqual(rules(t, style(css("#222"))), ["contrast"]);
  assert.deepEqual(rules(t, style(css("#eee"))), []);
  assert.deepEqual(rules(t, style("p { color: #777; background-color: rgb(255, 255, 255) }")), ["contrast"]);
  assert.deepEqual(rules(t, style("p { color: #fff; background: linear-gradient(red, blue) }")), []);
});

test("motion: reduced motion, scroll timelines only with @supports, no layout changes", (t) => {
  const calm = (css: string): string => `@media (prefers-reduced-motion: no-preference) { ${css} }`;
  assert.deepEqual(rules(t, style(".a { animation: x 1s }")), ["reduced-motion"]);
  assert.deepEqual(rules(t, style(calm(".a { animation: x 1s }"))), []);
  assert.deepEqual(rules(t, style(".a { animation: x 1s } @media (prefers-reduced-motion: reduce) { * { animation: none } }")), []);
  assert.deepEqual(rules(t, style(".a { animation: x 1s } @media (prefers-reduced-motion: reduce) { .b { animation: none } }")), ["reduced-motion"]);
  assert.deepEqual(rules(t, style("html { scroll-behavior: smooth }")), ["reduced-motion"]);
  const timeline = ".a { animation: x linear; animation-timeline: view() }";
  assert.deepEqual(rules(t, style(calm(timeline))), ["scroll-timeline"]);
  assert.deepEqual(rules(t, style(calm(`@supports (animation-timeline: view()) { ${timeline} }`))), []);
  assert.deepEqual(rules(t, style("@keyframes x { to { width: 9px } }")), ["slow-animation"]);
});

test("calls to action: one per section, one at the top, and links that go somewhere", (t) => {
  assert.deepEqual(rules(t, { ' data-cta="primary"': "" }), ["cta-missing"]);
  assert.deepEqual(rules(t, { "<!--HERO-->": '<a class="btn btn-primary" href="#more">Buy it</a>' }), ["cta-many"]);
  assert.deepEqual(rules(t, { "<!--MORE-->": '<button data-cta="primary">Submit</button>' }), ["cta-text"]);
  for (const url of ["#", "", "#nowhere", "javascript:void(0)", "no.html", "../"]) {
    const found = rules(t, { "<!--MORE-->": `<a href="${url}">Plans</a>` });
    assert.deepEqual(found, url === "../" ? [] : ["dead-link"], url);
  }
  assert.deepEqual(rules(t, { "<!--MORE-->": '<a href="docs/">Docs</a><a href="a%20b.html#x">B</a>' }, { "docs/index.html": GOOD, "a b.html": GOOD }), []);
});

test("placeholders are named once, and quotes need a source", (t) => {
  const folder = site(t, { "index.html": GOOD.replace("<!--MORE-->", "<p>[[A price]]</p>\n<p>[[A price]]</p>") });
  const { findings } = checkSite(folder, { budgetKb: 500 });
  assert.deepEqual(findings.map((item) => item.message), ["replace [[A price]], also in line 15"]);
  assert.equal(findings[0]?.line, 14);
  assert.deepEqual(rules(t, { "<!--MORE-->": "<p>Lorem ipsum</p><blockquote>Great!</blockquote>" }), ["placeholder", "quote-source"]);
  assert.deepEqual(rules(t, { "<!--MORE-->": "<figure><blockquote>Q</blockquote><figcaption>Who</figcaption></figure>" }), []);
});

test("check never reads files outside the site's folder", (t) => {
  const outer = site(t, { "secret.css": "p { color: #fff; background: #fff }", "site/index.html": GOOD.replace("<!--HEAD-->", '<link rel="stylesheet" href="../secret.css"><link rel="stylesheet" href="link.css">') });
  symlinkSync(join(outer, "secret.css"), join(outer, "site/link.css"));
  assert.deepEqual(checkSite(join(outer, "site"), { budgetKb: 500 }).findings.map((item) => item.rule), ["missing-file", "missing-file"]);
});

test("broken CSS and HTML do not stop the check, and long inline data does not slow it down", { timeout: 10_000 }, (t) => {
  assert.deepEqual(rules(t, style(`a { background: url(data:,${"x".repeat(2_000_000)}) }`), {}, 5000), []);
  assert.deepEqual(rules(t, style('a { color: "x } } @media { { ; /* open')), []);
  assert.ok(checkSite(site(t, { "index.html": "<p><<b" }), { budgetKb: 500 }).findings.length > 5);
});
