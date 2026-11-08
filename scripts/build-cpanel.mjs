#!/usr/bin/env node
/**
 * Assemble the cPanel bundle → .cpanel-build/ (pushed to the `deploy` branch by CI)
 *   npm run build:cpanel
 * MODE "next": Next.js with output: "standalone" (server.js + traced node_modules)
 */
import { cpSync, existsSync, readdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { join } from "node:path";

const MODE = "next";
const ROOT = process.cwd();
const OUT = join(ROOT, ".cpanel-build");
const run = (cmd, cwd = ROOT) => execSync(cmd, { cwd, stdio: "inherit" });

rmSync(OUT, { recursive: true, force: true });

if (MODE === "next") {
  run("npm run build"); // must run `next build` with output: "standalone"
  const standalone = join(ROOT, ".next", "standalone");
  if (!existsSync(join(standalone, "server.js"))) {
    console.error('✖ .next/standalone/server.js missing. Set output: "standalone" in next.config.');
    process.exit(1);
  }
  cpSync(standalone, OUT, { recursive: true });
  cpSync(join(ROOT, ".next", "static"), join(OUT, ".next", "static"), { recursive: true });
  if (existsSync(join(ROOT, "public"))) {
    cpSync(join(ROOT, "public"), join(OUT, "public"), { recursive: true });
  }
  rmSync(join(OUT, ".next", "cache"), { recursive: true, force: true });

  // Ensure mysql2 and dependencies are present in standalone node_modules
  const mysqlDeps = [
    'mysql2',
    'aws-ssl-profiles',
    'denque',
    'generate-function',
    'iconv-lite',
    'long',
    'lru.min',
    'named-placeholders',
    'seq-queue',
    'sqlstring',
    'safer-buffer'
  ];
  const outModules = join(OUT, 'node_modules');
  for (const dep of mysqlDeps) {
    const srcModule = join(ROOT, 'node_modules', dep);
    const destModule = join(outModules, dep);
    if (existsSync(srcModule) && !existsSync(destModule)) {
      cpSync(srcModule, destModule, { recursive: true });
    }
  }

  // Make paths in server.js portable (replace any local Windows/dev absolute paths)
  const standaloneServerJs = join(OUT, 'server.js');
  if (existsSync(standaloneServerJs)) {
    let content = readFileSync(standaloneServerJs, 'utf8');
    const escapedRoot = ROOT.replace(/[.*+?^${}()|[\]\\]/g, '\\\\');
    const regex = new RegExp(escapedRoot, 'g');
    content = content.replace(regex, '.');
    writeFileSync(standaloneServerJs, content, 'utf8');
  }
}

// Never ship env files — server secrets live in <app_root>/.env on cPanel.
for (const file of readdirSync(OUT)) {
  if (file.startsWith(".env")) rmSync(join(OUT, file), { force: true });
}

cpSync(join(ROOT, "cpanel", "app.js"), join(OUT, "app.js"));
cpSync(join(ROOT, "cpanel", "deploy.sh"), join(OUT, "cpanel-deploy.sh"));

let sha = process.env.GITHUB_SHA ?? "";
try {
  sha ||= execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] })
    .toString()
    .trim();
} catch {
  sha ||= "local";
}
writeFileSync(join(OUT, "BUILD_INFO"), `${sha} ${new Date().toISOString()}\n`);
console.log(`✔ cPanel bundle ready at ${OUT}`);

