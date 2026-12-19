# cPanel Automated GitHub Deployment Guide

This guide details how to deploy **A2 Protective Agro Care** to a cPanel shared hosting account as the **primary website** using automated GitHub Actions CI/CD.

---

## 1. Architecture Overview

1. **Commit & Push**: Developer pushes to the `main` branch on GitHub.
2. **GitHub Actions Build**: GitHub builds the standalone Next.js bundle off-server (including static assets, responsive product images, database drivers, and startup wrappers).
3. **Deploy Branch**: The pre-built bundle is pushed to the `deploy` branch in GitHub.
4. **cPanel UAPI Trigger**: GitHub Actions calls cPanel's VersionControl API with a secure token. cPanel runs `.cpanel.yml`, which pulls the `deploy` branch and executes `cpanel-deploy.sh`.
5. **Zero-Downtime Swap & Restart**: `cpanel-deploy.sh` safely swaps the build folders and touches `tmp/restart.txt`. `app.js` detects the update and exits cleanly; LiteSpeed / Passenger immediately spawns the new version.
6. **Health Verification**: GitHub Actions polls `https://yourdomain.com/api/health` to confirm the deployment succeeded.

---

## 2. One-Time Setup (≈5 Minutes)

### Step 1: Push the Latest Code
Ensure the latest code (with all deployment scripts) is pushed to GitHub `main`:
```bash
git add .
git commit -m "feat: configure cPanel automated deployment"
git push origin main
```

### Step 2: Ensure GitHub CLI is Installed Locally
On your computer, ensure `gh` is authenticated:
```bash
gh auth login
```

### Step 3: Run Setup in cPanel Terminal
Log in to your new cPanel account and open **Terminal**:
```bash
bash scripts/setup/cpanel-setup.sh
```
* The script will detect your cPanel username and prompt for your primary domain (defaults to your cPanel main domain).
* It automatically creates the MySQL database & user with `ALL PRIVILEGES`.
* It creates the Node.js application in `~/a2_app` attached to `/` on your primary domain.
* It generates an SSH deploy key and cPanel API token.
* Finally, it prints **one single command** to run on your local computer.

### Step 4: Run the Handshake Command Locally
Copy the command printed by `cpanel-setup.sh` and run it in your computer's terminal (inside this project folder). It will:
- Add the deploy key to your GitHub repository.
- Configure `CPANEL_HOST`, `CPANEL_USERNAME`, and `CPANEL_API_TOKEN` secrets.
- Configure `CPANEL_REPO_PATH`, `APP_URL`, and `NODE_VERSION` repository variables.

### Step 5: Complete Server Setup
Press **Enter** in the cPanel Terminal. It will clone the repository via Git™ Version Control and import `database/schema.sql` & `database/seed.sql`.

### Step 6: Trigger First Build
Press **Enter** in your local terminal. GitHub Actions will build and deploy your application live!

---

## 3. Daily Usage

Once setup is complete, deployment is 100% automated:
* Simply run:
  ```bash
  git push origin main
  ```
* In approximately 2–3 minutes, GitHub Actions will build, test, and deploy to your cPanel site.
* To trigger deployment manually without pushing code:
  ```bash
  gh workflow run deploy.yml --ref main
  ```

### App folder layout (CloudLinux)

The bundle puts the Next.js server and its own `node_modules` in `next-app/`. The app root holds only `app.js` (the startup file), a `package.json` with no dependencies, `BUILD_INFO`, plus the server's own `.env`, `uploads/`, `tmp/` and logs. CloudLinux's Node.js Selector reserves `<app root>/node_modules` for a symlink into its virtual environment and refuses to manage the app ("application should not contain folder/file with such name") while a real folder of that name exists. **Never put a `node_modules` folder in the app root**; "Run NPM Install" is safe and installs nothing. The deploy script removes a leftover root `node_modules` folder from older bundles.

### Admin uploads and backups

Images and videos uploaded in the admin are saved in `~/a2_app/uploads/` (override with `UPLOAD_DIR` in `~/a2_app/.env`). The deploy script never overwrites or deletes this folder, but it is not in Git either: **include `~/a2_app/uploads/` in your backups along with the MySQL database.** If the host's disk quota is small, keep an eye on its size.

Optional settings in `~/a2_app/.env`:
* `WHATSAPP_NUMBER=8801XXXXXXXXX`: fallback WhatsApp number, used when none is saved in Admin → Contacts. Read at runtime, no rebuild needed.
* `UPLOAD_DIR=/home/<user>/a2_uploads`: store uploads somewhere else.

---

## 4. Database Migrations

When you create new database tables or columns, add a migration file in `database/migrations/NNN_name.sql`. To apply it on cPanel:
```bash
cd ~/a2_app && set -a && . ./.env && set +a && \
mysql --default-character-set=utf8mb4 -h"$DB_HOST" -u"$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" \
  < ~/repositories/a2/database/migrations/NNN_name.sql && echo "Migration complete"
```

---

## 5. Troubleshooting Reference

| Symptom | Cause | Solution |
|---|---|---|
| Redirect goes to `localhost:3000` | URL built from `request.url` behind proxy | Use relative redirects or header `x-forwarded-host`. |
| CSS/JS 404 or "Something went wrong" after deploy | Old process running with old file table | Wait 15s for self-restart watcher, or touch `tmp/restart.txt`. |
| Setup Node.js App: "application should not contain folder/file with such name" (node_modules) | A real `node_modules` folder in the app root (bundles before the `next-app/` layout) | Delete `<app root>/node_modules` and `.next`, upload the current bundle (its small `server.js` replaces the old one), then click Run NPM Install (it installs nothing) and Restart. |
| "Service Unavailable" (503) on every page | The app crashes on start. Common causes: `stderr.log` shows `Cannot find module '…//server.js'` (startup file still `server.js` and the bundle predates the small root `server.js`), zip extracted into a subfolder, Node older than 20.9 | Upload the current bundle: its root `server.js` only runs `app.js`, so either startup file works (`app.js` is preferred; LiteSpeed can keep the old setting after a change). With no Terminal access, use Setup Node.js App → **Run JS script** → `check`: it lists the files and settings (names only), shows the end of `stderr.log`, and test-starts the app. The report is also saved as `startup-check.txt` in the app root. The "LiteSpeed applies application restarts through restart.txt" notice on Restart is normal. |
| Uploaded images not showing | `uploads/` folder missing, moved, or not writable | Check `<app root>/uploads/` exists and is writable by the app (or that `UPLOAD_DIR` points to the right folder). Bundled product images need their responsive WebPs in `public/images/products/`. |
| Deploy job fails with `status 0` | Wrong `CPANEL_REPO_PATH` or local changes in clone | Verify repo path is `/home/<user>/repositories/a2`. |
| "Queue limit reached" / DB timeout | MySQL connection pool too large | Keep `connectionLimit: 3` (default in `src/server/db.ts`). |
| Bangla text shows as `????` | Tables created with the server default character set (often `latin1` on cPanel), which saves Bangla letters as `?`; or an import without `SET NAMES utf8mb4` | In phpMyAdmin, select the database and Import `database/fix-bangla-utf8mb4.sql`: it converts every table to utf8mb4 and writes the bundled category and product Bangla text back into damaged fields only (prices and flags are kept). Bangla typed in the admin before the fix must be retyped. Regenerate the file with `npx tsx scripts/make-bangla-repair-sql.ts` after catalog changes. |
| GitHub SSH from cPanel times out | Port 443 blocked on host firewall | `cpanel-setup.sh` automatically falls back to port 22. |

* **Server Logs**:
  - Application runtime errors: `~/a2_app/stderr.log`
  - Deployment execution history: `~/a2_app/deploy.log`

