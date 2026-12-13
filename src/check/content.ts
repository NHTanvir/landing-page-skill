// Text that is not ready to publish: placeholders from `init`, and quotes without a source.
import { type Check, short } from "./types.ts";

const PLACEHOLDER = /\[\[[^\]]*\]\]|\blorem ipsum\b|https?:\/\/(?:www\.)?example\.(?:com|org|net)\b[^\s"'<[]*/gi;

export const content: Check = (page, add) => {
  // The same placeholder can be in the title, the meta tags and the JSON-LD. Report it once, with its first line.
  const places = new Map<string, number[]>();
  for (const el of page.els) {
    const texts = el.children.filter((child) => typeof child === "string");
    if (el.tag === "style" || (el.tag === "script" && el.get("type")?.toLowerCase() !== "application/ld+json")) texts.length = 0;
    const found = new Set([...texts, ...el.attrs.values()].flatMap((text) => text.match(PLACEHOLDER) ?? []));
    for (const text of found) places.set(text, [...(places.get(text) ?? []), el.line]);
  }
  for (const [text, lines] of places) add("placeholder", lines[0]!, `replace ${short(text, 90)}${lines.length > 1 ? `, also in line ${[...new Set(lines.slice(1))].join(", ")}` : ""}`);
  for (const el of page.els.filter((item) => item.tag === "blockquote")) {
    const place = el.closest("figure") ?? el;
    const inside = (parent: typeof el): boolean => parent.children.some((child) => typeof child !== "string" && (child.tag === "cite" || child.tag === "figcaption" || inside(child)));
    if (!el.get("cite") && !inside(place)) add("quote-source", el.line, "this quote has no source. Add <cite> or <figcaption> with the real name");
  }
};
