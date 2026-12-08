# BestNote API (as implemented by `server.js`, v2.1.0)

Base URL: `https://bestnote-production.up.railway.app` (JSON in/out, `Cache-Control: no-store`).

> **How this was verified.** The build sandbox could not reach the Railway host (egress proxy answered 403),
> so every shape below was captured by running the real `server.js` from `tasosthd/bestnote` locally and
> calling it with curl using a throwaway account, and cross-checked against `public/app.js`. Run
> `npm run api:probe -- https://bestnote-production.up.railway.app` from a machine that can reach Railway to
> re-verify against the live deployment (see `scripts/api-probe.js`).

## Session

* Cookie `sid` (HttpOnly, SameSite=Lax, Secure on https, 30 days). Set by `/api/signup` and `/api/login`, cleared by `/api/logout`.
* Every non-GET request that carries an `Origin` header must have `new URL(origin).host === Host`, otherwise `403 {"error":"forbidden"}`.
  The desktop gateway therefore always sends `Origin: <backend origin>`.
* Unauthenticated calls to anything but signup/login/stripe webhook/public share return `401 {"error":"unauthorized"}`.

## User object (`pub()`)

```json
{ "id": "uuid", "email": "a@b.co", "name": "Probe", "settings": { }, "plan": "pro|free",
  "billing": false, "canManage": false, "price": "€3 / month", "freeNotes": 100 }
```

`billing=false` means Stripe is not configured and everyone is `pro`.

## Note object (wire format)

```json
{ "id": "[A-Za-z0-9_-]{1,40}", "folder": "" , "deleted": 0, "title": "<=200", "body": "<=300000",
  "color": 0, "pinned": false, "created": 1700000000000, "updated": 1700000000000 }
```

* `deleted` is `0` or a ms timestamp (Recently Deleted keeps notes 30 days client-side).
* `body`: `"<!--h-->" + html` (rich text), legacy plain text, or `"LOCK1:" + b64(salt) + "." + b64(iv) + "." + b64(ct)` (locked, PBKDF2-SHA256 250k + AES-256-GCM, produced client-side; the server never sees plaintext).
* Timestamps are clamped to `now + 24h`.

## Endpoints

| Method + path | Body | Success | Errors |
|---|---|---|---|
| `POST /api/signup` | `{email,password(8-200),name?}` | `201 {user}` + `Set-Cookie sid` | `400 invalid_email|weak_password`, `409 email_taken`, `429 rate_limited` |
| `POST /api/login` | `{email,password}` | `200 {user}` + `Set-Cookie sid` | `401 bad_credentials`, `429 rate_limited` |
| `POST /api/logout` | – | `200 {ok:true}` + cookie cleared | – |
| `GET /api/me` | – | `200 {user}` | `401 unauthorized` |
| `GET /api/notes` | – | `200 {notes:[Note]}` (sorted by `updated` desc, includes deleted) | 401 |
| `POST /api/sync` | `{notes:[Note], deleted:[id]}` (max 5000 each) | `200 {notes:[Note]}` full server state after merge | `402 limit` (free plan > `freeNotes`), `413 too_large`, 401 |
| `PUT /api/notes/:id` | Note (id from path) | `200 {ok:true}` | `402 limit`, `413 too_large`, `400 invalid`, 401 |
| `DELETE /api/notes/:id` | – | `200 {ok:true}` | 401 |
| `PUT /api/settings` | flat object, ≤40 keys of bool/number/short string (`folders` ≤4000 chars) | `200 {ok:true}` | `400 invalid` |
| `POST /api/files` | raw bytes (≤8 MB), header `x-file-name: encodeURIComponent(name)` | `200 {id,name,type,size}` | `402 pro_required`, `413 quota|too_large`, `400 invalid` |
| `GET /api/files/:id` | – | file bytes (images inline, others attachment) | `404 not_found` |
| `GET /api/shares` | – | `200 {shares:[{token,noteId,mode}]}` | – |
| `PUT /api/notes/:id/share` | `{mode:"view"|"edit"}` | `200 {token,mode}` | `402 pro_required`, `400 locked`, `404 not_found` |
| `DELETE /api/notes/:id/share` | – | `200 {ok:true}` | – |
| `POST /api/billing/checkout` | – | `200 {url}` (Stripe Checkout) | `503 billing_off`, `409 already_pro`, `502 stripe` |
| `POST /api/billing/portal` | – | `200 {url}` (Stripe portal) | `400 no_customer` |
| `DELETE /api/account` | `{password}` | `200 {ok:true}` + cookie cleared | `401 bad_credentials` |
| `GET /api/public/:token[/files/:fid]` | – | public share (no auth) | `404` |
| `GET /healthz` | – | `ok` | – |

Sync semantics (`lib/db.js` `applySync` + client merge): server applies deletions, then upserts every sent note;
the response is the complete server list. The client keeps its local copy of a note when `local.updated > server.updated`.
Billing return URLs are `APP_URL/?upgraded=1` (success) and `APP_URL/` (cancel); the desktop app learns about the
return through the `bestnote://billing/return` link or by refreshing `/api/me` when the window regains focus.

## Rate limits

Login: 10 fails / 15 min per ip+email, 40 / 15 min per ip. Signup: 10 / hour / ip. `429 {"error":"rate_limited"}`.
