import uuid

from django.conf import settings
from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.db import models
from django.db.models import Q

from . import crypto
from .fields import EncryptedTextField


class UserManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, email, password, full_name, reference_id="", **extra):
        if not email or not password:
            raise ValueError("Email and password are required.")
        user = self.model(**extra)
        user.set_email(email)
        user.full_name = full_name.strip()
        user.set_reference_id(reference_id)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def get_by_natural_key(self, email_hash):
        return self.get(email_hash=email_hash)

    def by_email(self, email):
        return self.filter(email_hash=crypto.blind_index(email, "email")).first()


class User(AbstractBaseUser):
    """Account. Email, name, phone and index number are encrypted at rest; email/index number have blind indexes."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email_hash = models.CharField(max_length=64, unique=True, editable=False)
    email_enc = EncryptedTextField()
    full_name = EncryptedTextField()
    reference_id_enc = EncryptedTextField(blank=True, default="")
    reference_id_hash = models.CharField(max_length=64, unique=True, null=True, blank=True, editable=False)
    phone = EncryptedTextField(blank=True, default="")
    program = models.CharField(max_length=120, blank=True, default="")
    level = models.CharField(max_length=10, blank=True, default="")
    profile_complete = models.BooleanField(default=False)
    is_admin = models.BooleanField(default=False)  # set only from the command line, never via the API
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    USERNAME_FIELD = "email_hash"
    REQUIRED_FIELDS = []
    objects = UserManager()

    @property
    def email(self):
        return self.email_enc

    def set_email(self, value):
        value = value.strip().lower()
        self.email_enc = value
        self.email_hash = crypto.blind_index(value, "email")

    def set_reference_id(self, value):
        value = (value or "").strip()
        self.reference_id_enc = value
        self.reference_id_hash = crypto.blind_index(value, "reference") if value else None

    @property
    def is_tutor(self):
        return self.applications.filter(status="approved").exists()

    @property
    def role(self):
        if self.is_admin:
            return "admin"
        return "tutor" if self.is_tutor else "student"

    def __str__(self):  # never put PII in logs / admin
        return f"user:{self.id}"


class TutorApplication(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending"
        APPROVED = "approved"
        REJECTED = "rejected"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    applicant = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="applications")
    code = models.CharField(max_length=20)
    title = models.CharField(max_length=120)
    justification = models.TextField(max_length=1000)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    review_note = models.CharField(max_length=300, blank=True, default="")
    reviewed_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["applicant", "code"], condition=Q(status__in=["pending", "approved"]), name="one_open_application_per_course"),
        ]


class Course(models.Model):
    class Format(models.TextChoices):
        IN_PERSON = "in-person"
        VIRTUAL = "virtual"

    class SessionType(models.TextChoices):
        ONE = "1-on-1"
        GROUP = "group"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tutor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="courses")
    application = models.OneToOneField(TutorApplication, on_delete=models.PROTECT, related_name="course")
    code = models.CharField(max_length=20)
    title = models.CharField(max_length=120)
    description = models.TextField(max_length=600)
    format = models.CharField(max_length=10, choices=Format.choices, default=Format.IN_PERSON)
    place = models.CharField(max_length=120)
    time_text = models.CharField(max_length=120)
    type = models.CharField(max_length=10, choices=SessionType.choices, default=SessionType.ONE)
    max_spots = models.PositiveSmallIntegerField(default=1)
    whatsapp_group_link = EncryptedTextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [models.UniqueConstraint(fields=["tutor", "code"], name="one_course_per_tutor_code")]


DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]


class AvailabilitySlot(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tutor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="slots")
    day = models.CharField(max_length=10, choices=[(d, d) for d in DAYS])
    start = models.CharField(max_length=20)
    end = models.CharField(max_length=20)
    type = models.CharField(max_length=10, choices=Course.SessionType.choices, default=Course.SessionType.ONE)
    max_spots = models.PositiveSmallIntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]


class SessionRequest(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending"
        ACCEPTED = "accepted"
        REJECTED = "rejected"
        CANCELLED = "cancelled"
        COMPLETED = "completed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="requests_made")
    tutor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="requests_received")
    course = models.ForeignKey(Course, null=True, blank=True, on_delete=models.SET_NULL, related_name="requests")
    slot = models.ForeignKey(AvailabilitySlot, null=True, blank=True, on_delete=models.SET_NULL, related_name="requests")
    course_label = models.CharField(max_length=160)
    when_text = models.CharField(max_length=80)
    type = models.CharField(max_length=10, choices=Course.SessionType.choices)
    format = models.CharField(max_length=10, choices=Course.Format.choices, default=Course.Format.IN_PERSON)
    place = models.CharField(max_length=120, blank=True, default="")
    topic = EncryptedTextField(blank=True, default="")
    message = EncryptedTextField(blank=True, default="")
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    reason = models.CharField(max_length=300, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["student", "slot"], condition=Q(status__in=["pending", "accepted"]), name="one_open_request_per_slot"),
        ]


class Notification(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications")
    type = models.CharField(max_length=10)  # accepted | rejected | reminder | system | message
    title = models.CharField(max_length=120)
    message = models.CharField(max_length=500)  # plain text; the client never renders it as HTML
    audience = models.CharField(max_length=10, blank=True, default="")  # "tutor" => shown in tutor mode only
    request = models.ForeignKey(SessionRequest, null=True, blank=True, on_delete=models.CASCADE, related_name="notifications")
    unread = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
