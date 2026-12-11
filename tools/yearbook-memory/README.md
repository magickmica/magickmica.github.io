# Yearbook Memory (Cloudflare Worker)

A **separate**, small Worker that remembers finished years for 24 hours, so the
next person who opens the same handle (on any device) gets it instantly.
It does **not** replace or change `wrapped-relay`. If it isn't set up, or it's
down, the pages read Substack exactly as before.

Used by: `senior.html`, `constellation.html`, `signatures.html`.

## Set it up (about 5 minutes, in the Cloudflare dashboard)

1. **Make the storage.** Go to **Storage & Databases → KV → Create** (or
   "Create namespace"). Name it `yearbook-memory` and create it.
2. **Make the Worker.** Go to **Workers & Pages → Create → Create Worker**
   (the "Hello World" starter is fine). Name it exactly **`yearbook-memory`**,
   then **Deploy**.
3. **Paste the code.** Open the new Worker → **Edit code**. Delete everything,
   paste all of `worker.js` from this folder, then **Deploy**.
4. **Connect the storage.** In the Worker, go to **Settings → Bindings → Add →
   KV namespace**. Variable name: **`MEM`** (capital letters). KV namespace:
   `yearbook-memory`. Save (and Deploy if it asks).
5. **Check it.** Open
   `https://yearbook-memory.magickmica.workers.dev/health`.
   You should see `{"ok":true,"kv":true}`.
   `"kv":false` means step 4 is missing or the variable isn't named `MEM`.

That's it: no change in the pages is needed. They already look for this address.

## What it does

- `GET /m?k=notes:2026:handle` → the saved notes for that year (gzipped JSON) or 404.
- `GET /m?k=sign:2026:handle` → a saved Yearbook Signatures book, or 404.
- `POST /m?k=...` → save. Before saving, it asks Substack that the handle and
  the user id belong together, and that the newest notes in the upload are really
  on that person's notes feed. A key can only be re-saved after an hour.
- Only pages on `magickmica.github.io` (and `localhost:8000` for testing) can use it.
- Everything expires after 24 hours.
- `?fresh=1` on any of the three pages skips the memory and re-reads Substack.

## Free plan limits

KV on the free plan allows about 100,000 reads and 1,000 writes a day. Each save
uses 2 writes, so roughly 500 saved years a day. If the limit is hit, saving just
stops for the day. The pages keep working.
