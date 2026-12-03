"""Field-level encryption and blind indexes.

- Values are encrypted with Fernet (AES-128-CBC + HMAC-SHA256, authenticated) using keys derived
  with HKDF from FIELD_ENCRYPTION_KEYS. MultiFernet enables key rotation: put the new secret first.
- A blind index (HMAC-SHA256 with a separate key) lets us look rows up by email / index number and
  enforce uniqueness without storing the plaintext.
"""
import base64
import hashlib
import hmac
from functools import lru_cache

from cryptography.fernet import Fernet, InvalidToken, MultiFernet
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from django.conf import settings


def _fernet(secret: str) -> Fernet:
    key = HKDF(algorithm=hashes.SHA256(), length=32, salt=b"studypair-field-encryption-v1", info=b"fernet").derive(secret.encode())
    return Fernet(base64.urlsafe_b64encode(key))


@lru_cache(maxsize=1)
def _multi() -> MultiFernet:
    return MultiFernet([_fernet(s) for s in settings.FIELD_ENCRYPTION_KEYS])


@lru_cache(maxsize=1)
def _index_key() -> bytes:
    return hashlib.sha256(b"studypair-blind-index-v1:" + settings.BLIND_INDEX_KEY.encode()).digest()


def encrypt(text: str) -> str:
    return _multi().encrypt(text.encode("utf-8")).decode("ascii")


def decrypt(token: str) -> str:
    try:
        return _multi().decrypt(token.encode("ascii")).decode("utf-8")
    except InvalidToken as exc:  # wrong/rotated-out key or tampered data: fail loudly, never leak
        raise ValueError("Could not decrypt a stored value (check FIELD_ENCRYPTION_KEYS).") from exc


def blind_index(value: str, purpose: str) -> str:
    normalized = value.strip().lower()
    return hmac.new(_index_key(), f"{purpose}:{normalized}".encode("utf-8"), hashlib.sha256).hexdigest()
