import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { TestContext } from "node:test";
import { checkSite } from "../src/check.ts";

export const root = join(import.meta.dirname, "..");

/** A temporary folder with the given files. It is removed after the test. */
export function site(t: TestContext, files: Record<string, string | Buffer> = {}): string {
  const folder = mkdtempSync(join(tmpdir(), "landing-page-test-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(folder, name)), { recursive: true });
    writeFileSync(join(folder, name), text);
  }
  return folder;
}

export const GOOD = `<!doctype html>
<html lang="en"><head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>A good small page</title>
<meta name="description" content="A page that has everything the checks look for, in one short sentence.">
<link rel="canonical" href="https://site.test/">
<meta property="og:title" content="A good small page">
<meta property="og:description" content="Everything is here.">
<meta property="og:image" content="https://site.test/og.png">
<!--HEAD-->
</head><body>
<main>
<section><h1>Hello</h1><!--HERO--><a data-cta="primary" href="#more">Start now</a></section>
<section id="more"><h2>More</h2><!--MORE--></section>
</main>
</body></html>`;

/** The rules that fire on the good page after a change. No change gives none. */
export function rules(t: TestContext, change: Record<string, string> = {}, files: Record<string, string | Buffer> = {}, budgetKb = 500): string[] {
  let html = GOOD;
  for (const [from, to] of Object.entries(change)) {
    if (!html.includes(from)) throw new Error(`"${from}" is not in the page`);
    html = html.replace(from, () => to);
  }
  return checkSite(site(t, { "index.html": html, ...files }), { budgetKb }).findings.map((item) => item.rule);
}

export function cli(args: string[], cwd: string): { code: number | null; out: string; err: string } {
  const run = spawnSync(process.execPath, [join(root, "src/cli.ts"), ...args], { cwd, encoding: "utf8" });
  return { code: run.status, out: run.stdout, err: run.stderr };
}
