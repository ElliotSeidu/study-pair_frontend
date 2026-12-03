"""Throttles, permissions and the sign-in lockout."""
from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.core.cache import cache
from rest_framework.permissions import BasePermission
from rest_framework.throttling import AnonRateThrottle, UserRateThrottle


class LoginThrottle(AnonRateThrottle):
    scope = "login"


class SignupThrottle(AnonRateThrottle):
    scope = "signup"


class WriteThrottle(UserRateThrottle):
    scope = "write"


class IsAdminRole(BasePermission):
    """Server-side admin check. The `is_admin` flag cannot be set through the API."""

    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.is_active and u.is_admin)


# ---- sign-in lockout (per account, shared across workers through the DB cache) ----
def _fail_key(email_hash):
    return f"login-fail:{email_hash}"


def _lock_key(email_hash):
    return f"login-lock:{email_hash}"


def is_locked(email_hash) -> bool:
    return bool(cache.get(_lock_key(email_hash)))


def register_failure(email_hash):
    key = _fail_key(email_hash)
    count = (cache.get(key) or 0) + 1
    cache.set(key, count, settings.LOGIN_LOCKOUT_SECONDS)
    if count >= settings.LOGIN_MAX_FAILURES:
        cache.set(_lock_key(email_hash), 1, settings.LOGIN_LOCKOUT_SECONDS)


def clear_failures(email_hash):
    cache.delete(_fail_key(email_hash))
    cache.delete(_lock_key(email_hash))


_DUMMY_HASH = None


def burn_password_time(password: str):
    """Hash-check against a dummy so unknown emails take as long as real ones (no timing oracle)."""
    global _DUMMY_HASH
    if _DUMMY_HASH is None:
        _DUMMY_HASH = make_password("studypair-dummy-password")
    check_password(password, _DUMMY_HASH)
