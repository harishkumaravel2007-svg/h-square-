# H SQUARE — Render & Netlify Production Deployment Guide

Official deployment configuration for **H SQUARE** (`https://github.com/harishkumaravel2007-svg/pivo-tech`, branch `main`).

---

## 1. Render Web Service Configuration

In [Render Dashboard](https://dashboard.render.com/), create a **New Web Service** connected to `harishkumaravel2007-svg/pivo-tech` on branch `main`:

- **Runtime:** `Node`
- **Root Directory:** *(leave blank)*
- **Build Command:** `npm install --include=dev && npm run build`
- **Start Command:** `npm --prefix server start`
- **Health Check Path:** `/api/health`

---

## 2. Required Render Environment Variables

Add these in **Render Dashboard → Your Service → Environment** *(do not wrap values in quotes)*:

| Variable Name | Value / Instruction | Secret? |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | No |
| `NODE_VERSION` | `22` | No |
| `SUPABASE_URL` | `https://thjcrsapfcutyfbtpcmy.supabase.co` | No |
| `SUPABASE_SERVICE_ROLE_KEY` | Your freshly generated Supabase Secret API Key (`sb_secret_...`) from Supabase **Project Settings → API Keys** | **YES (Server-side only)** |
| `SUPABASE_STORAGE_BUCKET` | `hsquare-assets` | No |
| `JWT_SECRET` | Generate a unique 32+ character random string (e.g. `openssl rand -hex 32`) | **YES (Server-side only)** |
| `CORS_ORIGIN` | `https://pivotech07.netlify.app` | No |

> [!CAUTION]
> Never place `SUPABASE_SERVICE_ROLE_KEY` or `JWT_SECRET` in `client/`, `VITE_*` variables, or GitHub.

---

## 3. Netlify Frontend Configuration

In **Netlify Dashboard** (`https://pivotech07.netlify.app` → **Site configuration → Environment variables**):

- **Build Command:** `npm run build`
- **Publish Directory:** `client/dist`
- **Environment Variable:**
  - `VITE_API_URL` = `https://<your-new-render-service>.onrender.com` *(no trailing slash)*

After saving `VITE_API_URL`, run **Deploys → Trigger deploy → Clear cache and deploy site**.

---

## 4. Post-Deploy Verification

1. Open `https://<your-new-render-service>.onrender.com/api/health`.
2. Confirm HTTP `200` JSON reports:
   ```json
   {
     "status": "healthy",
     "database": "connected",
     "provider": "supabase_postgres",
     "storage_bucket": "hsquare-assets",
     "persistent_storage": true,
     "storage_mode": "supabase_postgres"
   }
   ```
3. Open `https://pivotech07.netlify.app/admin/login`, log in, add a test record, refresh, restart the Render service, and confirm the record persists in Supabase.
