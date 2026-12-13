// The one guard between a URL and the disk. `serve` and `check` both go through it.
import { realpathSync, statSync } from "node:fs";
import { isAbsolute, join, relative, sep } from "node:path";

/** Wrong input from the user. The CLI prints the message without a stack trace and exits with 2. */
export class UsageError extends Error {}

/**
 * Turns a URL path like "/img/a.png" into a real file or folder below `root` (a real path).
 * Returns undefined for anything else: "..", dotfiles, links that lead out of the folder, missing files.
 */
export function resolveInside(root: string, urlPath: string): string | undefined {
  let path: string;
  try {
    path = decodeURIComponent(urlPath);
  } catch {
    return undefined;
  }
  // A backslash is a path separator on Windows, and a colon can start a drive or a hidden stream there.
  if (/[\0\\]/.test(path) || (sep === "\\" && path.includes(":"))) return undefined;
  const parts = path.split("/").filter((part) => part !== "");
  if (parts.some((part) => part.startsWith("."))) return undefined;
  let real: string;
  try {
    real = realpathSync(join(root, ...parts));
  } catch {
    return undefined;
  }
  const way = relative(root, real);
  if (isAbsolute(way) || way.split(sep).some((part) => part.startsWith("."))) return undefined;
  return real;
}

/** The size of a file in bytes, or undefined if it is not a file. */
export function fileSize(path: string): number | undefined {
  const stat = statSync(path);
  return stat.isFile() ? stat.size : undefined;
}
