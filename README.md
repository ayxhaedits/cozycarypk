# LuxeStore Pro — E-Commerce Store & Admin Panel

Complete, responsive, animated e-commerce storefront with 3-level categories, Admin Panel, Live Chat (with image attachments), Traffic Analytics, 20 Themes, A4 PDF Reports, WhatsApp + Web Ordering, and Supabase backend.

---

## 1. Default Admin Login
- **Email:** `admin@luxestore.com`
- **Password:** `admin123`
*(You can change both anytime inside **Admin Panel → Secret Room & Demo**.)*

---

## 2. Step-by-Step Supabase Reset & Connection Guide

### Step A: Clear Old Supabase Data & Create Fresh Tables
1. Log in to your [Supabase Dashboard](https://supabase.com/dashboard) and open your project.
2. Go to **SQL Editor → New Query**.
3. Open `supabase/schema.sql` from this project, copy **all** SQL code, paste it into the SQL Editor, and click **Run**.
   - This safely drops any old tables (`DROP TABLE IF EXISTS ... CASCADE`), creates all 9 fresh tables, enables Row Level Security (RLS), and activates Realtime for Orders, Chat, and Notifications.

### Step B: Connect Your App to Supabase
1. In Supabase Dashboard, go to **Project Settings → API**.
2. Copy your **Project URL** (`https://xxxx.supabase.co`) and **anon / public key**.
3. Paste them into `js/config.js`:
   ```js
   export const SUPABASE_CONFIG = {
     url: 'https://YOUR_PROJECT_ID.supabase.co',
     anonKey: 'YOUR_ANON_PUBLIC_KEY'
   };
   ```
   *(Or sign in as Admin on the live site → **Admin Panel → Central Brain** → paste URL & Anon Key and click **Save Central Brain**.)*

---

## 3. Running in VS Code & Pushing to GitHub

### Run Locally in VS Code
1. Extract this ZIP and open the `luxestore-pro` folder in **VS Code**.
2. Either:
   - Right-click `index.html` → **Open with Live Server**, OR
   - Run `npm start` in the VS Code terminal (serves on `http://localhost:3000`).

### Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit: LuxeStore Pro e-commerce & Supabase"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```
Once pushed, you can deploy directly for free on **GitHub Pages**, **Vercel**, or **Netlify** (no build step required — publish root `/`).
