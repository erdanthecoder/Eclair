# RevisEdu

Verified study resources, quizzes, flashcards and personal revision — built so students *understand*, not just reread.

## What makes it different
- **Today's plan:** built every day from your real data. It weighs how weak each subject is against how close its exam is.
- **Memory map:** a strength score per subject that *fades over time* (a forgetting curve) unless you practise.
- **Confidence-based questions:** say Sure / Think so / Guessing. Sure-but-wrong answers become *misconceptions* and go first; lucky guesses come back for revision.
- **Exam mode:** shuffled, timed, no hints, full review. **Practice mode:** instant feedback.
- **Focus mode:** a 25/5 timer that hides navigation; focus minutes count toward your streak.
- **Notes → flashcards & questions:** turns "Term: definition" lines, bold terms and tables into cards and multiple-choice questions with realistic wrong answers.
- **Visual modes:** Paper, Midnight, Chalkboard, Auto. **Command palette** with Ctrl/⌘+K. Keyboard shortcuts in quizzes and flashcards.

## Features
- **Sign up** with Google or email (+ password reset). Optional **authenticator-app 2FA** (TOTP).
- **4 tabs:** Home · Discover · My Resources · Settings, plus **RevisEdu Support** and an **Owner console**.
- **Resources:** explanations with methods, formulas (LaTeX) and word equations, pictures/diagrams, cover images, presentations/documents/book files (≤ 50 MB).
- **Books → Units → many resources** per unit.
- **Questions:** multiple choice and *Explain-it-back* written questions (shows which key ideas you covered).
- **Flashcards** with spaced repetition.
- **Revision Mix:** due flashcards + every question you missed, in one session.
- **Reviews / ratings** ("assess") on published resources.
- **Badges:** Founder (owner, cosmic-orange crown), blue **Teacher verified**, green **Verified creator**, **Go+**.
- **Review queue:** Go+ resources reviewed in 1–3 days, standard 4–7 days, private ones never need review.
- **First account to sign in becomes the single Owner with Go+** (enforced in the database, unique index — no one else can ever become owner).

## Tech stack
| Need | Tool |
|---|---|
| Frontend | React 19 + TypeScript + Vite |
| Auth, database, file storage | Supabase (Postgres + Row Level Security, Storage, Auth MFA) |
| Formulas | KaTeX (via react-markdown + remark-math) |
| Icons | lucide-react |
| Hosting | Vercel (or Netlify / Cloudflare Pages) |
| Payments (later) | Stripe Connect — creators get paid out |
| Domain | Cloudflare Registrar / Namecheap |
| Email (later) | Resend for custom auth emails |

Firebase is not needed — Supabase covers everything.

## Run locally
```bash
npm install
npm run dev
```
Config lives in `.env` (publishable Supabase key — safe in browsers; security is enforced by RLS).

## Database
All tables are prefixed `edu_` so they don't clash with the other app in the same Supabase project.
Migrations applied: `edu_core_schema`, `edu_fix_grants_and_guards`, `edu_block_anonymous`, `edu_images`, `edu_smart_features`
(see Supabase dashboard → Database → Migrations).

## One-time Supabase dashboard setup
1. **Authentication → Sign In / Providers → Google:** enable, paste a Google OAuth Client ID/Secret (from Google Cloud Console → Credentials). Authorized redirect URI: `https://shzujparccfpnunfnhhk.supabase.co/auth/v1/callback`.
2. **Authentication → URL Configuration:** Site URL = your deployed URL; add it (and `http://localhost:5173`) to Redirect URLs.
3. **Authentication → Attack Protection:** turn on *Leaked password protection*.
4. Sign in **first** with your own account so you become the Owner.
