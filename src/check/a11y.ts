// What keeps people out who use a screen reader, a keyboard, zoom or tired eyes.
import { color, contrast, type Rule } from "../css.ts";
import { type Check, short } from "./types.ts";

const VAGUE = new Set(["click here", "here", "read more", "learn more", "more", "link", "this"]);
const NO_LABEL = new Set(["hidden", "submit", "button", "reset", "image"]);
const isRoot = (rule: Rule): boolean => /(^|,)\s*(:root|html)\s*(,|$)/i.test(rule.selector);
const scheme = (rule: Rule): string => /prefers-color-scheme:\s*(dark|light)/i.exec(rule.at.join(" "))?.[1]?.toLowerCase() ?? "";

export const a11y: Check = (page, add) => {
  const all = (...tags: string[]) => page.els.filter((el) => tags.includes(el.tag));

  if (!all("html")[0]?.get("lang")?.trim()) add("lang", 1, '<html> needs a language, for example lang="en"');
  const mains = all("main");
  if (mains.length !== 1) add("landmark", mains[1]?.line ?? 1, `the page has ${mains.length} <main> elements, it needs exactly one`);
  const viewport = all("meta").find((el) => el.get("name")?.toLowerCase() === "viewport");
  const zoom = viewport?.get("content") ?? "";
  if (!viewport) add("viewport", 1, 'the page needs <meta name="viewport" content="width=device-width, initial-scale=1">');
  else if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0*)?\s*(,|$)/i.test(zoom)) add("viewport", viewport.line, "this viewport stops people from zooming in");

  for (const el of all("img")) if (!el.attrs.has("alt")) add("alt", el.line, `${short(el.get("src") ?? "an image")} has no alt. Describe it, or write alt="" if it is only decoration`);
  let level = 0;
  for (const el of all("h1", "h2", "h3", "h4", "h5", "h6")) {
    const next = Number(el.tag[1]);
    if (next > level + 1 && level > 0) add("heading-order", el.line, `h${level} is followed by h${next}: "${short(el.text, 40)}"`);
    level = next;
  }
  for (const el of all("a", "button")) {
    if (el.tag === "a" && !el.attrs.has("href")) continue;
    const name = el.name;
    if (!name) add("link-name", el.line, `this ${el.tag === "a" ? "link" : "button"} has no text and no aria-label`);
    else if (el.tag === "a" && VAGUE.has(name.toLowerCase().replace(/[^\p{L} ]/gu, "").trim())) add("link-name", el.line, `"${name}" doesn't say where the link goes`);
  }
  const labels = new Set(all("label").map((el) => el.get("for")));
  for (const el of all("input", "select", "textarea")) {
    if (NO_LABEL.has(el.get("type")?.toLowerCase() ?? "")) continue;
    const id = el.get("id");
    if (!(id && labels.has(id)) && !el.closest("label") && !el.get("aria-label")?.trim() && !el.get("aria-labelledby")) add("label", el.line, `this ${el.tag} has no <label>. A placeholder is not a label`);
  }
  const ids = new Set<string>();
  for (const el of page.els) {
    const id = el.get("id");
    if (id && ids.has(id)) add("duplicate-id", el.line, `id="${short(id)}" is used twice`);
    if (id) ids.add(id);
  }

  // Colours: every rule that sets text and background, once per colour scheme.
  const rules = page.sheets.flatMap(({ file, rules: list }) => list.map((rule) => ({ file, rule })));
  const light = new Map<string, string>();
  for (const { rule } of rules) if (isRoot(rule) && scheme(rule) !== "dark") for (const [name, value] of rule.decls) light.set(name, value);
  const dark = new Map(light);
  for (const { rule } of rules) if (isRoot(rule) && scheme(rule) === "dark") for (const [name, value] of rule.decls) dark.set(name, value);
  const hasDark = rules.some(({ rule }) => scheme(rule) === "dark");
  for (const { file, rule } of rules) {
    const front = rule.decls.get("color");
    const back = rule.decls.get("background-color") ?? rule.decls.get("background");
    if (!front || !back) continue;
    for (const [name, vars] of hasDark ? [["light", light], ["dark", dark]] as const : [["", light]] as const) {
      if (scheme(rule) && scheme(rule) !== name) continue;
      const [a, b] = [color(front, vars), color(back, vars)];
      const ratio = a && b ? contrast(a, b) : 21;
      if (ratio < 4.5) add("contrast", rule.line, `${short(rule.selector, 40)} has a contrast of ${ratio.toFixed(1)}:1${name ? ` in ${name} mode` : ""}, text needs 4.5:1`, file);
    }
  }
};
