// The way to the next step: one clear primary action per section, and links that go somewhere.
import { type El, isExternal } from "../page.ts";
import { heroOf, linkExists } from "./perf.ts";
import { type Check, short } from "./types.ts";

const VAGUE = new Set(["submit", "click here", "go", "ok", "send", "button"]);

/** A primary call to action has data-cta="primary" or a class like btn-primary. */
const isPrimary = (el: El): boolean =>
  (el.tag === "a" || el.tag === "button") && (el.get("data-cta") === "primary" || /(^|\s)(btn|button|cta)-+primary(\s|$)/i.test(el.get("class") ?? ""));

export const cta: Check = (page, add) => {
  const primary = page.els.filter(isPrimary);
  const hero = heroOf(page.els);
  const places = new Map<El | undefined, El[]>();
  for (const el of primary) {
    const place = el.closest("section", "header", "footer", "main");
    places.set(place, [...(places.get(place) ?? []), el]);
    if (VAGUE.has(el.name.toLowerCase())) add("cta-text", el.line, `"${el.name}" doesn't say what happens. Start with a verb, like "Start a free trial"`);
  }
  if (primary.length === 0) add("cta-missing", 1, 'the page has no primary call to action. Mark it with data-cta="primary"');
  else if (hero && !places.has(hero)) add("cta-missing", hero.line, "the top section has no primary call to action");
  for (const list of places.values()) if (list.length > 1) add("cta-many", list[1]!.line, `this section has ${list.length} primary calls to action. Keep one and make the others secondary`);

  const ids = new Set(page.els.flatMap((el) => [el.get("id"), el.tag === "a" ? el.get("name") : undefined]));
  for (const el of page.els.filter((item) => item.tag === "a" && item.attrs.has("href"))) {
    const url = el.get("href")!.trim();
    const name = short(el.name || "a link", 40);
    if (url.includes("[[")) continue; // reported as a placeholder
    if (url === "" || url === "#" || /^javascript:/i.test(url)) add("dead-link", el.line, `"${name}" goes nowhere: href="${short(url)}"`);
    else if (url.startsWith("#")) {
      let id = url.slice(1);
      try { id = decodeURIComponent(id); } catch { /* keep it as it is */ }
      if (id !== "top" && !ids.has(id)) add("dead-link", el.line, `"${name}" goes to ${short(url)}, but nothing on the page has that id`);
    } else if (!isExternal(url) && !linkExists(url, page.locate)) add("dead-link", el.line, `"${name}" goes to ${short(url)}, which does not exist`);
  }
};
