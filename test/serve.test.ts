import assert from "node:assert/strict";
import { symlinkSync } from "node:fs";
import { request } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { startServer } from "../src/serve.ts";
import { site } from "./helpers.ts";

type Answer = { status?: number; type?: string; location?: string; body: string };

async function open(t: TestContext): Promise<{ get: (path: string, options?: { host?: string; method?: string }) => Promise<Answer>; address: string }> {
  const outer = site(t, {
    "secret.txt": "SECRET", "site-other/secret.txt": "SECRET", "site/index.html": "<h1>Home</h1>", "site/a b.css": "p{}", "site/.env": "SECRET",
    "site/.git/config": "SECRET", "site/docs/index.html": "Docs", "site/empty/x.txt": "x",
  });
  const root = join(outer, "site");
  symlinkSync(join(outer, "secret.txt"), join(root, "link.txt"));
  symlinkSync(outer, join(root, "up"));
  symlinkSync(join(root, ".env"), join(root, "env.txt"));
  const { server } = await startServer(root, 0);
  t.after(() => { server.close(); server.closeAllConnections(); });
  const { port, address } = server.address() as AddressInfo;
  // http.request sends the path as it is. fetch would clean it up first and hide a problem.
  const get = (path: string, { host = `127.0.0.1:${port}`, method = "GET" } = {}): Promise<Answer> => new Promise((resolve, reject) => {
    request({ host: "127.0.0.1", port, path, method, headers: { host } }, (response) => {
      let body = "";
      response.on("data", (data) => (body += data)).on("end", () => resolve({ status: response.statusCode, type: response.headers["content-type"], location: response.headers.location, body }));
    }).on("error", reject).end();
  });
  return { get, address };
}

test("serves files, folders and names with spaces, on 127.0.0.1 only", async (t) => {
  const { get, address } = await open(t);
  assert.equal(address, "127.0.0.1");
  assert.deepEqual(await get("/"), { status: 200, type: "text/html; charset=utf-8", location: undefined, body: "<h1>Home</h1>" });
  assert.equal((await get("/a%20b.css?v=1")).type, "text/css; charset=utf-8");
  assert.equal((await get("/docs")).location, "/docs/");
  assert.equal((await get("/docs/")).body, "Docs");
  assert.equal((await get("/empty/")).status, 404, "no folder listing");
  assert.deepEqual(await get("/", { method: "HEAD" }), { status: 200, type: "text/html; charset=utf-8", location: undefined, body: "" });
});

test("nothing outside the folder and no dotfile is readable", async (t) => {
  const { get } = await open(t);
  const paths = ["/../secret.txt", "/%2e%2e/secret.txt", "/..%2fsecret.txt", "/%2e%2e%2fsecret.txt", "/docs/../../secret.txt", "/..%5csecret.txt", "/%252e%252e/secret.txt",
    "/../site-other/secret.txt", "//secret.txt", "/link.txt", "/up/", "/up/secret.txt", "/.env", "/%2eenv", "/docs/..%2f.env", "/.git/config", "/env.txt", "/a%00.css", "/%", "/%ff"];
  for (const path of paths) {
    const { status, body } = await get(path);
    assert.equal(status, 404, path);
    assert.doesNotMatch(body, /SECRET/, path);
  }
});

test("other hosts and methods are refused, and a double slash can't redirect to another site", async (t) => {
  const { get } = await open(t);
  assert.equal((await get("/", { host: "evil.test" })).status, 403);
  assert.equal((await get("/", { method: "POST" })).status, 405);
  assert.equal((await get("//docs")).location, "/docs/");
});
