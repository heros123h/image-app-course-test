# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

COOLFIT AI Try-On Studio: a Vite + React 18 + TypeScript + Tailwind CSS v4 single-page app. Users must sign up / log in with Supabase Auth first. The user uploads two images (image2 can also be picked from a built-in accessory catalog); the app POSTs them to an n8n Cloud webhook and shows the binary image the webhook returns. There is no backend of our own: the browser calls n8n and Supabase directly. The app is deployed on Vercel. The full product and UI spec (in Vietnamese) is `claude_code_spec.md`, and `Web-CoolMate-Example.png` is the visual reference. UI text is in Vietnamese. `README.md` is the user-facing setup guide (in Vietnamese). It documents the env variables, the Supabase/Vercel setup, the n8n workflow requirements (binary response, CORS, 120 s) and the security behaviour. Update it when any of those change.

## Commands

- `npm run dev` starts the Vite dev server on :5173. In PowerShell, `npm run dev -- --port X` loses its flags, so run `npx vite --port X` instead.
- `npm run build` runs `tsc -b && vite build`. This is the only correctness check: there is no linter and no test suite.
- `npm run preview` serves `dist/`.

A production build also gets a Content-Security-Policy `<meta>`, injected by the `cspPlugin` in `vite.config.ts` (build only). Its `connect-src` allows only the webhook URL's origin and the Supabase origin (https + wss). Any new external origin (fonts, APIs, images) must be added there or it will be blocked in the build, while still working in dev.

`tsconfig.app.json` sets `strict`, `noUnusedLocals` and `noUnusedParameters`, so an unused import fails the build. `tsconfig.node.json` (which covers `vite.config.ts`) has neither DOM nor Node types, so globals like `URL` and `process` don't type-check there.

Git commits in PowerShell: a here-string passed through `git commit -F -` doesn't work. Write the message to a temp file and use `git commit -F <file>`.

## Webhook contract (do not break)

The contract lives in `src/services/n8nService.ts`. The spec's §3 calls it critical:
- The URL comes from `VITE_N8N_WEBHOOK_URL` in `.env`, which is git-ignored (copy `.env.example` to create it). Never hard-code it in source or docs. Being a `VITE_*` variable, it is still embedded in the built bundle: `.env` keeps it out of git, it does not make it secret. At load time the URL is validated: it must use https (http is allowed for localhost only) and contain no credentials. If it is missing or invalid, `getWebhookConfigError()` returns a message, the app shows a banner, and generation is disabled.
- `POST` to that URL with a `FormData` that has exactly two fields, `image1` and `image2`, each a binary `Blob`/`File` with a filename. Filenames go through `sanitizeUploadName`.
- The fetch uses `credentials: 'omit'`, `redirect: 'error'` and `no-referrer`.
- **Never set a `Content-Type` header.** The browser has to generate the multipart boundary itself.
- Timeout is 120 s (an `AbortController` combined with the caller's cancel signal). Abort errors are mapped to separate "cancelled" and "timed out" messages.
- The response is read as an `arrayBuffer` and capped at 30 MB. A JSON body, even with HTTP 200, is treated as an error. The MIME type comes **only** from magic bytes (`detectImageMime` in `imageHelpers.ts`, which returns `null` for anything that isn't JPEG/PNG/WebP/GIF/BMP). The `Content-Type` header is never trusted, so an SVG or HTML response can't become a same-origin `blob:` URL. Don't add a header fallback.
- Upstream error text goes through `sanitizeDetail` before it is shown: control characters stripped, length capped, HTML error pages dropped.
- A `TypeError` from `fetch` is reported as a network/CORS problem. The n8n Webhook node has to allow the app's origin.

## Auth (Supabase)

- `src/services/supabaseClient.ts` builds the client from `VITE_SUPABASE_URL` + `VITE_SUPABASE_PUBLISHABLE_KEY` (public by design; RLS protects data). Like the webhook, the URL is validated, and `getSupabaseConfigError()` returns a message when the config is missing; `supabase` is then `null`. Never put a secret/`service_role` key in a `VITE_*` variable.
- `src/AuthGate.tsx` (rendered by `main.tsx`) uses `useAuth` (`getSession` + `onAuthStateChange`). No session → `AuthPage`; session → `<App key={user.id} userName onSignOut />`. `App.tsx` has no auth logic, so signing out unmounts it and the existing ObjectURL cleanup runs.
- `authService.ts`: `signUp` puts the name in `options.data.name` (→ `user_metadata.name`); errors go through `mapAuthError`, which returns fixed Vietnamese text and never echoes server messages.
- Database: `public.profiles` (`id` → `auth.users` on delete cascade, `name`, `email`, `created_at`), RLS on, select/update own row only, no client insert/delete. It is filled by the `security definer` trigger `on_auth_user_created` → `public.handle_new_user()`, which falls back to the email prefix if the name is empty so sign-up never fails on it.
- "Confirm email" is turned off in the Supabase dashboard (product decision). The login gate is UI-only: the n8n webhook does not check a Supabase token.

## Deployment (Vercel)

- Vercel builds from GitHub `main`. `.env` is not in git, so all three `VITE_*` variables must be set in Vercel → Settings → Environment Variables (Production, plus Preview if used).
- `VITE_*` values and the CSP are baked in at build time. After adding or changing a variable, you must **Redeploy** without the build cache. Otherwise the deployed app keeps showing "Chưa cấu hình Supabase…" / "Chưa cấu hình webhook…", and its CSP lacks the new origins.
- Accessory images in `pics/` are bundled at build time, so `pics/` must be committed or the deployed picker is missing them.
- The README has a troubleshooting table (`Xử lý lỗi thường gặp`). Keep it in step when you add or change user-facing config errors.

## Architecture

- **`App.tsx` owns all state**: the two input slots, the status machine (`idle | loading | success | error`), the session history, the sidebar options and the lightbox. Components are presentational and receive callbacks.
- **The current result is not separate state.** `resultId` points at an entry in `history`, and the result card shows that entry.
- **ObjectURL ownership:**
  - Each upload slot owns its `previewUrl`. `setSlot` revokes the old URL when an image is replaced or cleared.
  - Each history item creates its *own* URLs for its input thumbnails (`input1Url`/`input2Url`) alongside its result `objectUrl`. This lets history outlive later changes to the inputs. `revokeHistoryItem` frees all three when history is cleared or the app unmounts.
  - The app keeps `imagesRef` and `historyRef` mirrors of state so cleanup and async handlers can see current values. When you update state imperatively, update the matching ref too.
- **Image intake** goes through `validateImageFile` → `normalizeImage` (in `src/utils/imageHelpers.ts`). `validateImageFile` is only a quick check on the browser-reported type and size. `normalizeImage` does the real check: it sniffs the magic bytes (the browser's `file.type` comes from the file extension) and rejects bitmaps over 80 MP. When the "auto-optimize" option is on, an image is re-encoded through a canvas to JPEG 0.92 at most 2048 px on the long edge if it is larger than that, over 10 MB, or not JPEG/WebP/PNG. Otherwise the original `File` is sent unchanged.
- **Accessory presets:** `src/data/accessories.ts` bundles every image in `pics/` via `import.meta.glob` (labels in `ACCESSORY_LABELS`, filename fallback). `AccessoryPicker` shows them under the cards; `pickAccessory` in `App` fetches the asset, wraps it in a `File` and sends it through `handleFile('image2', …)`, so presets get the same validation/normalization as uploads. `UploadedImage.presetId` marks which preset is in a slot. `vite.config.ts` disables asset inlining for `pics/`, because a `data:` URL would be blocked by `connect-src`.
  - To add an accessory: put the image in `pics/` and add its label to `ACCESSORY_LABELS` (key = filename without extension). Update the accessory table in the README's `Phụ kiện có sẵn` section too.
- **Paste handling has two layers:**
  - A card that has focus handles the paste itself and calls `preventDefault()`.
  - A global `window` paste listener in `App` skips any event where `defaultPrevented` is set. Otherwise it fills the first empty slot.
- **`pairMode` only changes labels.** It selects UI text from `PAIR_MODE_LABELS` in `src/types/studio.ts`. The request always uses the keys `image1`/`image2`.

## Styling

Tailwind v4 is loaded via `@tailwindcss/vite`. There is no `tailwind.config`: the design tokens are defined in the `@theme` block of `src/index.css`. Prefer the token utilities over raw hex values:
- colors: `bg-accent` (#2F5ACF), `bg-promo` (#EA580C), `bg-topbar`, `bg-surface`/`surface-soft`, `border-pill`, `border-hairline`, `text-muted`, `text-danger`
- animations: `animate-shimmer`, `animate-fade-in`

The visual language of the design system:
- image cards are `aspect-[3/4] rounded-[14px]`
- buttons are pills (`rounded-full`)
- floating action buttons are round, 40px, `bg-white/90`
- small badges are `rounded-[4px]`
- the font is Be Vietnam Pro, loaded in `index.html`

The layout has to work from 375px to 1440px.
