// Reads an HTML file and its local stylesheets into a small model that the checks work on. Nothing is run or fetched.
import { readFileSync } from "node:fs";
import { dirname, relative, sep } from "node:path";
import { type DefaultTreeAdapterMap, parse } from "parse5";
import { parseCss, type Rule } from "./css.ts";
import { fileSize, resolveInside } from "./files.ts";

type Node = DefaultTreeAdapterMap["node"];

export class El {
  readonly children: (El | string)[] = [];
  readonly tag: string;
  readonly attrs: Map<string, string>;
  readonly line: number;
  readonly parent: El | undefined;
  constructor(tag: string, attrs: Map<string, string>, line: number, parent?: El) {
    this.tag = tag;
    this.attrs = attrs;
    this.line = line;
    this.parent = parent;
  }
  get(name: string): string | undefined { return this.attrs.get(name); }
  /** Text that people see, without scripts and styles. */
  get text(): string {
    if (this.tag === "script" || this.tag === "style") return "";
    return this.children.map((child) => (typeof child === "string" ? child : ` ${child.text} `)).join("").replace(/\s+/g, " ").trim();
  }
  /** Text as it is in the file, for <script> and <style>. */
  get raw(): string { return this.children.filter((child) => typeof child === "string").join(""); }
  /** The name that a screen reader says for a link or button. */
  get name(): string {
    const label = this.get("aria-label")?.trim();
    if (label) return label;
    const own = this.children.map((child) => (typeof child === "string" ? child : child.tag === "img" ? child.get("alt") ?? "" : child.name)).join(" ");
    return own.replace(/\s+/g, " ").trim() || this.get("title")?.trim() || "";
  }
  closest(...tags: string[]): El | undefined {
    for (let el: El | undefined = this; el; el = el.parent) if (tags.includes(el.tag)) return el;
    return undefined;
  }
}

export interface Sheet { file: string; rules: Rule[] }
export interface Resource { url: string; el: El; kind: "image" | "style" | "script"; path?: string; bytes: number }

export interface Page {
  /** File name as shown in findings. */
  file: string;
  root: string;
  bytes: number;
  els: El[];
  sheets: Sheet[];
  resources: Resource[];
  /** Finds a local link target, relative to this page. */
  locate(url: string): string | undefined;
}

/** True for a URL with a scheme or another host. Those are never read. */
export const isExternal = (url: string): boolean => /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url.trim());

export function readPage(path: string, root: string, name: string): Page {
  const html = readFileSync(path, "utf8");
  const els: El[] = [];
  const visit = (node: Node, parent?: El): void => {
    if ("value" in node && node.nodeName === "#text") return void parent?.children.push(node.value);
    if (!("childNodes" in node)) return;
    let el = parent;
    if ("tagName" in node) {
      el = new El(node.tagName, new Map(node.attrs.map((attr) => [attr.name, attr.value])), node.sourceCodeLocation?.startLine ?? 1, parent);
      parent?.children.push(el);
      els.push(el);
    }
    for (const child of node.childNodes) visit(child, el);
  };
  visit(parse(html, { sourceCodeLocationInfo: true }));

  const folder = relative(root, dirname(path)).split(sep).map(encodeURIComponent).join("/");
  const locate = (url: string): string | undefined => {
    const clean = url.trim().replace(/[?#].*$/s, "");
    if (clean.startsWith("/")) return resolveInside(root, clean);
    // Work out "./" and "../" as a browser does. A browser also stops at the top folder.
    return resolveInside(root, new URL(clean, `http://x/${folder}/`.replace(/\/+$/, "/")).pathname);
  };
  const sheets: Sheet[] = [];
  const resources: Resource[] = [];
  for (const el of els) {
    if (el.tag === "style") {
      // Count the lines from the place of the <style> tag.
      sheets.push({ file: name, rules: parseCss(el.raw).map((rule) => ({ ...rule, line: rule.line + el.line - 1 })) });
      continue;
    }
    const style = el.tag === "link" && /\bstylesheet\b/i.test(el.get("rel") ?? "");
    const kind = el.tag === "img" ? "image" : el.tag === "script" ? "script" : style ? "style" : undefined;
    const url = el.get(style ? "href" : "src")?.trim();
    if (!kind || !url) continue;
    const local = isExternal(url) ? undefined : locate(url);
    const bytes = local === undefined ? undefined : fileSize(local);
    resources.push({ url, el, kind, bytes: bytes ?? 0, ...(local !== undefined && bytes !== undefined ? { path: local } : {}) });
    if (style && local !== undefined && bytes !== undefined) sheets.push({ file: relative(root, local).split(sep).join("/"), rules: parseCss(readFileSync(local, "utf8")) });
  }
  return { file: name, root, bytes: Buffer.byteLength(html), els, sheets, resources, locate };
}
