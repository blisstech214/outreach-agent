# 🧠 OutreachAI — AI Cold Outreach Agent Platform

A full-stack SaaS platform that automates B2B cold outreach:
**Find leads → Generate AI emails → Send → Track results**

---

## ⚡ Complete Flow

```
Apollo.io API → Find B2B leads
      ↓
Auto-import to lead pipeline
      ↓
Claude AI → Generate personalized emails per lead
      ↓
Resend → Send emails
      ↓
Track opens / replies on dashboard
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 + Tailwind + Radix UI |
| Database | Supabase (PostgreSQL + RLS) |
| Auth | Supabase Auth |
| AI | Anthropic Claude (claude-sonnet-4) |
| Email Sending | Resend |
| Lead Search | Apollo.io API |
| Hosting | Vercel |

---

## 🚀 Setup Guide (Step by Step)

### 1. Install Dependencies
```bash
cd outreach-agent
npm install
```

### 2. Setup Supabase
1. Go to [supabase.com](https://supabase.com) → Create new project
2. Go to SQL Editor → Paste contents of `supabase-schema.sql` → Run
3. Go to Settings → API → Copy your Project URL and anon key

### 3. Get API Keys
- **Anthropic**: [console.anthropic.com](https://console.anthropic.com) → API Keys
- **Apollo.io**: [apollo.io](https://www.apollo.io) → Settings → Integrations → API (requires paid plan $49/mo)
- **Resend**: [resend.com](https://resend.com) → API Keys (free tier available)

### 4. Configure Environment Variables
```bash
cp .env.local.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...
ANTHROPIC_API_KEY=sk-ant-api03-...
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL=outreach@yourdomain.com
APOLLO_API_KEY=your-apollo-api-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 5. Run Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 📱 Pages & Features

| Page | URL | Features |
|------|-----|---------|
| Dashboard | `/dashboard` | Stats, quick actions |
| Lead Finder | `/lead-finder` | Apollo search, AI scoring, import |
| Leads | `/leads` | CSV import, manual add, bulk actions |
| Campaigns | `/campaigns` | Create/manage campaigns |
| Outbox | `/outbox` | AI email generation, bulk send, tracking |
| Settings | `/settings` | API key configuration guide |

---

## 🔑 Apollo.io Note

Apollo.io requires a paid plan ($49/mo minimum) for API access. Without it:
- Lead Finder page will show an error
- All other features work normally
- You can still import leads via CSV

---

## 📤 CSV Import Format

Your CSV file should have these columns:
```
first_name, last_name, email, title, company, phone, location, industry, linkedin_url
```

Required: `first_name`, `email`, `company`

---

## 🚀 Deploy to Vercel

```bash
npm install -g vercel
vercel
```

Add all environment variables in Vercel dashboard → Settings → Environment Variables

---

## 📁 Project Structure

```
src/
├── app/
│   ├── (app)/              # Protected app pages
│   │   ├── dashboard/
│   │   ├── lead-finder/
│   │   ├── leads/
│   │   ├── campaigns/
│   │   ├── outbox/
│   │   └── settings/
│   ├── api/                # API routes
│   │   ├── apollo/search/
│   │   ├── leads/
│   │   ├── campaigns/
│   │   ├── emails/
│   │   └── dashboard/stats/
│   └── auth/               # Login/signup
├── components/
│   └── layout/Sidebar.tsx
├── lib/
│   ├── apollo/             # Apollo.io integration
│   ├── ai/                 # Claude email generation
│   ├── email/              # Resend sending
│   └── supabase/           # DB clients
├── types/index.ts          # TypeScript types
└── middleware.ts           # Auth protection
```
