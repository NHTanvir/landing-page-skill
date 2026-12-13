// The recipes in motion.md are copied by hand or by an agent, so they must be right as they are.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { STYLES } from "../src/template.ts";
import { root, rules } from "./helpers.ts";

const guide = readFileSync(join(root, "skills/landing-page/reference/motion.md"), "utf8");
const recipes = [...guide.matchAll(/^## \d\. ([^:\n]+):[\s\S]*?```css\n([\s\S]*?)```/gm)].map(([, name = "", css = ""]) => ({ name, css }));
const tokens = ":root { --page: #fff; --text: #111; --line: #ccc; --accent: #00f }";

test("there are six motion recipes, and each one passes the check", (t) => {
  assert.deepEqual(recipes.map((recipe) => recipe.name), ["Reveal", "Stagger", "Progress", "Grow", "Drift", "Header line"]);
  for (const { name, css } of recipes) {
    assert.match(css, /animation-timeline: (view|scroll)\(\)/, name);
    assert.deepEqual(rules(t, { "<!--HEAD-->": `<style>${tokens} ${css}</style>` }), [], name);
    // overflow: hidden makes a box that can scroll, and view() would follow that box instead of the page.
    assert.doesNotMatch(css, /overflow: hidden/, name);
  }
});

test("init writes the first recipe, and the slides example has all the others", () => {
  const rule = (css: string): string => /^ +\.reveal \{.+$/m.exec(css)?.[0] ?? "missing";
  assert.equal(rule(STYLES), rule(recipes[0]!.css));
  const styles = readFileSync(join(root, "examples/slides/styles.css"), "utf8");
  const html = readFileSync(join(root, "examples/slides/index.html"), "utf8");
  for (const { name, css } of recipes.slice(1)) assert.ok(styles.includes(css), name);
  for (const name of ["reveal", "stagger", "progress", "grow", "drift", "stuck"]) assert.match(html, new RegExp(`class="([^"]* )?${name}"`), name);
});
