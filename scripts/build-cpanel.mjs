#!/usr/bin/env node
/**
 * Assemble the cPanel bundle → .cpanel-build/ (pushed to the `deploy` branch by CI)
 *   npm run build:cpanel
 * MODE "next": Next.js with output: "standalone" (server.js + traced node_modules)
 *
 * Layout (the app root on the server):
 *   app.js         startup file for Setup Node.js App
 *   server.js      runs app.js, for apps whose startup file is still server.js
 *   package.json   no dependencies, so the panel's "Run NPM Install" has nothing to do
 *   check.js       startup check, run from the panel's "Run JS script" (script "check")
 *   next-app/      the standalone server with its OWN node_modules
 * CloudLinux reserves <app root>/node_modules for a symlink into its virtual environment and
 * refuses to manage an app that has a real node_modules folder there.
 */
import { cpSync, existsSync, readdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { join } from "node:path";

const MODE = "next";
const ROOT = process.cwd();
const OUT = join(ROOT, ".cpanel-build");
const APP = join(OUT, "next-app");
const run = (cmd, cwd = ROOT) => execSync(cmd, { cwd, stdio: "inherit" });

rmSync(OUT, { recursive: true, force: true });

if (MODE === "next") {
  run("npm run build"); // must run `next build` with output: "standalone"
  const standalone = join(ROOT, ".next", "standalone");
  if (!existsSync(join(standalone, "server.js"))) {
    console.error('✖ .next/standalone/server.js missing. Set output: "standalone" in next.config.');
    process.exit(1);
  }
  cpSync(standalone, APP, { recursive: true });
  cpSync(join(ROOT, ".next", "static"), join(APP, ".next", "static"), { recursive: true });
  if (existsSync(join(ROOT, "public"))) {
    cpSync(join(ROOT, "public"), join(APP, "public"), { recursive: true });
  }
  rmSync(join(APP, ".next", "cache"), { recursive: true, force: true });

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
  const outModules = join(APP, 'node_modules');
  for (const dep of mysqlDeps) {
    const srcModule = join(ROOT, 'node_modules', dep);
    const destModule = join(outModules, dep);
    if (existsSync(srcModule) && !existsSync(destModule)) {
      cpSync(srcModule, destModule, { recursive: true });
    }
  }

  // Make paths in server.js portable (replace any local Windows/dev absolute paths)
  const standaloneServerJs = join(APP, 'server.js');
  if (existsSync(standaloneServerJs)) {
    let content = readFileSync(standaloneServerJs, 'utf8');
    // Match the root both as written and as it appears inside JSON strings (doubled backslashes on Windows).
    for (const form of new Set([ROOT, JSON.stringify(ROOT).slice(1, -1)])) {
      content = content.replace(new RegExp(form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '.');
    }
    writeFileSync(standaloneServerJs, content, 'utf8');
  }
}

// Never ship env files — server secrets live in <app_root>/.env on cPanel.
for (const dir of [OUT, APP]) {
  if (!existsSync(dir)) continue;
  for (const file of readdirSync(dir)) {
    if (file.startsWith(".env")) rmSync(join(dir, file), { force: true });
  }
}

// The root package.json only describes the app; the runtime and its modules are in next-app/.
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
writeFileSync(
  join(OUT, "package.json"),
  JSON.stringify(
    {
      name: pkg.name,
      version: pkg.version,
      private: true,
      description: "Pre-built Next.js app. The server and its node_modules are in next-app/; there is nothing to install.",
      main: "app.js",
      scripts: { start: "node app.js", check: "node check.js" },
    },
    null,
    2,
  ) + "\n",
);

cpSync(join(ROOT, "cpanel", "app.js"), join(OUT, "app.js"));
cpSync(join(ROOT, "cpanel", "server.js"), join(OUT, "server.js"));
cpSync(join(ROOT, "cpanel", "check.js"), join(OUT, "check.js"));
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

