# AGENTS.md — Project Rules & Architecture

## 1. Tech Stack & Runtime
- **Runtime & Package Manager:** Bun (`bun.lock`). Always use `bun` commands (never `npm` or `yarn`).
- **Frontend:** React + TypeScript + Vite (`src/`, `index.html`, `vite.config.ts`).
- **Backend:** TypeScript server (`server.ts` + `server/`) using modular routes, controllers, models, services, and middleware.
- **UI/UX:** Mobile-first, RTL (Persian / Farsi) for an Iranian apothecary/herbal store.

## 2. Directory Map
- `src/types/shop.ts`: Shared frontend TypeScript interfaces and domain types.
- `src/components/`: UI components (Storefront, `BlendBuilder`, `TemperamentQuiz`, `AiAdvisorDrawer`, `CartDrawer`, `OrdersView`, `AdminDashboard`, modals).
- `src/utils/`: Pure frontend helpers (`shopHelpers.ts`, `temperamentQuiz.ts`) with colocated `.test.ts` files.
- `public/images/`: Static product and hero images. Do not rename or delete existing image paths.
- `server.ts`: Backend entry point.
- `server/routes/` & `server/controllers/`: REST API endpoints (`auth`, `product`, `order`, `shipping`, `ai`, `admin`).
- `server/models/`: Data schemas (`User`, `Product`, `Order`, `Review`, `AdminConfig`).
- `server/services/`: External integrations (`postexService.ts` for shipping).
- `server/utils/`: Core business logic (`blendPricing.ts`, `productFilter.ts`, `authUtils.ts`) with colocated `.test.ts` files.
- `server/data/`: Static/runtime data (`seedProducts.ts`, `iranCities.ts`, `runtimeStore.ts`).
- `server/middleware/authMiddleware.ts` & `server/config/database.ts`: Auth guards and DB setup.

## 3. Strict Coding & Domain Rules
- **Minimal diffs:** Edit only the files and functions directly required by the task. Do NOT refactor unrelated components or rename existing API routes, model fields, or CSS classes.
- **No unapproved dependencies:** Do not install new packages unless explicitly requested.
- **Keep Frontend/Backend contracts in sync:** Any change to API payloads or model fields in `server/models/` or `server/controllers/` must match `src/types/shop.ts` and the consuming components.
- **Protect business & static data:**
  - Never alter pricing/auth/filter logic in `server/utils/` without updating and passing their `.test.ts` files.
  - Do not break `server/data/iranCities.ts`, `server/data/seedProducts.ts`, or `server/services/postexService.ts`.
- **Language:** Write code, types, and comments in English; keep all user-facing UI strings, error messages, and invoices in natural Persian (RTL).

## 4. Workflow & Verification (Mandatory)
1. **Plan before editing:** For any multi-file change or new feature, first read the relevant files, present a concise plan (files to touch + logic changes), and wait for confirmation before editing.
2. **Verify after editing:** Run tests and type-checking to ensure zero regressions:
   - Run unit tests: `bun test`
   - Check TypeScript types: `bunx tsc --noEmit`
   - If frontend UI or imports changed, verify build: `bun run build`
3. **Fix your own errors:** If any test or type-check fails, inspect the terminal output and fix it before finishing.
