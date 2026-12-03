import getpass

from django.core.management.base import BaseCommand, CommandError

from core import validators as v
from core.models import User


class Command(BaseCommand):
    help = "Create (or promote) an admin account. Admin rights can only be granted here, never through the API."

    def add_arguments(self, parser):
        parser.add_argument("--email", required=True)
        parser.add_argument("--name", default="StudyPair Admin")

    def handle(self, *args, email, name, **opts):
        email = email.strip().lower()
        password = __import__("os").environ.get("ADMIN_PASSWORD") or getpass.getpass("Admin password: ")
        try:
            v.validate_new_password(password)
        except Exception as exc:  # noqa: BLE001
            raise CommandError(str(exc))
        user = User.objects.by_email(email)
        if user:
            user.set_password(password)
            user.is_admin = True
        else:
            user = User.objects.create_user(email, password, name, reference_id="")
            user.is_admin = True
        user.profile_complete = True
        user.save()
        self.stdout.write(self.style.SUCCESS("Admin account ready."))
