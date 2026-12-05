# Arka 3D Design

> **"Design it in 3D. Live it in real life."**

A production-ready, responsive multi-section studio website for **Arka 3D Design**, an interior design consulting and photorealistic 3D visualization studio based in Kerala, India — with a protected Supabase-powered Studio Admin CMS at `/admin`.

Built with **React 19**, **TypeScript**, **Vite**, **Tailwind CSS v4**, **React Router**, and **Supabase** (`@supabase/supabase-js`).

---

## Quick Start

### Prerequisites
- **Node.js** `>= 20.x` (tested on `v22.14.0`)
- **npm** `>= 10.x`

### Install & Run Locally
```bash
npm install
npm run dev
```
Open the local URL printed by Vite (typically `http://localhost:5173`).

> Without Supabase environment variables configured yet, the public website automatically displays the built-in static **Selected Portfolio** and **Client Perspectives** data so nothing renders blank.

### Production Build & Preview
```bash
npm run build
npm run preview
```

---

## Supabase & Admin Panel Setup (`/admin`)

The Studio Admin panel is accessible at `/admin` (intentionally omitted from public navigation and configured with `noindex, nofollow` meta tags).

### 1. Create a Supabase Project
1. Sign in at [supabase.com](https://supabase.com) and create a new project.
2. Wait for the database to finish provisioning.

### 2. Run `supabase-setup.sql`
1. In your Supabase dashboard, open **SQL Editor** → **New query**.
2. Copy the entire contents of [supabase-setup.sql](./supabase-setup.sql) and click **Run**.
   This creates:
   - `public.portfolio_projects` table (`id`, `title`, `category`, `description`, `location`, `year`, `cover_image_url`, `gallery_image_urls`, `featured`, `sort_order`, `created_at`)
   - `public.client_perspectives` table (`id`, `client_name`, `client_role_or_location`, `quote`, `rating`, `photo_url`, `published`, `sort_order`, `created_at`)
   - Row Level Security (RLS) policies: public visitors (`anon`) can only read `featured = true` portfolio rows and `published = true` perspectives; only authenticated admin users can view drafts, insert, update, delete, and upload media.
   - Public storage bucket **`site-media`** (max 5 MB per file, JPG / PNG / WebP) with public read and authenticated-only upload/delete policies.
3. For visitor analytics, open another **New query**, paste [supabase-analytics.sql](./supabase-analytics.sql), and click **Run**.
   This creates:
   - `public.page_views` (`id`, `created_at`, `path`, `visitor_id`, `session_id`, `referrer`, `device_type`, `browser`, `country`) & `public.site_events` (`id`, `event_name`, `path`, `label`, `created_at`, `visitor_id`) with `created_at` indexes.
   - Insert-only RLS policies for public visitors (`anon`) and read-only RLS policies for the authenticated admin.
   - Fast server-side SQL RPC functions `get_analytics_dashboard(p_days)` and `get_analytics_live_visitors()` so `/admin` never downloads raw event rows.
4. For consultation inquiries, open another **New query**, paste [supabase-inquiries.sql](./supabase-inquiries.sql), and click **Run**.
   This creates `public.inquiries` (`id`, `created_at`, `name`, `phone`, `email`, `project_type`, `budget`, `message`, `status`) with insert-only RLS for public visitors and full read/update/delete RLS for the authenticated admin.

### 3. Disable Public Signups, Create the Admin User & Set Redirect URL
1. Go to **Authentication** → **Sign In / Providers** → **Email** (or **Authentication** → **Providers**).
2. Turn **OFF** **"Allow new users to sign up"** (this ensures strangers cannot register accounts on your project).
3. Go to **Authentication** → **Users** → click **Add user** → **Create new user**.
4. Enter the studio owner's email address and a strong password, and keep **Auto Confirm User** checked.
5. Go to **Authentication** → **URL Configuration** → **Redirect URLs** and add `http://localhost:5173/admin/reset-password` (plus your live domain's `https://yourdomain.com/admin/reset-password`) so the **"Forgot password?"** recovery emails return straight to the password reset screen.
   - *(Optional defense-in-depth: in `supabase-setup.sql`, you can further restrict write RLS policies to `(auth.jwt() ->> 'email') = 'your-admin-email@example.com'`.)*

### 4. Configure Environment Variables (`.env`)
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Open **Project Settings** → **API** in your Supabase dashboard and get a Web3Forms access key at [web3forms.com](https://web3forms.com/), then fill in:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-public-key
   VITE_WEB3FORMS_KEY=your-web3forms-access-key
   ```
   - Never commit `.env` to Git (`.gitignore` excludes it automatically).
   - Never use the `service_role` secret key in frontend code — only `VITE_SUPABASE_ANON_KEY`.

### 5. Using the Admin Dashboard (`/admin`)
- Open `http://localhost:5173/admin` and sign in with the admin user created above.
- **Selected Portfolio tab**:
  - Add, edit, show/hide (`Featured`), reorder (drag-and-drop or up/down buttons), and delete projects. Added featured projects appear at the top alongside the studio's existing 32-project showcase catalog.
  - Upload a **Cover Image** plus multiple **Gallery Images** (drag & drop or browse; JPG/PNG/WebP up to 5 MB each; automatically resized/compressed client-side to max `1600px` wide before upload).
- **Client Perspectives tab**:
  - Add, edit, publish/hide, reorder, and delete testimonials with optional 1–5 star rating and optional client photo.
- **Inquiries tab**:
  - View consultation requests (newest first) with a badge showing new inquiry count, toggle statuses (`New` / `Contacted` / `Closed`), open full inquiry details, and delete inquiries with confirmation.
- **Analytics tab**:
  - View Today / Last 7 days / Last 30 days totals (`Total Visitors`, `Unique Visitors`, `Page Views`, `Sessions`), live active visitors (refreshed every 30s), daily line chart, device split donut chart, top pages, traffic sources (`Direct`, `Google`, `Instagram`, `WhatsApp`, `Other`), and tracked conversion events (`contact_submit`, `whatsapp_click`, `portfolio_open`).
  - Tracking automatically skips `/admin`, signed-in admin sessions, bots/crawlers, and visitors sending `Do Not Track` (`DNT`).

---

## Deployment Notes (Vercel / Netlify)

Because `/admin` and `/admin/login` use client-side routing (`BrowserRouter`), static hosts must rewrite unknown paths to `/index.html`:

- **Vercel**: Included [vercel.json](./vercel.json) handles SPA rewrites automatically. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_WEB3FORMS_KEY` under **Project Settings → Environment Variables** before deploying.
- **Netlify**: Included [public/_redirects](./public/_redirects) (`/* /index.html 200`) handles SPA rewrites automatically. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_WEB3FORMS_KEY` under **Site configuration → Environment variables**.

---

## Project Structure

```text
supabase-setup.sql            # Supabase schema, RLS policies & site-media storage bucket
.env.example                  # Required Vite environment variables template
vercel.json                   # Vercel SPA rewrite config for /admin route
public/
  _redirects                  # Netlify SPA rewrite config for /admin route
  favicon.svg                 # Studio monogram favicon
  robots.txt                  # Crawler directives
  sitemap.xml                 # Sitemap
  media/                      # Local studio renders & walkthrough video
preloader/                    # Supplied images used by the cinematic site intro
src/
  lib/
    supabase.ts               # Supabase client singleton & env configuration check
    cache.ts                  # Session/in-memory cache for public portfolio & testimonials
    imageCompression.ts       # Client-side JPG/PNG/WebP validation (<=5MB) & 1600px compression
  types/
    cms.ts                    # Database & public view-model TypeScript interfaces
  services/
    cmsApi.ts                 # Supabase CRUD, reordering, visibility toggles & media upload
  admin/
    context/AuthContext.tsx   # Session persistence, auth state listener, signIn/signOut
    hooks/useAdminMeta.ts     # Dynamic noindex/nofollow meta injection on admin routes
    components/               # ProtectedRoute, AdminLayout, PortfolioManager, PerspectivesManager, ImageUploadField, ConfirmDialog
    pages/                    # AdminLoginPage, AdminDashboardPage
  data/                       # Static site copy & fallback portfolio/testimonial datasets
  hooks/
    usePortfolioData.ts       # Fetches featured Supabase projects with cache & static fallback
    usePerspectivesData.ts    # Fetches published Supabase perspectives with cache & static fallback
    useReveal.ts              # IntersectionObserver scroll reveal
    useCountUp.ts             # Animated stats counter
  components/                 # Public landing sections (Navbar, Hero, About, Portfolio, Testimonials, etc.)
  App.tsx                     # Routes (/, /admin, /admin/login)
  main.tsx                    # App root with BrowserRouter & AuthProvider
  index.css                   # Tailwind v4 theme tokens & typography rules
```
