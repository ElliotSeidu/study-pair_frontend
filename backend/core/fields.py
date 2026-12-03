from django.db import models

from . import crypto


class EncryptedTextField(models.TextField):
    """Stores text as Fernet ciphertext; transparently decrypted on read. Not searchable (use a blind index)."""

    def get_prep_value(self, value):
        value = super().get_prep_value(value)
        if value is None or value == "":
            return value
        return crypto.encrypt(str(value))

    def from_db_value(self, value, expression, connection):
        if value is None or value == "":
            return value
        return crypto.decrypt(value)
