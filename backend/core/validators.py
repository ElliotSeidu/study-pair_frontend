import re

from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

CONTROL_CHARS = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
EMAIL_RE = re.compile(r"^[a-z0-9._%+\-]{1,64}@([a-z0-9.\-]{1,189})$")
PHONE_RE = re.compile(r"^0\d{9}$")
COURSE_CODE_RE = re.compile(r"^[A-Z0-9][A-Z0-9 ]{1,18}[A-Z0-9]$")
TIME_RE = re.compile(r"^\d{1,2}(:\d{2})?\s?(AM|PM)?$", re.I)
WA_CODE_RE = re.compile(r"^[A-Za-z0-9_\-]{5,64}$")
WA_URL_RE = re.compile(r"^https://chat\.whatsapp\.com/([A-Za-z0-9_\-]{5,64})/?(\?.*)?$")


def clean_text(value: str) -> str:
    """Trim and reject control characters (log/terminal injection, odd unicode tricks)."""
    value = (value or "").strip()
    if CONTROL_CHARS.search(value):
        raise serializers.ValidationError("Contains invalid characters.")
    return value


def validate_knust_email(value: str) -> str:
    value = clean_text(value).lower()
    m = EMAIL_RE.match(value)
    if not m or m.group(1) not in settings.ALLOWED_EMAIL_DOMAINS:
        raise serializers.ValidationError("Please enter a valid @st.knust.edu.gh email")
    return value


def validate_new_password(value: str, user=None) -> str:
    if len(value) > 128:
        raise serializers.ValidationError("Password is too long.")
    if not (re.search(r"[a-z]", value) and re.search(r"[A-Z]", value) and re.search(r"\d", value)):
        raise serializers.ValidationError("Include an uppercase letter, lowercase letter, and a number")
    try:
        validate_password(value, user)
    except DjangoValidationError as exc:
        raise serializers.ValidationError(list(exc.messages))
    return value


def normalize_phone(value: str) -> str:
    digits = re.sub(r"[\s\-]", "", clean_text(value))
    if not PHONE_RE.match(digits):
        raise serializers.ValidationError("Enter a valid Ghanaian number, e.g. 024 123 4567")
    return digits


def normalize_course_code(value: str) -> str:
    value = re.sub(r"\s+", " ", clean_text(value).upper())
    if not COURSE_CODE_RE.match(value):
        raise serializers.ValidationError("Enter a valid course code, e.g. MATH 251")
    return value


def normalize_time(value: str) -> str:
    value = clean_text(value).upper()
    if not TIME_RE.match(value):
        raise serializers.ValidationError("Use a time like 10:00 AM")
    return value


def normalize_whatsapp_group(value: str) -> str:
    """Accepts a bare invite code or a chat.whatsapp.com URL; stores only the canonical https URL."""
    value = clean_text(value)
    if not value:
        return ""
    m = WA_URL_RE.match(value)
    code = m.group(1) if m else (value if WA_CODE_RE.match(value) else None)
    if not code:
        raise serializers.ValidationError("Enter a valid WhatsApp group link (e.g. https://chat.whatsapp.com/...)")
    return f"https://chat.whatsapp.com/{code}"
