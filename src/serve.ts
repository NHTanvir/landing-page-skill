// A static server for looking at the page. It listens on 127.0.0.1 and can't leave its folder.
import { createReadStream, realpathSync, statSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { extname } from "node:path";
import { resolveInside, UsageError } from "./files.ts";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".avif": "image/avif", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".mp4": "video/mp4", ".webm": "video/webm", ".pdf": "application/pdf", ".webmanifest": "application/manifest+json",
};

export function startServer(folder: string, port: number): Promise<{ server: Server; url: string }> {
  let root: string;
  try {
    root = realpathSync(folder);
  } catch {
    throw new UsageError(`${folder} does not exist`);
  }
  if (!statSync(root).isDirectory()) throw new UsageError(`${folder} is not a folder`);
  const server = createServer((request, response) => {
    const answer = (status: number, text: string, headers: Record<string, string> = {}): void => {
      response.writeHead(status, { "content-type": "text/plain; charset=utf-8", "x-content-type-options": "nosniff", ...headers });
      response.end(request.method === "HEAD" ? undefined : `${text}\n`);
    };
    const { port: own } = server.address() as AddressInfo;
    // Another website could point its own name at 127.0.0.1. Only answer to our own address.
    if (![`127.0.0.1:${own}`, `localhost:${own}`].includes(request.headers.host ?? "")) return answer(403, "wrong host");
    if (request.method !== "GET" && request.method !== "HEAD") return answer(405, "only GET and HEAD", { allow: "GET, HEAD" });
    const path = (request.url ?? "/").replace(/[?#].*$/s, "");
    let file = resolveInside(root, path);
    if (file && statSync(file).isDirectory()) {
      if (!path.endsWith("/")) return answer(301, "moved", { location: `/${path.replace(/^\/+/, "")}/` });
      file = resolveInside(root, `${path}index.html`);
    }
    if (!file || !statSync(file).isFile()) return answer(404, "not found");
    response.writeHead(200, {
      "content-type": TYPES[extname(file).toLowerCase()] ?? "application/octet-stream", "content-length": statSync(file).size,
      "cache-control": "no-store", "x-content-type-options": "nosniff",
    });
    if (request.method === "HEAD") return void response.end();
    createReadStream(file).on("error", () => response.destroy()).pipe(response);
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolve({ server, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/` }));
  });
}
