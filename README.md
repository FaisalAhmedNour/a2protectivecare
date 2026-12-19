# A2 Protective Agro Care

Next.js App Router + strict TypeScript crop care catalog, company portfolio, and local-first admin workspace. Green visual identity, original generated concept images, responsive local image variants, locally hosted Manrope, optional MySQL persistence, and WhatsApp inquiry ordering. There is no online payment system.

## Run

Requires Node 20.9+ (developed with Node 24).

```sh
npm install
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

On Windows PowerShell with script execution restricted, use `npm.cmd` instead of `npm`. Browser tests use installed Microsoft Edge and the local preview at port 3000. Override `TEST_BASE_URL` to test a production preview. `node scripts/screenshots.mjs` saves desktop/tablet/mobile QA captures.

## Configuration and launch

Copy `.env.example` to `.env.local` and set `DATABASE_URL`, `SESSION_SECRET` (32+ random characters), `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `NEXT_PUBLIC_SITE_URL` (the canonical origin). In production the server refuses to sign admins in while the secret or the admin account still has its example value.

Most site content is edited in **Admin → Site content** and saved in the database (`site_settings` table, key `site_content`); `src/lib/site-content.ts` holds the defaults and the field list. That covers the logo, favicon, home-screen and social share images, the announcement bar, the home hero and “Meet A2” sections, the other home headings, the About page (including an optional hero image), page headings, footer texts, social links, the WhatsApp message texts, and search-engine indexing (off by default: pages are `noindex` until it is switched on).

Business phone, email, address, hours, map and WhatsApp number are edited in **Admin → Contacts**. The WhatsApp number is resolved at request time in this order: the number saved in Admin, then `WHATSAPP_NUMBER`, then `NEXT_PUBLIC_WHATSAPP_NUMBER`. No rebuild is needed after changing it.

Products, categories, team members and gallery items are managed in the admin. `src/data/*.ts` only seeds the development adapter (no `DATABASE_URL`) and acts as a read-only fallback when the database is unreachable. Do not add unverified health claims, ratings, dosage information, or certifications.

### Uploaded images and videos

Admin uploads are written to `UPLOAD_DIR` (default `<app root>/uploads`) and served from `/uploads/...`. Photos are converted to WebP in the admin's browser along with the responsive sizes the image loader requests; logos and icons are stored as uploaded. Files are checked by their content, SVGs with scripts are rejected, and limits are 15 MB per image and 50 MB per video. **Back up the `uploads` folder together with the database**; deployments never touch it. Gallery items uploaded by older versions of the admin were stored inside the database and are still served from `/api/gallery-media/<id>/`.

Bundled imagery lives in `assets/`; run `npm run images` after replacing it to regenerate the WebP variants in `public/images`. See `assets/PROVENANCE.md` for concept image provenance.

## Order architecture

`src/lib/whatsapp.ts` owns phone validation and message/URL generation for single and multi-product inquiries. It encodes names, quantities, links, optional SKU and prices. An unconfigured number opens a copyable inquiry, never a fake destination. `wa.me` supports WhatsApp's device-specific web/app handoff. Actual mobile app handoff cannot be verified without a confirmed business number and a physical device.

The external order store in `src/lib/order-store.ts` uses React's `useSyncExternalStore` for safe hydration, persists only product IDs and quantities, merges/caps quantities at 99, discards unknown products, handles corrupt/blocked storage, and synchronizes browser tabs. Prices and full product objects are never trusted from localStorage. The bag is device-local and remains until cleared; it is not an accepted order.

## Contact service

`src/lib/contact.ts` validates inputs and delegates delivery to a configured HTTPS endpoint. With no endpoint it reports **not sent**. Set `NEXT_PUBLIC_CONTACT_ENDPOINT` to a server endpoint accepting JSON `{name,phone,email,subject,message}` and returning HTTP 2xx with `{ "success": true }` only after accepting delivery. Configure CORS for this site's origin. The receiving backend must independently validate input, rate-limit requests, prevent abuse, and keep mail/API credentials server-side. The frontend uses a 15-second timeout and preserves form values on errors. No email backend has been invented or silently connected.

Map, social links, legal text, and team profiles remain explicit content placeholders pending verified details. The privacy and terms pages are drafts to replace before launch.

## Deployment and future admin

`next build` now produces a normal Next server because the admin APIs and MySQL repository require server execution. Run `npm run dev` for local work or `npm run build && npm start` for production mode. The existing Sites static preview remains an earlier catalog snapshot; deploy the upgraded app to a Node-capable host when a MySQL service is available.

The `/admin` workspace uses the environment-configured `ADMIN_EMAIL` and `ADMIN_PASSWORD` account, signed HTTP-only sessions, server-side authorization and a sign-in rate limit. Without `DATABASE_URL`, content and inquiries use an in-memory development adapter. With MySQL configured, run `database/schema.sql`; customer profiles, inquiries, contact messages, site content and all admin-managed content are stored there, and save errors are reported to the admin instead of being dropped.

Use `npm run build` for the complete build. Its postbuild hook adds dot-separated aliases for Next.js RSC segment payloads affected by [the upstream Windows static-export path issue](https://github.com/vercel/next.js/issues/92339). It leaves already-correct exports unchanged and prevents prefetch 404 errors on static hosting. It does not change framework internals.

Optional feature-detected WebMCP tools read or stage the same local bag; they never submit orders. No supported native WebMCP browser context was available for live validation.
