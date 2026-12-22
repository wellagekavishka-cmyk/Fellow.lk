# FELLOW STREETWEAR — 100% Free-Only Architecture & Deployment Guide

## Active Runtime Architecture (Zero Paid APIs)
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 + Three.js WebGL
- **Backend**: Express API (`server.ts`) running on port 3000 (`npm start` → `node --import tsx server.ts`)
- **Persistent Database**: Node.js built-in SQLite (`node:sqlite` `DatabaseSync`, WAL mode, `foreign_keys = ON`, `busy_timeout = 5000`) stored at `data/fellow.sqlite` using `migrations/0001_initial.sql`
- **Photo Editing**: 100% free browser-based HTML5 Canvas Photo Editor (`src/lib/freeImageEditor.ts`) — crop, resize, rotate, flip, brightness, contrast, saturation, print filters, text overlay, PNG/JPEG export, plus deterministic local Sinhala/Singlish/English placement rules (`src/shared/aiIntent.ts`). No paid Gemini or generative AI APIs are called.
- **Media & Private Artwork Storage**: Server-side filesystem storage under `data/uploads/public` and auth-protected `data/uploads/private` with binary PNG/JPEG/WebP magic-byte verification.
- **Checkout**: Free direct WhatsApp ordering (`https://wa.me/94704104377`) with manual fallback link. Zero payment gateway subscription fees.

## Environment Variables (No Paid API Keys Needed)
See `.env.example`:
- `SQLITE_DB_PATH` — Set to `data/fellow.sqlite` (or leave unset to use the default `data/fellow.sqlite`). Never store passwords or bare non-DB filenames here; `resolveDatabasePath()` validates it on boot.
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` *(recommended for production)* — Provisions/updates the active admin account on server boot. Rotate `ADMIN_PASSWORD` if an older password was previously exposed as a filename.
- `APP_URL` — Automatically provided by the hosting environment.

*(No `GEMINI_API_KEY` or paid API secret is required.)*

## Remaining External Services & Potential Hosting Costs
- **Google Fonts (`fonts.googleapis.com`)**: Free CDN stylesheet for display/body typography (falls back to system fonts if offline).
- **WhatsApp Direct Links (`https://wa.me/94704104377`)**: Free link launcher.
- **Hosting / Compute Platform**: The application code itself uses **zero paid APIs**, but hosting always depends on your chosen platform's free-tier limits, persistent disk storage, bandwidth, and custom domain costs (e.g., AI Studio / Cloud Run / VPS / Cloudflare). Check your hosting provider's free-tier quota before scaling traffic.

## Optional Local Assets
- **3D Garment GLB Models**: Drop UV-mapped `mens-tee.glb` and `womens-tee.glb` into `public/assets/models/` (`front`, `back`, `left_sleeve`, `right_sleeve`, `collar`, `inner_neck`). When absent, the customizer uses procedural Three.js Men Fit and Women Fit geometry with zero console 404 errors.
- **Campaign Videos**: Direct MP4/WebM URLs can be configured in **Admin → Homepage**.

## Backups & Security
- `data/`, `*.sqlite*`, `*.db*`, `*.bak`, and `.env*` are excluded from Git via `.gitignore`.
- Pre-repair database backups are retained inside `data/backups/`.
- `x-powered-by` is disabled; baseline security headers, magic-byte upload checks, `scrypt` password hashing, SHA-256 session tokens, and strict `/api/admin/*` + `/api/media/private/*` RBAC remain active.
