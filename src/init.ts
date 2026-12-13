// Writes a new page from sections. It never replaces a file.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { UsageError } from "./files.ts";
import { DEFAULT_SECTIONS, QUESTIONS, SECTIONS } from "./sections.ts";
import { HERO_SVG, STYLES } from "./template.ts";

const CHARS: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (char) => CHARS[char] ?? char);

export interface InitOptions { name?: string | undefined; url?: string | undefined; sections?: string | undefined }

/** The chosen sections in page order: hero first, the final call to action last. */
export function pickSections(list?: string): string[] {
  const picked = list === undefined ? DEFAULT_SECTIONS : list.split(",").map((name) => name.trim()).filter(Boolean);
  const unknown = picked.find((name) => !Object.hasOwn(SECTIONS, name));
  if (unknown) throw new UsageError(`unknown section "${unknown}". Use: ${Object.keys(SECTIONS).join(", ")}`);
  const middle = [...new Set(picked)].filter((name) => name !== "hero" && name !== "cta");
  return ["hero", ...middle, ...(picked.includes("cta") ? ["cta"] : [])];
}

export function renderIndex(options: InitOptions): string {
  const name = (options.name ?? "[[Product name]]").replace(/\s+/g, " ").trim();
  if (name === "" || name.length > 40) throw new UsageError("--name must have 1 to 40 characters, so that the page title stays short");
  let url: string;
  try {
    const parsed = new URL(options.url ?? "https://example.com/");
    if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("scheme");
    url = parsed.href.replace(/[?#].*$/, "");
  } catch {
    throw new UsageError(`--url must be a full web address like https://example.com/, not "${options.url}"`);
  }
  const names = pickSections(options.sections);
  const ld: object[] = [{ "@type": "Organization", name, url }];
  if (names.includes("faq")) {
    ld.push({ "@type": "FAQPage", mainEntity: QUESTIONS.map((question) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: "[[A direct answer in two or three sentences]]" } })) });
  }
  // "<" must not end the script element early.
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": ld }, null, 2).replace(/</g, "\\u003c");
  const [title, home] = [`${escapeHtml(name)}: [[what it is]]`, escapeHtml(url)];
  const description = "[[What it does, for whom and why it is better, in 50 to 160 characters]]";
  const nav = names.filter((item) => SECTIONS[item]!.nav).map((item) => `        <a href="#${item}">${SECTIONS[item]!.nav}</a>`);
  // The second hero link goes to the first section with an anchor. Without one, there is no second link.
  const next = names.find((item) => SECTIONS[item]!.nav);
  const body = names.map((item) => SECTIONS[item]!.html).join("\n\n").replace(/\n[^\n]*"#NEXT"[^\n]*/, (line) => (next ? line.replace("#NEXT", `#${next}`) : ""));
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${home}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${home}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${home.replace(/\/$/, "")}/[[picture for link previews, 1200 x 630 PNG or JPEG]]">
  <link rel="stylesheet" href="styles.css">
  <script type="application/ld+json">
${json}
  </script>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="wrap">
      <a class="name" href="#top">${escapeHtml(name)}</a>
${nav.length > 0 ? `      <nav aria-label="Main">\n${nav.join("\n")}\n      </nav>\n` : ""}    </div>
  </header>
  <main id="main">
${body}
  </main>
  <footer class="site-footer">
    <div class="wrap">
      <p>${escapeHtml(name)}</p>
      <p class="small">[[Legal name, contact and links to privacy and terms]]</p>
    </div>
  </footer>
</body>
</html>
`;
}

/** Writes the page and returns the file names. If one of them exists, nothing is written. */
export function initSite(folder: string, options: InitOptions): string[] {
  const files: Record<string, string> = { "index.html": renderIndex(options), "styles.css": STYLES, "hero.svg": HERO_SVG };
  const taken = Object.keys(files).filter((name) => existsSync(join(folder, name)));
  if (taken.length > 0) throw new UsageError(`${taken.join(", ")} already in ${folder}. Nothing was written: choose another folder`);
  try {
    mkdirSync(folder, { recursive: true });
    // "wx" fails if somebody made the file in the meantime, also if it is a broken link.
    for (const [name, text] of Object.entries(files)) writeFileSync(join(folder, name), text, { flag: "wx" });
  } catch (error) {
    throw new UsageError(`can't write to ${folder}: ${(error as NodeJS.ErrnoException).code ?? error}`);
  }
  return Object.keys(files);
}
