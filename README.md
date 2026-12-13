# 365

**One minute a day. No edits. No filters. Just you.**

Built by [Riddhesh Randive](https://github.com/Riddhesh739) — a Computer Science student who believes the best way to learn is by building in public.

> *No noise. No infinite scrolling. **Silence is the flex.***

---

## Overview

**365** is a minimalist daily journal designed around capturing **one honest moment per day** across an entire year:

- **One moment per day** — locked once submitted
- **Never editable** — preserve how the day actually felt
- **Minimalist dark interface** — calm, distraction-free reflection

---

## Features

### Implemented
- **Link Authentication**: Passwordless email sign-in powered by [Supabase Auth](https://supabase.com/docs/guides/auth), plus an instant **Local Demo Mode** (`localStorage`) when Supabase credentials are not configured.
- **Sentence**: 280-character thought capture with a rotating optional daily prompt.
- **Photo**: Image picker with automatic client-side resizing and optional one-line caption.
- **10s Voice Note**: Browser `MediaRecorder` audio recording with a live 10-second countdown bar and playback preview.
- **Mood Tagging**: Tag each day as `Calm`, `Heavy`, `Happy`, `Sad`, or `Angry`.
- **Daily Capture Modes** ([`CaptureCard.tsx`](app/components/CaptureCard.tsx)):
- **Month-Grouped 365 Dot Matrix** ([`YearDotMatrix.tsx`](app/components/YearDotMatrix.tsx)): 12 weekday-aligned monthly cards showing yearly progress, active streaks, today highlight, media indicators, and interactive mood filtering.
- **Entry Reader Modal** ([`EntryModal.tsx`](app/components/EntryModal.tsx)): Click any written day dot to revisit the full entry, mood badge, and attached photo or voice clip.

### Roadmap
- **Cloud Media Sync**: Persist photos and 10s voice notes in [Supabase Storage](https://supabase.com/docs/guides/storage) alongside text entries.
- **Visibility Layers**: `Only me`, `Close circle`, and `Anonymous public feed`.

---

## Tech Stack

- **[Next.js 16](https://nextjs.org/)** (App Router, Turbopack)
- **[React 19](https://react.dev/)**
- **[TypeScript](https://www.typescriptlang.org/)**
- **[Tailwind CSS v4](https://tailwindcss.com/)**
- **[Supabase](https://supabase.com/)** (Auth & PostgreSQL)

---

## Project Structure

```text
365/
├── app/
│   ├── components/
│   │   ├── AuthView.tsx        # Magic-link login & Local Demo entry screen
│   │   ├── CaptureCard.tsx     # Sentence, Photo & 10s Voice capture UI
│   │   ├── EntryModal.tsx      # Modal to read a locked day's moment
│   │   ├── YearDotMatrix.tsx   # Month-grouped 365-day mood dot matrix
│   │   └── types.ts            # Shared types, mood tokens & date helpers
│   ├── globals.css             # Dark theme & Tailwind v4 configuration
│   ├── layout.tsx              # Root layout & metadata
│   └── page.tsx                # Main dashboard, streak logic & state
├── lib/
│   └── supabaseClient.ts       # Safe Supabase client initialization
├── .env.example                # Environment variable template
├── next.config.js              # Next.js configuration
└── package.json                # Scripts & dependencies
```

---

## Getting Started

### 1. Clone & install

```bash
git clone https://github.com/Riddhesh739/365.git
cd 365
npm install
```

### 2. Configure environment variables

Copy [`.env.example`](.env.example) to `.env.local` and add your Supabase project details from the [Supabase Dashboard](https://supabase.com/dashboard):

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

> **Tip:** You can skip this step initially and click **Continue in Local Demo Mode** in the app to preview everything in your browser.

### 3. Supabase table schema

Create an `entries` table in your Supabase SQL editor with columns:

```sql
create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  date date not null,
  content text not null,
  mood text,
  created_at timestamptz default now(),
  unique (user_id, date)
);
```

Enable Row Level Security (RLS) so authenticated users can read and insert only their own `user_id` rows.

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.
Network: http://192.168.56.1:3000

---

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the production bundle |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint checks |

---

## Connect

- **GitHub**: [github.com/Riddhesh739](https://github.com/Riddhesh739)
- **Repository**: [github.com/Riddhesh739/365](https://github.com/Riddhesh739/365)
- **Issues & Ideas**: [Open an issue](https://github.com/Riddhesh739/365/issues)
- **Email**: [riddheshrandive04@gmail.com](mailto:riddheshrandive04@gmail.com)
