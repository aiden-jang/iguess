import { relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));
export const repoPath = (file) => relative(ROOT, file).split(sep).join("/");
