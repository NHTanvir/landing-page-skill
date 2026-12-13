#!/usr/bin/env node
import { parseArgs } from "node:util";
import { checkSite } from "./check.ts";
import { UsageError } from "./files.ts";
import { initSite } from "./init.ts";
import { DEFAULT_SECTIONS, SECTIONS } from "./sections.ts";
import { startServer } from "./serve.ts";

const VERSION = "0.1.0";
const HELP = `landing-page ${VERSION}: scaffold and check fast, accessible landing pages

  landing-page init FOLDER [--name TEXT] [--url URL] [--sections a,b]   write index.html, styles.css and hero.svg
  landing-page check PATH [--json] [--budget 500]                       check an HTML file or a folder
  landing-page serve FOLDER [--port 4174]                               serve a folder on 127.0.0.1
  landing-page sections                                                 list the sections for init

Exit codes: 0 fine, 1 findings, 2 wrong use or unreadable input`;

function whole(value: string | undefined, fallback: number, name: string, max: number): number {
  const number = value === undefined ? fallback : /^\d+$/.test(value) ? Number(value) : Number.NaN;
  if (!(number >= 0 && number <= max)) throw new UsageError(`${name} must be a number from 0 to ${max}, not "${value}"`);
  return number;
}

async function main(argv: string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: argv, allowPositionals: true,
    options: {
      name: { type: "string" }, url: { type: "string" }, sections: { type: "string" }, budget: { type: "string" }, port: { type: "string" },
      json: { type: "boolean" }, help: { type: "boolean", short: "h" }, version: { type: "boolean", short: "v" },
    },
  });
  const [command, path, extra] = positionals;
  if (values.version) return console.log(VERSION), 0;
  if (values.help || command === "help") return console.log(HELP), 0;
  if (extra) throw new UsageError(`unexpected argument "${extra}"`);
  if (command && ["init", "check", "serve"].includes(command) && !path) throw new UsageError(`which ${command === "check" ? "file or folder" : "folder"}? For example: landing-page ${command} site`);

  switch (command) {
    case "init": {
      const files = initSite(path!, values);
      console.log(`Wrote ${files.join(", ")} to ${path}\nNext: replace every [[placeholder]] with a fact, then run landing-page check ${path}`);
      return 0;
    }
    case "check": {
      const { pages, findings } = checkSite(path!, { budgetKb: whole(values.budget, 500, "--budget", 1_000_000) });
      if (values.json) console.log(JSON.stringify(findings, null, 2));
      else {
        for (const item of findings) console.log(`${item.file}:${item.line}: ${item.rule}: ${item.message}`);
        console.log(`${findings.length} ${findings.length === 1 ? "finding" : "findings"} in ${pages} ${pages === 1 ? "page" : "pages"}`);
      }
      return findings.length > 0 ? 1 : 0;
    }
    case "serve": {
      const port = whole(values.port, 4174, "--port", 65535);
      const { server, url } = await startServer(path!, port).catch((error) => {
        throw error instanceof UsageError ? error : new UsageError(`can't listen on port ${port} (${error.code ?? error}). Try --port 0`);
      });
      console.log(`${url} serves ${path}. Stop with Ctrl+C`);
      for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, () => { server.close(); server.closeAllConnections(); });
      await new Promise((done) => server.once("close", done));
      return 0;
    }
    case "sections":
      for (const [name, section] of Object.entries(SECTIONS)) console.log(`${name.padEnd(9)} ${DEFAULT_SECTIONS.includes(name) ? "*" : " "} ${section.about}`);
      console.log("\n* in the page by default");
      return 0;
    default:
      throw new UsageError(command ? `unknown command "${command}". See: landing-page --help` : HELP);
  }
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  const usage = error instanceof UsageError || String((error as NodeJS.ErrnoException).code).startsWith("ERR_PARSE_ARGS");
  console.error(usage ? (error as Error).message : error);
  process.exitCode = 2;
}
