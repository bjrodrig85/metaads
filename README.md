# Meta Ads Report

Open-source, self-hosted **Meta Ads reporting dashboard** built for small agencies and freelancers.

Connects directly to the Meta (Facebook) Marketing API, consolidates campaign performance into a client-readable dashboard, generates AI-powered analysis (OpenAI or Google Gemini), and exports reports to PDF — no per-seat SaaS pricing, no spreadsheets.

> 🇧🇷 Feito no Brasil. Nasceu da rotina real de uma agência que gerencia mais de dez contas de anunciantes e precisava de relatórios legíveis para o cliente final sem pagar SaaS em dólar.

## Why

Small agencies today either pay for expensive reporting SaaS (Reportei, AgencyAnalytics) or rebuild spreadsheets by hand every week. There is no solid open-source alternative for client-facing Meta Ads reports. This project fills that gap: self-host it, plug in your ad accounts, and deliver reports.

## Features

- **Account dashboard** — spend, impressions, clicks, CTR, CPC, CPM, reach, frequency, ROAS, conversions, cost per action, with date presets or custom ranges
- **Campaign & ad-level insights** — per-campaign and per-creative breakdowns, including creative thumbnails and daily time series
- **Audience breakdowns** — by platform/placement (`publisher_platform`, `platform_position`) and demographics (`age`, `gender`)
- **AI campaign analysis** — sends consolidated metrics to OpenAI or Google Gemini and returns a written performance analysis; results are stored in Supabase
- **Multi-tenant** — companies (clients) each with their own Meta access token and ad account; users are scoped to a company
- **Roles** — `admin` (manages companies/users, runs AI analysis) and regular users (view their company's reports)
- **Ad management** — pause/activate ads directly from the dashboard
- **PDF export** — client-ready report export via jsPDF + html2canvas
- **Charts** — Chart.js visualizations for trends and comparisons

## Stack

| Layer | Tech |
|---|---|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript |
| Styling | Tailwind CSS 4 |
| Database / auth data | Supabase (Postgres) |
| Ads data | Meta Marketing API (Graph API) |
| AI analysis | OpenAI API and/or Google Gemini |
| Charts / export | Chart.js, jsPDF, html2canvas |

## Getting started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project (free tier works)
- A Meta access token with `ads_read` (and `ads_management` if you want to pause/activate ads) — generate one at [developers.facebook.com/tools/explorer](https://developers.facebook.com/tools/explorer)
- An OpenAI and/or Google AI Studio API key (only needed for the AI analysis feature)

### 1. Install

```bash
git clone https://github.com/bjrodrig85/metaads.git
cd metaads
npm install
```

### 2. Configure environment

Copy the example file and fill in your values:

```bash
cp .env.example .env.local
```

See [.env.example](.env.example) for the full list of variables.

### 3. Create the database schema

Run this in the Supabase SQL editor:

```sql
create table companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  meta_access_token text,
  meta_ad_account_id text,
  created_at timestamptz default now()
);

create table users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text unique not null,
  password text not null,
  role text not null default 'user', -- 'admin' | 'user'
  company_id uuid references companies(id),
  created_at timestamptz default now()
);

create table analyses (
  id uuid primary key default gen_random_uuid(),
  provider text,
  model text,
  campaign_ids jsonb,
  analysis_data text,
  created_at timestamptz default now()
);
```

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). For the first login (empty database), set `ADMIN_FALLBACK_USER` / `ADMIN_FALLBACK_PASSWORD` in `.env.local` and log in with those credentials. Then create your companies and real users in the admin panel (`/admin`) — and remove the fallback variables.

## Deploying

Works anywhere Next.js runs with a Node.js server (SSR + API routes + middleware are required — static export will not work). Vercel is the zero-config path; see [DEPLOY.md](DEPLOY.md) for Vercel, Netlify, Render, shared hosting, and VPS instructions (in Portuguese).

## Security notes (read before going to production)

This started as an internal agency tool and is being opened up. Known hardening work, tracked on the roadmap:

- **Passwords are stored in plain text** in the `users` table. Add bcrypt/argon2 hashing before exposing this to real users.
- **Bootstrap admin login** — with `ADMIN_FALLBACK_PASSWORD` set, you can log in before any user exists in the database (useful for first setup). Create your real admin user, then remove the variable.
- `NEXT_PUBLIC_*` variables are embedded in the browser bundle. The Supabase URL/anon key are designed to be public (protect data with Row Level Security), but the **Meta token fallback should be moved to a server-only variable** — per-company tokens stored in Supabase are the intended path.
- Session cookie is a plain JSON value (httpOnly). Signing it (JWT) is planned.

## Roadmap

- [ ] Password hashing + signed sessions
- [ ] Meta OAuth flow per company (replace manually pasted tokens)
- [ ] Server-side only Meta credentials (drop `NEXT_PUBLIC_` fallback)
- [ ] Supabase Row Level Security policies
- [ ] More report formats and white-label PDF templates
- [ ] English UI (interface is currently in Portuguese)

## Contributing

Issues and PRs welcome. The project is maintained by a solo developer running it in production at a real agency — bug reports with reproduction steps are especially appreciated.

## License

[MIT](LICENSE)
