# StudyPair API (Django + DRF)

JSON API for the React app. In production the browser only talks to its **own origin** (`/api/*`): Vercel rewrites that path to this service, so session cookies are first-party and no CORS is enabled.

## Run locally
```powershell
cd backend
python -m venv .venv ; .\.venv\Scripts\pip install -r requirements.txt
$env:DJANGO_DEBUG = "1"
.\.venv\Scripts\python manage.py migrate
.\.venv\Scripts\python manage.py createcachetable
.\.venv\Scripts\python manage.py seed_demo      # dev only: demo student / tutor / admin
.\.venv\Scripts\python manage.py runserver 8000
# in another terminal, from the repo root:  npm run dev   (Vite proxies /api to :8000)
```
Tests: `$env:DJANGO_TESTING="1"; .\.venv\Scripts\python manage.py test core`

Create a real admin (the only way to get admin rights; never possible through the API):
`python manage.py create_admin --email you@studypair.knust.edu.gh` (prompts for the password, or set `ADMIN_PASSWORD`).

## Security model
| Area | What is done |
|---|---|
| Passwords | Argon2id hashing, Django validators + upper/lower/digit rule, 128-char cap (no hash-DoS) |
| Brute force | 10 sign-ins/min/IP, plus **per-account lockout** (5 failures → 15 min) shared across workers; constant-time dummy hash for unknown emails |
| Enumeration | One generic message for unknown email vs wrong password |
| Sessions | HttpOnly, Secure, SameSite=Lax cookie; key rotated on login (no fixation); 7-day expiry; no tokens in JavaScript |
| CSRF | Enforced on every unsafe request, including login/signup; token via `/api/auth/csrf/` |
| Authorization | Object-level: every query is scoped to the caller; other people's ids return 404; admin checked server-side; `is_admin` unreachable from the API |
| Mass assignment | Strict input serializers reject unknown fields (`role`, `status`, `is_admin`, ...) |
| State machine | Tutors accept/decline pending requests only; students cancel only their own pending ones; reviews once, by admin only; courses only from an approved application |
| Privacy | Phone numbers are shared only after a tutor accepts, and only with the other party; tutor listings never include contact details; WhatsApp links only after acceptance |
| Encryption at rest | Email, name, index number, phone, request topic/message and group links are Fernet-encrypted (AES + HMAC). Email/index number get HMAC blind indexes for lookup and uniqueness. Postgres is TLS-only and encrypted at rest by Render |
| Input | Validation + control-character rejection, KNUST-only email domains, WhatsApp links limited to `https://chat.whatsapp.com/…`, body size cap |
| Output | Notifications are plain text (the app no longer renders server text as HTML); JSON-only renderer; `Cache-Control: no-store`; restrictive CSP |
| Transport | HTTPS redirect, HSTS (1 year), nosniff, frame-deny, `same-origin` referrer/opener/resource policies |
| Surface | Django admin not installed; no browsable API; demo accounts exist only after `seed_demo`, which refuses to run unless `DJANGO_DEBUG=1` |
| Secrets | All from environment; the app refuses to start in production without them |
| Dependencies | Pinned; `pip-audit` clean at time of writing |

### Key management (important)
`FIELD_ENCRYPTION_KEYS` and `BLIND_INDEX_KEY` **must be backed up outside Render**. If they are lost, encrypted data cannot be read. To rotate the encryption key, prepend a new secret: `FIELD_ENCRYPTION_KEYS=new,old` (existing rows still decrypt; they are re-encrypted with the new key when next saved). `BLIND_INDEX_KEY` must never change after launch.

### Known limits
- Email ownership is **not verified** (needs an email provider). Anyone can register any `@st.knust.edu.gh` address that is not taken yet. Add email verification before relying on identity.
- Tutor ratings/reviews do not exist yet (the UI hides ratings).
- The admin dashboard's Users / Reports / Settings tabs are still static mock content; Applications is live.

## Deploy (Render)
`render.yaml` at the repo root defines the web service + Postgres. After the first deploy set `CSRF_TRUSTED_ORIGINS` to the exact Vercel origin, and point the rewrite in `vercel.json` at the service URL.
