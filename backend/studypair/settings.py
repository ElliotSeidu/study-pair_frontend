"""
StudyPair API settings.

Security posture (see backend/README.md for the full list):
- DEBUG is OFF unless DJANGO_DEBUG=1; every secret is required from the environment in production.
- Session cookies are HttpOnly + Secure + SameSite=Lax; CSRF is enforced on every unsafe request.
- The browser talks to this API same-origin through the Vercel `/api` rewrite, so no CORS is enabled.
- Passwords are hashed with Argon2; PII columns are encrypted at rest (core/crypto.py).
- Django admin is not installed; admin accounts are created from the command line only.
"""
import os
from pathlib import Path

import dj_database_url
from django.core.exceptions import ImproperlyConfigured

BASE_DIR = Path(__file__).resolve().parent.parent


def env(name, default=None, required_in_prod=False):
    value = os.environ.get(name, default)
    if required_in_prod and not DEBUG and not value:
        raise ImproperlyConfigured(f"Environment variable {name} is required in production.")
    return value


def env_list(name, default=""):
    return [v.strip() for v in os.environ.get(name, default).split(",") if v.strip()]


DEBUG = os.environ.get("DJANGO_DEBUG", "0") == "1"
TESTING = os.environ.get("DJANGO_TESTING", "0") == "1"

SECRET_KEY = env("DJANGO_SECRET_KEY", "dev-insecure-secret-key-change-me" if DEBUG or TESTING else None, required_in_prod=True)
if not SECRET_KEY:
    raise ImproperlyConfigured("DJANGO_SECRET_KEY is required.")

# Field-level encryption secrets. First key encrypts; all keys decrypt (rotation: prepend a new key).
FIELD_ENCRYPTION_KEYS = env_list("FIELD_ENCRYPTION_KEYS", "dev-field-key" if DEBUG or TESTING else "")
BLIND_INDEX_KEY = env("BLIND_INDEX_KEY", "dev-blind-index-key" if DEBUG or TESTING else "", required_in_prod=True)
if not FIELD_ENCRYPTION_KEYS:
    raise ImproperlyConfigured("FIELD_ENCRYPTION_KEYS is required.")
for _k in FIELD_ENCRYPTION_KEYS + [BLIND_INDEX_KEY]:
    if not (DEBUG or TESTING) and len(_k) < 32:
        raise ImproperlyConfigured("Encryption secrets must be at least 32 characters in production.")

ALLOWED_HOSTS = env_list("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1,testserver" if DEBUG or TESTING else "")
render_host = os.environ.get("RENDER_EXTERNAL_HOSTNAME")  # set automatically by Render
if render_host and render_host not in ALLOWED_HOSTS:
    ALLOWED_HOSTS.append(render_host)
if not (DEBUG or TESTING) and not ALLOWED_HOSTS:
    raise ImproperlyConfigured("DJANGO_ALLOWED_HOSTS is required in production.")

# Origins allowed to submit unsafe requests (the Vercel frontend). Exact origins only.
CSRF_TRUSTED_ORIGINS = env_list("CSRF_TRUSTED_ORIGINS", "http://localhost:5173" if DEBUG else "")

INSTALLED_APPS = [
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "rest_framework",
    "core",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "core.middleware.ApiSecurityHeadersMiddleware",
]

ROOT_URLCONF = "studypair.urls"
WSGI_APPLICATION = "studypair.wsgi.application"
TEMPLATES = []  # JSON API only

AUTH_USER_MODEL = "core.User"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

DATABASES = {
    "default": dj_database_url.config(
        default=f"sqlite:///{BASE_DIR / 'db.sqlite3'}",
        conn_max_age=600,
        ssl_require=not (DEBUG or TESTING) and bool(os.environ.get("DATABASE_URL")),
    )
}

# Shared throttle / lockout state across workers (a DB cache, created by `createcachetable`).
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.db.DatabaseCache" if not TESTING else "django.core.cache.backends.locmem.LocMemCache",
        "LOCATION": "studypair_cache",
    }
}

PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.Argon2PasswordHasher",
    "django.contrib.auth.hashers.PBKDF2PasswordHasher",  # verify-only fallback for upgrades
]
if TESTING:  # fast hashing keeps the test suite quick; never enabled elsewhere
    PASSWORD_HASHERS.insert(0, "django.contrib.auth.hashers.MD5PasswordHasher")

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 8}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-gb"
TIME_ZONE = "UTC"
USE_I18N = False
USE_TZ = True

# ---- sessions & CSRF cookies ----
SESSION_ENGINE = "django.contrib.sessions.backends.db"
SESSION_COOKIE_NAME = "sp_session"
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
SESSION_COOKIE_SECURE = not DEBUG
SESSION_COOKIE_AGE = 60 * 60 * 24 * 7
SESSION_SAVE_EVERY_REQUEST = False
CSRF_COOKIE_NAME = "csrftoken"
CSRF_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_HTTPONLY = False  # the SPA reads it to send X-CSRFToken (same-origin only)
CSRF_COOKIE_AGE = 60 * 60 * 24 * 7

# ---- transport & headers ----
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_SSL_REDIRECT = not (DEBUG or TESTING)
SECURE_REDIRECT_EXEMPT = [r"^healthz/?$"]
SECURE_HSTS_SECONDS = 0 if (DEBUG or TESTING) else 60 * 60 * 24 * 365
SECURE_HSTS_INCLUDE_SUBDOMAINS = not (DEBUG or TESTING)
SECURE_HSTS_PRELOAD = False
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "same-origin"
SECURE_CROSS_ORIGIN_OPENER_POLICY = "same-origin"
X_FRAME_OPTIONS = "DENY"
USE_X_FORWARDED_HOST = False
DATA_UPLOAD_MAX_MEMORY_SIZE = 64 * 1024  # JSON bodies only; no uploads
FILE_UPLOAD_MAX_MEMORY_SIZE = 64 * 1024

# ---- Django REST framework ----
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ["rest_framework.authentication.SessionAuthentication"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PARSER_CLASSES": ["rest_framework.parsers.JSONParser"],
    "DEFAULT_THROTTLE_CLASSES": ["rest_framework.throttling.AnonRateThrottle", "rest_framework.throttling.UserRateThrottle"],
    "DEFAULT_THROTTLE_RATES": {
        "anon": "60/min",
        "user": "300/min",
        "login": "10/min",
        "signup": "5/hour",
        "write": "60/min",
    },
    "NUM_PROXIES": int(os.environ.get("NUM_PROXIES", "2")),  # Vercel -> Render
    "EXCEPTION_HANDLER": "core.exceptions.api_exception_handler",
}

# Brute-force protection for sign-in (per account, independent of IP)
LOGIN_MAX_FAILURES = 5
LOGIN_LOCKOUT_SECONDS = 15 * 60

# Sign-up is limited to KNUST addresses
ALLOWED_EMAIL_DOMAINS = env_list("ALLOWED_EMAIL_DOMAINS", "st.knust.edu.gh,studypair.knust.edu.gh")

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "root": {"handlers": ["console"], "level": "INFO"},
    "loggers": {"django.security": {"handlers": ["console"], "level": "WARNING", "propagate": False}},
}
