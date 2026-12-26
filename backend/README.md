# TalentLens backend

## Run
1. Back up your database first: `mongodump --db talentlens --out backup`
2. Copy your existing `.env` into this folder (see `.env.example` for all settings).
3. `npm ci`
4. `npm run dev` (or `npm run build` then `npm start`)

`npm run verify:db` prints counts, candidate names and relationships (read-only).
`npm test` needs a local MongoDB; it only uses and drops `talentlens_test`.

## Data
- Existing data is not deleted or rewritten. Old ranking rows stay in `rankinghistories`
  and are listed at `/api/ranking-history`; they are not part of the new ranking table,
  because they have no job or email and their names may be wrong.
- Original resume files are saved in `storage/` (set `STORAGE_DIR` to change).

## Not yet built
Login and roles (do not expose this API to a network until then), the 0-100 ATS engine,
dashboard, redesign, comparison, assistant and exports.
