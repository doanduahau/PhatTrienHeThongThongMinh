<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Gear Shop Frontend Conventions

- **Design tokens only**: Use semantic Tailwind tokens defined in `app/globals.css` (`bg-bg`, `bg-subtle`, `bg-accent`, `bg-accent-soft`, `text-ink`, `text-muted`, `text-accent`, `text-danger`, `border-line`, `rounded-card`, `rounded-btn`). Do not hard-code arbitrary hex colors.
- **Auth & proxy**: Never read JWTs in client components. Authenticated calls go through `authRequest()` in `lib/api.ts` -> `/api/proxy/[...path]/route.ts`, which attaches the httpOnly `gear_token` cookie as a Bearer token. Public storefront reads use `catalogApi` (`request()`).
- **Admin shell & routes**:
  - Layout wrapper is `components/admin/shell.tsx` (`max-w-[1600px]`, `220px` sidebar). Exact-match active state applies to `/admin` and `/admin/ml`.
  - Reusable admin primitives live in `components/admin/ui.tsx` (`Modal` accepts `className`, e.g. `max-w-4xl` for product editing; `Switch`, `Pill`, `Table`, `TextInput`, `Select`, `Thumb`, `ErrorNote`, `Note`).
  - ML admin is split into 2 non-tech routes:
    - `/admin/ml` (`app/admin/ml/page.tsx`, `ml-client.tsx`): status, auto-learn toggle/interval (`PATCH /api/admin/ml/auto-learn`), and manual trigger (`POST /api/admin/ml/train` + 2.5s polling on `GET /api/admin/ml/train/status`).
    - `/admin/ml/day-goi-y` (`app/admin/ml/day-goi-y/page.tsx`, `ml-curation.tsx`): 4 tabs (`Tag`, `Mua kèm`, `Nổi bật`, `Tìm kiếm`) backed by `/api/admin/ml/tags*` and `/api/admin/ml/curation*`. Tag checkboxes auto-save immediately on toggle; all 4 tabs use bounded internal scroll (`max-h-[480px]`).
  - `/admin/san-pham` (`products-client.tsx`) loads `api.admin.mlTags()` and submits `tagIds` on product create/update.
  - Do **not** re-introduce technical ML UI (dataset CSV upload/download, manual model reload, `serviceUrl`, raw metrics JSON, per-feature on/off toggles, or `/admin/ml/xem-thu`).
- **React 19 / ESLint**: Avoid calling `setState` synchronously inside `useEffect` bodies (`react-hooks/set-state-in-effect`); schedule initial async fetches via `queueMicrotask(() => void ...)`.
- **Verification**: Whenever adding or deleting routes under `app/`, run `npx next typegen` (clear `.next/types` if a deleted route lingers), `npx tsc --noEmit`, and `npx eslint` on touched files.
