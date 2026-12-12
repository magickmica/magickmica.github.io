# SUBSTACK WRAPPED relay

`wrapped.html` reads Substack's public data (profiles, notes, post archives). Substack doesn't let other websites read that data straight from a visitor's browser, so the page needs a small relay in between.

Out of the box the page uses free public relays (allorigins, codetabs). They work, but they are shared by thousands of sites, so they are sometimes slow or busy. Your own relay is free, faster and more reliable.

## Set up your own relay (about 5 minutes, free)

1. Sign in at <https://dash.cloudflare.com> (a free account is fine).
2. Go to **Workers & Pages → Create → Create Worker**. Name it something like `wrapped-relay` and press **Deploy**.
3. Press **Edit code**, delete what's there, paste in everything from `worker.js` in this folder, and press **Deploy** again.
4. Copy the worker's address, which looks like `https://wrapped-relay.YOURNAME.workers.dev`.
5. In `wrapped.html`, put that address in the `var WORKER = ''` line. (Magick Mica's is already set: `https://wrapped-relay.magickmica.workers.dev`.)

That's it. The page will try your relay first and only fall back to the public ones if yours doesn't answer. Cloudflare's free plan allows 100,000 requests a day, and the relay caches each answer for 15 minutes.

## What the relay will and won't do

It only fetches `substack.com` and `*.substack.com` addresses under `/api/v1/`, only for GET requests, and only for pages on `magickmica.github.io` (plus localhost for testing). Anyone trying to use it for other sites gets turned away.

## Shared trip memory for the Time Travel Machine (optional, free)

With this, the pages any trip reads (any handle, any date) are kept for a week and shared by every visitor and every date. A later trip for the same person only reads the newest stretch from Substack, then joins the remembered pages.

1. In Cloudflare, go to **Storage & Databases → KV → Create** (older dashboards: **Workers & Pages → KV**). Name it `trips` and create it.
2. Open the `wrapped-relay` worker → **Settings → Bindings → Add → KV namespace**. Set the variable name to exactly `TRIPS`, pick the `trips` namespace, and save.
3. Press **Edit code**, paste in the latest `worker.js`, and press **Deploy**.

Without the `TRIPS` binding the relay works exactly as before; it just doesn't remember trips. The free plan allows 1,000 saves and 100,000 reads a day, far more than this needs.
