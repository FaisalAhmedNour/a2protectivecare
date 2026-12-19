/**
 * Startup check for hosts without Terminal access.
 *   Setup Node.js App -> Run JS script -> "check"   (or: node check.js)
 * Lists the app files, which settings are present (names only, never values), the end of
 * stderr.log, then starts app.js on a spare port for a moment and asks it for /api/health/.
 * The report is also saved to startup-check.txt in the app root (open it in File Manager).
 * Plain CommonJS, zero dependencies.
 */
"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const http = require("node:http");
const { spawn } = require("node:child_process");

const ROOT = __dirname;
const APP = path.join(ROOT, "next-app");
const REPORT = path.join(ROOT, "startup-check.txt");
const START_TIMEOUT_MS = 45_000;

const out = [];
const secrets = new Set();
const SECRET_KEY = /PASS|SECRET|TOKEN|KEY|DATABASE_URL|EMAIL|USER/i;

function hide(text) {
  let safe = String(text).replace(/mysql:\/\/\S+/gi, "mysql://[hidden]");
  for (const value of secrets) safe = safe.split(value).join("[hidden]");
  return safe;
}
function log(text = "") {
  const safe = hide(text);
  out.push(safe);
  console.log(safe);
}
function describe(file) {
  try {
    const st = fs.lstatSync(file);
    if (st.isSymbolicLink()) return "link";
    return st.isDirectory() ? "folder" : `file (${st.size} bytes)`;
  } catch {
    return "MISSING";
  }
}
function listDir(dir) {
  try {
    return fs.readdirSync(dir).sort().join("  ") || "(empty)";
  } catch (error) {
    return `cannot read (${error.code})`;
  }
}
function tail(file, count) {
  try {
    const fd = fs.openSync(file, "r");
    const size = fs.fstatSync(fd).size;
    const length = Math.min(size, 64 * 1024);
    const buffer = Buffer.alloc(length);
    fs.readSync(fd, buffer, 0, length, size - length);
    fs.closeSync(fd);
    return buffer.toString("utf8").split(/\r?\n/).filter((line) => line.trim()).slice(-count);
  } catch {
    return null;
  }
}
function parseEnv(file) {
  const keys = new Map();
  const broken = [];
  if (!fs.existsSync(file)) return { found: false, keys, broken };
  fs.readFileSync(file, "utf8")
    .split(/\r?\n/)
    .forEach((raw, index) => {
      const line = raw.trim();
      if (!line || line.startsWith("#")) return;
      const eq = line.indexOf("=");
      if (eq === -1) {
        broken.push(index + 1);
        return;
      }
      const key = line.slice(0, eq).trim().replace(/^export\s+/, "");
      let value = line.slice(eq + 1).trim();
      if (/^(["']).*\1$/.test(value)) value = value.slice(1, -1);
      if (!keys.has(key)) keys.set(key, value);
      if (SECRET_KEY.test(key) && value.length >= 4) secrets.add(value);
    });
  return { found: true, keys, broken };
}
function get(port, urlPath) {
  return new Promise((resolve) => {
    const req = http.get({ host: "127.0.0.1", port, path: urlPath, timeout: 20_000 }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => (body.length < 2000 ? (body += chunk) : null));
      res.on("end", () => resolve(`${res.statusCode} ${body.replace(/\s+/g, " ").slice(0, 300)}`));
    });
    req.on("timeout", () => req.destroy(new Error("no answer within 20 s")));
    req.on("error", (error) => resolve(`failed: ${error.message}`));
  });
}

function checkFiles(problems) {
  log("== Files");
  log(`App root: ${ROOT}`);
  log(`  ${listDir(ROOT)}`);
  log(`next-app/: ${listDir(APP)}`);
  const important = [
    "app.js",
    "server.js",
    "package.json",
    ".env",
    "next-app/server.js",
    "next-app/.next/BUILD_ID",
    "next-app/node_modules/next/package.json",
    "next-app/node_modules/mysql2/package.json",
    "node_modules",
  ];
  for (const name of important) log(`  ${name}: ${describe(path.join(ROOT, name))}`);

  if (!fs.existsSync(path.join(APP, "server.js"))) {
    problems.push(
      "next-app/server.js is missing. Upload the zip again and extract it directly in the app root " +
        "(if it created a subfolder, move that folder's contents up one level).",
    );
  }
  let rootServer = "";
  try {
    rootServer = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  } catch {
    // missing: only a problem when it is the startup file (checked in checkStartupFile)
  }
  if (rootServer && !rootServer.includes('require("./app.js")')) {
    problems.push(
      "server.js in the app root is the old Next.js server. Replace it with the small server.js from the " +
        "current bundle (it only runs app.js).",
    );
  }
  if (fs.existsSync(path.join(ROOT, ".next"))) {
    problems.push("An old .next folder is in the app root: delete it (keep the one inside next-app).");
  }
  const rootModules = describe(path.join(ROOT, "node_modules"));
  if (rootModules === "folder") {
    problems.push("node_modules in the app root is a real folder. Delete it, then click Run NPM Install.");
  }
  try {
    const nextPkg = JSON.parse(fs.readFileSync(path.join(APP, "node_modules/next/package.json"), "utf8"));
    log(`  Next.js version in next-app: ${nextPkg.version}`);
  } catch {
    problems.push("next-app/node_modules/next is missing or unreadable: the upload is incomplete.");
  }
}

function checkSettings(problems) {
  log("");
  log("== Settings (names only, values are never shown)");
  for (const [key, value] of Object.entries(process.env)) {
    if (SECRET_KEY.test(key) && value && value.length >= 4) secrets.add(value);
  }
  const env = parseEnv(path.join(ROOT, ".env"));
  if (!env.found) problems.push("There is no .env file in the app root.");
  if (env.broken.length) {
    problems.push(
      `.env ${env.broken.length > 1 ? "lines" : "line"} ${env.broken.join(", ")} ${env.broken.length > 1 ? "have" : "has"} no "=": ` +
        "a value was probably split over two lines.",
    );
  }
  const names = [
    "DATABASE_URL",
    "DB_HOST",
    "DB_PORT",
    "DB_NAME",
    "DB_USER",
    "DB_PASSWORD",
    "SESSION_SECRET",
    "ADMIN_EMAIL",
    "ADMIN_PASSWORD",
    "NEXT_PUBLIC_SITE_URL",
    "NODE_OPTIONS",
    "PORT",
    "HOSTNAME",
  ];
  for (const name of names) {
    const inPanel = Boolean(process.env[name]);
    const inFile = Boolean(env.keys.get(name));
    const where = inPanel && inFile ? "panel AND .env (panel wins)" : inPanel ? "panel" : inFile ? ".env" : "not set";
    log(`  ${name}: ${where}`);
  }
  const has = (name) => Boolean(process.env[name] || env.keys.get(name));
  if (has("DATABASE_URL")) {
    problems.push("DATABASE_URL is set; it is used before DB_HOST/DB_NAME/DB_USER. Remove it unless it is complete.");
  }
  if (!has("DB_HOST") && !has("DATABASE_URL")) {
    problems.push("No database settings: the site runs on sample data until DB_HOST, DB_NAME, DB_USER, DB_PASSWORD are set.");
  }
  if (!has("SESSION_SECRET")) problems.push("SESSION_SECRET is not set, so admin sign-in will not work.");
}

function checkStartupFile(problems) {
  // Setup Node.js App writes the app's settings into the site's .htaccess.
  const candidates = [
    path.join(path.dirname(ROOT), "public_html", ".htaccess"),
    path.join(os.homedir(), "public_html", ".htaccess"),
  ];
  log("");
  log("== Startup file LiteSpeed uses");
  for (const file of new Set(candidates)) {
    let text;
    try {
      text = fs.readFileSync(file, "utf8");
    } catch {
      continue;
    }
    const value = (name) => {
      const match = text.match(new RegExp(`^\\s*${name}\\s+"?([^"\\r\\n]+)"?`, "m"));
      return match ? match[1].trim() : null;
    };
    const appRoot = value("PassengerAppRoot");
    const startup = value("PassengerStartupFile");
    log(`  ${file}`);
    log(`    PassengerAppRoot: ${appRoot ?? "(not set)"}`);
    log(`    PassengerStartupFile: ${startup ?? "(not set)"}`);
    if (appRoot && path.resolve(appRoot) !== path.resolve(ROOT)) {
      problems.push(`The site's .htaccess points at the app root ${appRoot}, not ${ROOT}.`);
    }
    if (startup && !fs.existsSync(path.join(ROOT, startup))) {
      problems.push(`LiteSpeed starts ${startup}, which is not in the app root. Set the startup file to app.js.`);
    }
    return;
  }
  log("  (no .htaccess with Passenger settings found in public_html)");
}

function showLogs() {
  for (const file of ["stderr.log", "next-app/stderr.log"]) {
    const lines = tail(path.join(ROOT, file), 40);
    if (!lines) continue;
    let changed = "";
    try {
      changed = `, last changed ${fs.statSync(path.join(ROOT, file)).mtime.toISOString()}`;
    } catch {
      // ignore
    }
    log("");
    log(`== Last ${lines.length} lines of ${file}${changed}`);
    for (const line of lines) log(`  ${line}`);
  }
}

function testStart(problems) {
  const port = 39000 + Math.floor(Math.random() * 900);
  log("");
  log(`== Test start: node app.js on 127.0.0.1:${port}`);
  return new Promise((resolve) => {
    const output = [];
    let settled = false;
    const child = spawn(process.execPath, [path.join(ROOT, "app.js")], {
      cwd: ROOT,
      env: { ...process.env, PORT: String(port), HOSTNAME: "127.0.0.1", RESTART_POLL_MS: "600000" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const finish = async (ready, reason) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (ready) {
        log(`  GET /api/health/ -> ${await get(port, "/api/health/")}`);
        const home = await get(port, "/");
        log(`  GET / -> ${home.split(" ")[0]}`);
      }
      child.kill("SIGTERM");
      setTimeout(() => child.kill("SIGKILL"), 3000).unref();
      log(`  Result: ${reason}`);
      if (!ready) problems.push(`The app did not start: ${reason}. The Output lines above show why.`);
      log("  Output:");
      for (const line of output.slice(-60)) log(`    ${line}`);
      resolve();
    };
    const collect = (chunk) => {
      for (const line of chunk.toString("utf8").split(/\r?\n/)) if (line.trim()) output.push(line);
      if (/Ready in|started server/i.test(chunk.toString("utf8"))) finish(true, "started OK");
    };
    child.stdout.on("data", collect);
    child.stderr.on("data", collect);
    child.on("error", (error) => finish(false, `could not run node (${error.message})`));
    child.on("exit", (code, signal) => finish(false, `exited early (code ${code}, signal ${signal})`));
    const timer = setTimeout(() => finish(false, `no "Ready" within ${START_TIMEOUT_MS / 1000} s`), START_TIMEOUT_MS);
  });
}

async function main() {
  const problems = [];
  log(`Startup check ${new Date().toISOString()}`);
  const [major, minor] = process.versions.node.split(".").map(Number);
  log(`Node ${process.versions.node}`);
  if (major < 20 || (major === 20 && minor < 9)) {
    problems.push(`Node ${process.versions.node} is too old: pick Node 20.9 or newer (22 recommended) in Setup Node.js App.`);
  }
  log("");
  checkFiles(problems);
  checkSettings(problems);
  checkStartupFile(problems);
  showLogs();
  if (fs.existsSync(path.join(ROOT, "app.js")) && fs.existsSync(path.join(APP, "server.js"))) {
    await testStart(problems);
  }
  log("");
  log("== Summary");
  if (problems.length === 0) log("  No problems found.");
  for (const problem of problems) log(`  - ${problem}`);
  try {
    fs.writeFileSync(REPORT, `${out.join("\n")}\n`);
    console.log(`\n(Saved to ${REPORT})`);
  } catch (error) {
    console.log(`\n(Could not save ${REPORT}: ${error.message})`);
  }
}

main().catch((error) => {
  log(`Check failed: ${error && error.stack ? error.stack : error}`);
  process.exitCode = 0;
});
