// What makes a page slow or makes it jump while it loads.
import { resolveInside } from "../files.ts";
import { type El, isExternal } from "../page.ts";
import { type Check, short } from "./types.ts";

const IMAGE_KB = 200;

/** The part of the page with the h1: its section, or its header. */
export const heroOf = (els: El[]): El | undefined => els.find((el) => el.tag === "h1")?.closest("section", "header");

const within = (el: El, parent: El | undefined): boolean => {
  for (let at: El | undefined = el; at; at = at.parent) if (at === parent) return true;
  return false;
};

export const perf: Check = (page, add, { budgetKb }) => {
  const seen = new Map(page.resources.filter((item) => item.path).map((item) => [item.path, item.bytes]));
  const total = [...seen.values()].reduce((sum, bytes) => sum + bytes, page.bytes);
  if (total > budgetKb * 1024) add("page-weight", 1, `the page and its local files are ${Math.round(total / 1024)} KB, the budget is ${budgetKb} KB`);

  for (const item of page.resources) {
    if (item.path || isExternal(item.url) || item.url.includes("[[")) continue;
    const found = !item.url.startsWith("data:") && page.locate(item.url);
    add("missing-file", item.el.line, `"${short(item.url)}" ${found ? "is not a file" : "does not exist, or is outside the site's folder"}`);
  }

  const hero = heroOf(page.els);
  const images = page.els.filter((el) => el.tag === "img");
  const heroImage = hero && images.find((el) => within(el, hero));
  for (const el of images) {
    const name = short(el.get("src") ?? "image");
    const lazy = el.get("loading")?.toLowerCase() === "lazy";
    if (!/^\d+$/.test(el.get("width") ?? "") || !/^\d+$/.test(el.get("height") ?? "")) add("image-size", el.line, `${name} needs width and height in pixels, or the page jumps when it loads`);
    if (el === heroImage) {
      if (lazy) add("hero-image", el.line, `${name} is at the top of the page, remove loading="lazy"`);
      else if (el.get("fetchpriority")?.toLowerCase() !== "high") add("hero-image", el.line, `${name} is the first image at the top, add fetchpriority="high"`);
    } else if (hero && !lazy && !within(el, hero) && !el.closest("header", "nav") && page.els.indexOf(el) > page.els.indexOf(hero)) {
      add("image-lazy", el.line, `${name} is further down, add loading="lazy"`);
    }
  }
  for (const { path, bytes, kind, el, url } of page.resources) {
    if (path && kind === "image" && bytes > IMAGE_KB * 1024) add("image-weight", el.line, `${short(url)} is ${Math.round(bytes / 1024)} KB. Resize it or use WebP or AVIF, the limit is ${IMAGE_KB} KB`);
  }

  const head = page.els.find((el) => el.tag === "head");
  for (const el of page.els) {
    const type = (el.get("type") ?? "").toLowerCase();
    const runs = type === "" || type === "text/javascript";
    if (el.tag === "script" && runs && el.get("src") && within(el, head) && !el.attrs.has("defer") && !el.attrs.has("async")) add("render-blocking", el.line, `${short(el.get("src")!)} stops the page from showing, add defer`);
    if (el.tag === "link" && /\bstylesheet\b/i.test(el.get("rel") ?? "") && isExternal(el.get("href") ?? "")) add("render-blocking", el.line, `the stylesheet ${short(el.get("href")!)} comes from another host. Keep styles and fonts on the site`);
  }
  const families = new Set<string>();
  for (const { file, rules } of page.sheets) {
    for (const rule of rules) {
      if (/^@import\b/i.test(rule.selector)) add("render-blocking", rule.line, "@import loads styles one after the other. Link the file or merge it", file);
      if (!rule.selector.toLowerCase().endsWith("@font-face")) continue;
      families.add((rule.decls.get("font-family") ?? "").replace(/["']/g, "").toLowerCase());
      if (!rule.decls.has("font-display")) add("fonts", rule.line, "@font-face without font-display can hide text while it loads. Add font-display: swap", file);
    }
  }
  if (families.size > 2) add("fonts", 1, `${families.size} web font families, use at most 2`);
};

/** True if the link points to a page or file that exists. */
export const linkExists = (url: string, locate: (url: string) => string | undefined): boolean => {
  const target = locate(url);
  return target !== undefined && (!url.trim().replace(/[?#].*$/s, "").endsWith("/") || resolveInside(target, "index.html") !== undefined);
};
