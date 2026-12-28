# Project memory

## Product intent & audience

- **Smart Print Studio** — online platform to prepare photos, PVC cards, ID documents, scans, and PDFs for professional printing. Now positioned as an **informational preview of upcoming tools**; all copy must not imply tools are already operational.
- Phase 1 is complete, including final content-accuracy pass; all six studios are "under development" placeholders. No Phase 2 work started.
- Audience: visitors on Android phones, tablets, desktops — mobile-first responsive is mandatory.
- No public user accounts/registration/login by design; only a future admin login (Firebase, later phase).

## Brand personality & voice

- Premium, professional, trustworthy; plain, benefit-oriented copy — but always future-framed ("coming", "planned", "under development").
- Approved tagline: **"Your Future Photo & Document Printing Workspace"** (replaces "Complete Photo & Document Printing Studio").

## Visual design & UX direction

- Palette: navy blue primary, white secondary, sky blue accent, light neutral grey background.
- Inter font; Lucide icons via explicit icon registry (avoids barrel-import bundle bloat).
- Rounded-corner cards, subtle shadows, consistent spacing, lightweight fade animations.
- Avoid: heavy gradients, excessive animation, fake success states, and any phrasing implying live tools.
- Patterns: sticky public header with mobile menu; dark-sidebar admin layout; shared PageLayout wrapper; ServiceCard + "coming soon"/intro placeholders for all six studios.

## Decisions, constraints & rationale

- Stack: React + TypeScript + Vite + Tailwind + React Router; `@/` path alias; no extra UI/icon packages.
- Folder split: `src/components/{layout,common,navigation,cards}`, `src/pages/*` per module, plus `routes/ hooks/ utils/ types/ styles/`; public and admin components kept separate.
- Public routes: `/`, `/services`, six studio routes (`/pvc-studio`, `/passport-photo`, `/document-scanner`, `/photo-editor`, `/pdf-tools`, `/print-layout`), `/about`, `/contact`, `/privacy`, `/terms`, 404. Do not change routes or service IDs.
- Admin routes: `/admin/login` (non-functional mock, no hardcoded credentials), `/admin/dashboard`, `/admin/modules`, `/admin/card-presets`, `/admin/photo-presets`, `/admin/paper-presets`, `/admin/settings` (preview-only, read-only fields).
- Phase 1 content corrections finalized in: Footer, AboutPage, AdminSettingsPage, HomePage (CTA + How It Works intro), ServicesPage, `index.html` SEO (title, meta description, OG/Twitter tags), plus `src/hooks/usePageTitle.ts` fallback tagline. Future-tense wording now used consistently project-wide.
- Contact form only acknowledges messages; no email delivery backend.
- Deferred installs (future phases): HTML Canvas, OpenCV.js, PDF.js, pdf-lib, Firebase Auth, Firestore. No AI image services; no document uploads to any backend.
- Build verified: `npm ci`, typecheck, lint, and production build all pass; bundle ~256 KB JS (77 KB gzipped).

## Open questions & assumptions

- Which editing engines/presets ship first in Phase 2 (PVC vs passport vs PDF tools)?
- How admin preset data will be persisted (Firestore expected, not yet wired).
- Exact admin auth flow (Firebase Auth) and how the admin area will be protected in production.
- Whether admin settings toggles (module enable/disable) should drive public route visibility once data persists.