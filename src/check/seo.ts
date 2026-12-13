// What search engines and link previews read.
import { type Check, short } from "./types.ts";

const absolute = (url: string | undefined): boolean => /^https?:\/\/[^/\s]+/i.test(url ?? "");

/** All objects of a JSON-LD block, also the ones in arrays and @graph. */
function objects(data: unknown): Record<string, unknown>[] {
  if (Array.isArray(data)) return data.flatMap(objects);
  if (data === null || typeof data !== "object") return [];
  const item = data as Record<string, unknown>;
  return "@graph" in item ? objects(item["@graph"]) : [item];
}

export const seo: Check = (page, add) => {
  const metas = page.els.filter((el) => el.tag === "meta");
  const meta = (name: string) => metas.find((el) => (el.get("name") ?? el.get("property"))?.toLowerCase() === name);

  const title = page.els.find((el) => el.tag === "title" && el.parent?.tag === "head");
  const words = title?.text ?? "";
  if (!words) add("title", title?.line ?? 1, "the page has no <title>");
  else if (words.length < 10 || words.length > 60) add("title", title!.line, `the title has ${words.length} characters, aim for 10 to 60 so that results show all of it`);

  const description = meta("description");
  const summary = description?.get("content")?.trim() ?? "";
  if (!summary) add("description", description?.line ?? 1, 'the page has no <meta name="description">');
  else if (summary.length < 50 || summary.length > 160) add("description", description!.line, `the description has ${summary.length} characters, aim for 50 to 160`);

  const h1 = page.els.filter((el) => el.tag === "h1");
  if (h1.length !== 1) add("h1", h1[1]?.line ?? 1, `the page has ${h1.length} h1 headings, it needs exactly one`);

  const canonical = page.els.find((el) => el.tag === "link" && /\bcanonical\b/i.test(el.get("rel") ?? ""));
  if (!absolute(canonical?.get("href"))) add("canonical", canonical?.line ?? 1, 'the page needs <link rel="canonical"> with a full URL');
  for (const name of ["og:title", "og:description", "og:image"]) {
    const tag = meta(name);
    const value = tag?.get("content")?.trim();
    if (!value) add("open-graph", tag?.line ?? 1, `${name} is missing, link previews use it`);
    else if (name === "og:image" && !absolute(value)) add("open-graph", tag!.line, "og:image needs a full URL");
  }
  const robots = meta("robots");
  if (/\bnoindex\b/i.test(robots?.get("content") ?? "")) add("noindex", robots!.line, "noindex keeps this page out of search results");

  const visible = page.els.find((el) => el.tag === "body")?.text ?? "";
  for (const el of page.els.filter((item) => item.tag === "script" && item.get("type")?.toLowerCase() === "application/ld+json")) {
    let data: unknown;
    try {
      data = JSON.parse(el.raw);
    } catch {
      add("json-ld", el.line, "this JSON-LD is not valid JSON");
      continue;
    }
    if (!JSON.stringify(data).includes("schema.org")) add("json-ld", el.line, 'this JSON-LD has no "@context": "https://schema.org"');
    const items = objects(data);
    if (items.length === 0 || items.some((item) => !item["@type"])) add("json-ld", el.line, "this JSON-LD has an object without @type");
    for (const item of items.filter((entry) => entry["@type"] === "FAQPage")) {
      for (const question of objects(item.mainEntity)) {
        const name = String(question.name ?? "").replace(/\s+/g, " ").trim();
        if (!visible.includes(name)) add("json-ld", el.line, `the FAQ question "${short(name)}" is in the JSON-LD but not on the page`);
      }
    }
  }
};
