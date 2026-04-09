# RoleFit Bug Fix Tasks

## Bug: `invalid input syntax for type integer: "0.8"` (also `"0.75"`, `"0.85"`)

**Triggered when**: User clicks **Generate Tailored Resume**

---

## True Root Cause (Found Session 3)

The actual culprit was the **frontend Next.js API route**, NOT the backend service.

| Layer | File | Issue |
|-------|------|-------|
| Frontend Route | `frontend/src/app/api/tailor/route.js` line 198 | Inserts `tailoredAtsResult.ats_score` directly into DB — raw float, no conversion |
| Frontend AI | `frontend/src/lib/ai/atsScorer.js` | Prompt said `"ats_score": number` — Ollama returned 0.8 |
| Database | `backend/database/schema.sql` | `ats_score INTEGER` — cannot store floats |

> The backend `services/tailor.service.js` was **never called** by the UI. The frontend has its own full pipeline with direct DB access.

---

## Tasks & Steps

- [x] **Step 1** — Identify that the error comes from `frontend/src/app/api/tailor/route.js`, not the backend service.
- [x] **Step 2** — Add a `toAtsInt()` helper function at the top of `route.js` that safely converts any float/string/int to a 0–100 integer.
- [x] **Step 3** — Replace `tailoredAtsResult.ats_score || 0` with `toAtsInt(tailoredAtsResult.ats_score)` in the INSERT query.
- [x] **Step 4** — Update `frontend/src/lib/ai/atsScorer.js` prompt to say `"ats_score": integer between 0 and 100` so Ollama sends integers from the start.
- [x] **Step 5** — Verify: re-run Generate Tailored Resume and confirm no DB error.

---

## End Goal

- ✅ `Generate Tailored Resume` completes without `invalid input syntax for type integer` errors
- ✅ `ats_score` stored as a clean integer (e.g. `80`) in the `tailored_resumes` table
- ✅ ATS score displays correctly in the frontend dashboard

---

## Files Changed

| File | Change |
|------|--------|
| `frontend/src/app/api/tailor/route.js` | Added `toAtsInt()` helper; replaced raw float insert |
| `frontend/src/lib/ai/atsScorer.js` | Updated prompt to request integer 0–100 |
| `backend/services/tailor.service.js` | Also hardened (was never called by UI, but is correct now) |
| `backend/ai/atsScorer.js` | Also updated prompt as precaution |
