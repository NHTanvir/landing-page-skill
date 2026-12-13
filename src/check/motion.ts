// Motion must be optional: for people who turned it off, and for browsers without scroll timelines.
import type { Rule } from "../css.ts";
import type { Check } from "./types.ts";

const LAYOUT = /^(width|height|top|right|bottom|left|margin|padding|font-size|max-height)(-|$)/;
const has = (rule: Rule, pattern: RegExp): boolean => rule.at.some((at) => pattern.test(at));
const moves = (rule: Rule): string | undefined => {
  const value = rule.decls.get("animation-name") ?? rule.decls.get("animation");
  return value !== undefined && !/^(none|initial|unset|inherit)\b/i.test(value) ? value : undefined;
};

export const motion: Check = (page, add) => {
  const rules = page.sheets.flatMap(({ file, rules: list }) => list.map((rule) => ({ file, rule })));
  // Rules that stop animations when the system asks for less motion.
  const stops = rules.map(({ rule }) => rule).filter((rule) => has(rule, /prefers-reduced-motion:\s*reduce|\(prefers-reduced-motion\)/i)
    && [...rule.decls.keys()].some((name) => name === "animation" || name === "animation-name" || name === "animation-duration"));
  const stopped = (rule: Rule): boolean => stops.some((stop) => stop.selector.split(",").some((part) => part.trim() === "*" || part.trim() === rule.selector));

  for (const { file, rule } of rules) {
    const frames = has(rule, /^@(-\w+-)?keyframes\b/i);
    if (!frames && moves(rule) !== undefined && !has(rule, /prefers-reduced-motion:\s*no-preference/i) && !stopped(rule)) {
      add("reduced-motion", rule.line, `${rule.selector} is animated for everybody. Put it inside @media (prefers-reduced-motion: no-preference)`, file);
    }
    if (rule.decls.get("scroll-behavior") === "smooth" && !has(rule, /prefers-reduced-motion:\s*no-preference/i)) {
      add("reduced-motion", rule.line, `${rule.selector} scrolls smoothly for everybody. Put it inside @media (prefers-reduced-motion: no-preference)`, file);
    }
    if (rule.decls.has("animation-timeline") && !has(rule, /^@supports\s+(?!not\b).*animation-timeline/i)) {
      add("scroll-timeline", rule.line, `${rule.selector} uses animation-timeline outside @supports (animation-timeline: view()). Other browsers would play it once at the start`, file);
    }
    const heavy = frames ? [...rule.decls.keys()].filter((name) => LAYOUT.test(name)) : [];
    if (heavy.length > 0) add("slow-animation", rule.line, `keyframes change ${heavy.join(", ")}, which moves the layout. Use transform and opacity`, file);
  }
};
