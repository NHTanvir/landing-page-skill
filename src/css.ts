// A small CSS reader: rules with their declarations, the at-rules around them and the line. Plus colour math.

export interface Rule { selector: string; at: string[]; decls: Map<string, string>; line: number }

interface Block { selector: string; at: string[]; decls: Map<string, string>; line: number }

/** Reads CSS into a flat list. Nested rules get the selector of their parent in front. Broken CSS never throws. */
export function parseCss(source: string): Rule[] {
  const css = source.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, (comment) => comment.replace(/[^\n]/g, " "));
  const rules: Rule[] = [];
  const stack: Block[] = [{ selector: "", at: [], decls: new Map(), line: 1 }];
  let text = "";
  let line = 1;
  let start = 1;
  let quote = "";
  let parens = 0;
  const declare = (): void => {
    const colon = text.indexOf(":");
    const block = stack.at(-1)!;
    if (text.trim().startsWith("@")) rules.push({ selector: text.trim(), at: block.at, decls: new Map(), line: start });
    else if (colon > 0) {
      const name = text.slice(0, colon).trim();
      block.decls.set(name.startsWith("--") ? name : name.toLowerCase(), text.slice(colon + 1).replace(/!\s*important\s*$/i, "").trim());
    }
    text = "";
  };
  for (let i = 0; i < css.length; i += 1) {
    const char = css[i]!;
    if (char === "\n") line += 1;
    if (quote) {
      if (char === "\\") text += char + (css[(i += 1)] ?? "");
      else {
        if (char === quote) quote = "";
        text += char;
      }
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      if (text === "") start = line;
    }
    if (char === "(") parens += 1;
    if (char === ")") parens = Math.max(0, parens - 1);
    if (char === "{" && parens === 0) {
      const head = text.trim().replace(/\s+/g, " ");
      const parent = stack.at(-1)!;
      const group = /^@(media|supports|layer|container|scope|starting-style|(-\w+-)?keyframes)\b/i.test(head);
      const selector = group ? parent.selector : `${parent.selector} ${head}`.trim();
      const block = { selector, at: group ? [...parent.at, head] : parent.at, decls: new Map<string, string>(), line: start };
      rules.push(block);
      stack.push(block);
      text = "";
    } else if (char === "}" && parens === 0) {
      declare();
      if (stack.length > 1) stack.pop();
    } else if (char === ";" && parens === 0) declare();
    else {
      if (text === "" && /\s/.test(char)) continue;
      if (text === "") start = line;
      text += char;
    }
  }
  return rules.filter((rule) => rule.decls.size > 0 || rule.selector.startsWith("@import"));
}

type Rgb = [number, number, number];

function toRgb(value: string): Rgb | undefined {
  const text = ({ white: "#ffffff", black: "#000000" } as Record<string, string>)[value.toLowerCase()] ?? value;
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text)?.[1];
  if (hex) {
    const long = hex.length === 3 ? hex.replace(/./g, "$&$&") : hex;
    return [0, 2, 4].map((at) => Number.parseInt(long.slice(at, at + 2), 16)) as Rgb;
  }
  const rgb = /^rgb\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*\)$/i.exec(text);
  return rgb ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : undefined;
}

/** Replaces var(--x) and reads the colour. Returns undefined for gradients, transparency and unknown values. */
export function color(value: string, vars: Map<string, string>): Rgb | undefined {
  let text = value.trim();
  for (let depth = 0; depth < 10 && text.includes("var("); depth += 1) {
    text = text.replace(/var\(\s*(--[\w-]+)\s*(?:,([^()]*))?\)/g, (_, name, fallback) => vars.get(name) ?? fallback ?? "?").trim();
  }
  return toRgb(text);
}

const luminance = (rgb: Rgb): number => {
  const [r = 0, g = 0, b = 0] = rgb.map((value) => value / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG contrast ratio, from 1 to 21. */
export function contrast(a: Rgb, b: Rgb): number {
  const [light = 0, dark = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}
