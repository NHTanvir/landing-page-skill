// Runs all checks on one HTML file, or on every HTML file of a folder.
import { readdirSync, realpathSync, statSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { a11y } from "./check/a11y.ts";
import { content } from "./check/content.ts";
import { cta } from "./check/cta.ts";
import { motion } from "./check/motion.ts";
import { perf } from "./check/perf.ts";
import { seo } from "./check/seo.ts";
import type { Finding, Options } from "./check/types.ts";
import { UsageError } from "./files.ts";
import { readPage } from "./page.ts";

const CHECKS = [content, cta, seo, a11y, perf, motion];

/** HTML files below a folder, without dotfiles, node_modules and links. */
function htmlFiles(folder: string, prefix = ""): string[] {
  return readdirSync(join(folder, prefix), { withFileTypes: true }).filter((entry) => !entry.name.startsWith(".") && entry.name !== "node_modules").flatMap((entry) => {
    const name = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return htmlFiles(folder, name);
    return entry.isFile() && /\.html?$/i.test(entry.name) ? [name] : [];
  }).sort();
}

export function checkSite(path: string, options: Options): { pages: number; findings: Finding[] } {
  let target: string;
  try {
    target = realpathSync(path);
  } catch {
    throw new UsageError(`${path} does not exist`);
  }
  const folder = statSync(target).isDirectory();
  const root = folder ? target : dirname(target);
  const files = folder ? htmlFiles(root) : [basename(target)];
  if (files.length === 0) throw new UsageError(`${path} has no .html file`);
  const findings: Finding[] = [];
  for (const file of files) {
    const page = readPage(join(root, file), root, file);
    for (const check of CHECKS) check(page, (rule, line, message, where = file) => findings.push({ rule, file: where, line, message }), options);
  }
  // Pages that share a stylesheet would report the same line again.
  const unique = new Map(findings.map((item) => [JSON.stringify(item), item]));
  return { pages: files.length, findings: [...unique.values()] };
}
