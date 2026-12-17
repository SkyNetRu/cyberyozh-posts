// Runs after `next build` (npm "postbuild").
// `output: "standalone"` does not copy static assets into the bundle, so
// `.next/standalone/server.js` would serve pages without CSS/JS/images.
// Copy them in, so `npm start` and the Docker image run the same server.
import { cpSync, existsSync } from "node:fs";

const standalone = ".next/standalone";

if (!existsSync(standalone)) {
  console.error(`${standalone} not found: is output "standalone" set in next.config.ts?`);
  process.exit(1);
}

cpSync(".next/static", `${standalone}/.next/static`, { recursive: true });
if (existsSync("public")) cpSync("public", `${standalone}/public`, { recursive: true });

console.log("Copied .next/static and public into .next/standalone");
