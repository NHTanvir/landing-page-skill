import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { checkSite } from "../src/check.ts";
import { SECTIONS } from "../src/sections.ts";
import { cli, root, site } from "./helpers.ts";

const NAMES = Object.keys(SECTIONS);

test("what init writes has only placeholder findings, for every choice of sections", (t) => {
  const folder = site(t);
  for (const sections of [undefined, NAMES.join(","), ...NAMES]) {
    const target = `site-${sections ?? "default"}`;
    const run = cli(["init", target, "--name", "Tea & <Co>", ...(sections ? ["--sections", sections] : [])], folder);
    assert.equal(run.code, 0, run.err);
    const found = checkSite(join(folder, target), { budgetKb: 500 }).findings;
    assert.deepEqual(found.filter((item) => item.rule !== "placeholder"), [], target);
    assert.ok(found.length > 5);
    assert.match(readFileSync(join(folder, target, "index.html"), "utf8"), /<title>Tea &amp; &lt;Co&gt;: \[\[what it is\]\]<\/title>/);
  }
});

test("a page with every placeholder replaced passes the check", (t) => {
  const folder = site(t);
  cli(["init", "s", "--name", "Tea", "--url", "https://site.test/tea", "--sections", NAMES.join(",")], folder);
  const path = join(folder, "s/index.html");
  const words = "Some true words that are about as long as a real sentence";
  const html = readFileSync(path, "utf8").replace(/\[\[(URL|picture)[^\]]*\]\]/g, "https://site.test/x").replace("[[what it is]]", "leaf tea").replace(/\[\[[^\]]*\]\]/g, words);
  writeFileSync(path, html);
  assert.deepEqual(cli(["check", "s"], folder), { code: 0, out: "0 findings in 1 page\n", err: "" });
});

test("the name can't break out of the HTML or the JSON-LD", (t) => {
  const folder = site(t);
  cli(["init", "s", "--name", "</script><b onload='x'>"], folder);
  const html = readFileSync(join(folder, "s/index.html"), "utf8");
  assert.equal(html.match(/<\/script>/g)?.length, 1);
  assert.doesNotMatch(html, /<b /);
});

test("the templates use no JavaScript, and no number or name that could pass for a fact", () => {
  const html = Object.values(SECTIONS).map((section) => section.html).join("\n");
  const left = html.replace(/\[\[[^\]]*\]\]/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  assert.equal(left, "Questions");
  assert.doesNotMatch(html, /<script|\son\w+=/);
});

test("init never replaces a file and then writes nothing at all", (t) => {
  const folder = site(t, { "s/styles.css": "mine" });
  const run = cli(["init", "s"], folder);
  assert.equal(run.code, 2);
  assert.match(run.err, /styles\.css already in s\. Nothing was written/);
  assert.deepEqual(readdirSync(join(folder, "s")), ["styles.css"]);
  assert.equal(readFileSync(join(folder, "s/styles.css"), "utf8"), "mine");
  const other = site(t);
  symlinkSync(join(other, "new.html"), join(other, "index.html"));
  assert.equal(cli(["init", "."], other).code, 2);
  assert.ok(!existsSync(join(other, "new.html")), "a broken link is not followed");
});

test("check prints file, line and rule, or JSON, and exits with 1", (t) => {
  const folder = site(t, { "s/index.html": "<html lang=en><title>Hi</title>" });
  const run = cli(["check", "s"], folder);
  assert.equal(run.code, 1);
  assert.match(run.out, /^index\.html:1: title: the title has 2 characters/m);
  assert.ok(JSON.parse(cli(["check", "s/index.html", "--json"], folder).out).some((item: { rule: string }) => item.rule === "title"));
});

test("wrong use exits with 2 and a short message", (t) => {
  const folder = site(t, { "empty/a.txt": "" });
  const cases: [string[], RegExp][] = [[[], /Exit codes/], [["chek"], /unknown command/], [["check"], /which file or folder/], [["check", "no"], /no does not exist/], [["check", "empty"], /no \.html file/],
    [["check", "empty", "--budget", "-1"], /budget/], [["init", "s", "--sections", "hero,team"], /unknown section "team"/], [["init", "s", "--url", "javascript:1"], /--url must be/],
    [["init", "s", "--name", "x".repeat(41)], /--name/], [["serve", "no"], /no does not exist/], [["serve", "empty/a.txt"], /not a folder/], [["check", "empty", "--fast"], /--fast/]];
  for (const [args, message] of cases) {
    const run = cli(args, folder);
    assert.equal(run.code, 2, args.join(" "));
    assert.match(run.err, message);
    assert.doesNotMatch(run.err, /\n\s+at /);
  }
});

test("the copied skill folder works alone, without node_modules", (t) => {
  const folder = site(t);
  cpSync(join(root, "skills/landing-page"), join(folder, "skill"), { recursive: true });
  const run = (args: string[]): number | null => spawnSync(process.execPath, [join(folder, "skill/scripts/landing-page.mjs"), ...args], { cwd: folder }).status;
  assert.equal(run(["init", "s"]), 0);
  assert.equal(run(["check", "s"]), 1);
  const licenses = readFileSync(join(folder, "skill/THIRD_PARTY_LICENSES.md"), "utf8");
  for (const text of ["## parse5 ", "## entities ", "Permission is hereby granted", "Redistribution and use"]) assert.ok(licenses.includes(text), text);
});
