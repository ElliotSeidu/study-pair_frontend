from django.contrib.auth import authenticate, login, logout
from django.db import IntegrityError, transaction
from django.db.models import Count, Q
from django.http import JsonResponse
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from rest_framework import status
from rest_framework.exceptions import NotFound, PermissionDenied, Throttled, ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from . import crypto
from . import representations as rep
from . import serializers as ser
from .exceptions import FieldError
from .models import AvailabilitySlot, Course, Notification, SessionRequest, TutorApplication, User
from .security import (
    IsAdminRole,
    LoginThrottle,
    SignupThrottle,
    WriteThrottle,
    burn_password_time,
    clear_failures,
    is_locked,
    register_failure,
)

MAX_OPEN_APPLICATIONS = 20
MAX_SLOTS_PER_TUTOR = 50


def health(_request):
    return JsonResponse({"ok": True})


def field_error(field, message):
    return FieldError(field, message)


def notify(user, type_, title, message, audience="", request=None):
    Notification.objects.create(user=user, type=type_, title=title[:120], message=message[:500], audience=audience, request=request)


# ------------------------------------------------------------------ auth
class CsrfView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    @method_decorator(ensure_csrf_cookie)
    def get(self, request):
        return Response({"ok": True})


@method_decorator(csrf_protect, name="dispatch")
class SignupView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [SignupThrottle]

    def post(self, request):
        data = ser.SignupSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        d = data.validated_data
        if User.objects.by_email(d["email"]):
            raise field_error("email", "An account with this email already exists. Try signing in instead.")
        if User.objects.filter(reference_id_hash=crypto.blind_index(d["referenceId"], "reference")).exists():
            raise field_error("referenceId", "This index number is already registered to another account.")
        try:
            with transaction.atomic():
                user = User.objects.create_user(d["email"], d["password"], d["fullName"], d["referenceId"])
        except IntegrityError:
            raise field_error("email", "An account with this email already exists. Try signing in instead.")
        login(request, user, backend="django.contrib.auth.backends.ModelBackend")
        return Response(rep.me(user), status=status.HTTP_201_CREATED)


@method_decorator(csrf_protect, name="dispatch")
class LoginView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [LoginThrottle]

    GENERIC = "Incorrect email or password. Please try again."

    def post(self, request):
        data = ser.LoginSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        email = data.validated_data["email"].strip().lower()
        password = data.validated_data["password"]
        email_hash = crypto.blind_index(email, "email")

        if is_locked(email_hash):
            burn_password_time(password)
            raise Throttled(detail="Too many failed attempts. Please try again in 15 minutes.")

        user = authenticate(request, username=email_hash, password=password)
        if user is None:
            if not User.objects.filter(email_hash=email_hash).exists():
                burn_password_time(password)
            register_failure(email_hash)
            # One message for "no such account" and "wrong password": no account enumeration.
            raise field_error("password", self.GENERIC)

        clear_failures(email_hash)
        login(request, user)  # rotates the session key (no fixation)
        return Response(rep.me(user))


class LogoutView(APIView):
    def post(self, request):
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    def get(self, request):
        return Response(rep.me(request.user))

    def patch(self, request):
        data = ser.ProfileSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        d = data.validated_data
        u = request.user
        if "fullName" in d:
            u.full_name = d["fullName"]
        if "phone" in d:
            u.phone = d["phone"]
        if "course" in d:
            u.program = d["course"]
        if "level" in d:
            u.level = d["level"]
        u.profile_complete = True
        u.save()
        return Response(rep.me(u))


# ------------------------------------------------------------------ tutors (public to signed-in users)
def _tutor_payloads(tutor_ids=None):
    users = User.objects.filter(is_active=True, courses__isnull=False).distinct()
    if tutor_ids is not None:
        users = users.filter(id__in=tutor_ids)
    users = list(users)
    ids = [u.id for u in users]
    courses, slots = {}, {}
    for c in Course.objects.filter(tutor_id__in=ids).order_by("created_at"):
        courses.setdefault(c.tutor_id, []).append(c)
    slot_list = list(AvailabilitySlot.objects.filter(tutor_id__in=ids))
    for s in slot_list:
        slots.setdefault(s.tutor_id, []).append(s)
    accepted = dict(
        SessionRequest.objects.filter(slot__in=slot_list, status="accepted").values_list("slot").annotate(n=Count("id")).values_list("slot", "n")
    )
    return [rep.tutor(u, courses.get(u.id, []), slots.get(u.id, []), accepted) for u in users]


class TutorListView(APIView):
    def get(self, request):
        return Response(_tutor_payloads())


class TutorDetailView(APIView):
    def get(self, request, pk):
        items = _tutor_payloads([pk])
        if not items:
            raise NotFound("Tutor not found.")
        return Response(items[0])


# ------------------------------------------------------------------ applications
class ApplicationListView(APIView):
    def get_throttles(self):
        return [WriteThrottle()] if self.request.method == "POST" else super().get_throttles()

    def get(self, request):
        qs = TutorApplication.objects.select_related("applicant")
        if not request.user.is_admin:
            qs = qs.filter(applicant=request.user)
        return Response([rep.application(a, include_applicant=request.user.is_admin) for a in qs])

    def post(self, request):
        data = ser.ApplicationCreateSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        d = data.validated_data
        open_apps = TutorApplication.objects.filter(applicant=request.user, status__in=["pending", "approved"])
        if open_apps.count() >= MAX_OPEN_APPLICATIONS:
            raise ValidationError({"detail": "You have reached the application limit."})
        dup = open_apps.filter(code=d["code"]).first()
        if dup:
            msg = "You already have a pending application for this course" if dup.status == "pending" else "You're already approved to teach this course"
            raise field_error("code", msg)
        try:
            app = TutorApplication.objects.create(applicant=request.user, **d)
        except IntegrityError:
            raise field_error("code", "You already have an application for this course")
        return Response(rep.application(app), status=status.HTTP_201_CREATED)


class ApplicationDetailView(APIView):
    throttle_classes = [WriteThrottle]

    def delete(self, request, pk):
        app = TutorApplication.objects.filter(pk=pk, applicant=request.user).first()
        if not app:
            raise NotFound()
        if app.status != "pending":
            raise ValidationError({"detail": "Only pending applications can be withdrawn."})
        app.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ApplicationReviewView(APIView):
    permission_classes = [IsAdminRole]
    throttle_classes = [WriteThrottle]

    def patch(self, request, pk):
        data = ser.ApplicationReviewSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        d = data.validated_data
        with transaction.atomic():
            app = TutorApplication.objects.select_for_update().select_related("applicant").filter(pk=pk).first()
            if not app:
                raise NotFound()
            if app.status != "pending":
                raise ValidationError({"detail": "This application has already been reviewed."})
            app.status = d["status"]
            app.review_note = d.get("reviewNote", "")
            app.reviewed_by = request.user
            app.reviewed_at = timezone.now()
            app.save()
            label = f"{app.code} - {app.title}"
            if app.status == "approved":
                notify(app.applicant, "accepted", "Application Approved!", f"You're approved to teach {label}. Set up your sessions in My Courses.", "tutor")
            else:
                extra = f" Reason: {app.review_note}" if app.review_note else ""
                notify(app.applicant, "rejected", "Application Not Approved", f"Your application for {label} wasn't approved.{extra}", "tutor")
        return Response(rep.application(app, include_applicant=True))


# ------------------------------------------------------------------ courses (only from an approved application)
class CourseListView(APIView):
    def get_throttles(self):
        return [WriteThrottle()] if self.request.method == "POST" else super().get_throttles()

    def get(self, request):
        return Response([rep.course(c) for c in Course.objects.filter(tutor=request.user)])

    def post(self, request):
        data = ser.CourseCreateSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        d = data.validated_data
        app = TutorApplication.objects.filter(pk=d["applicationId"], applicant=request.user).first()
        if not app:
            raise NotFound("Application not found.")
        if app.status != "approved":
            raise PermissionDenied("Courses can only be created from an approved application.")
        if Course.objects.filter(application=app).exists() or Course.objects.filter(tutor=request.user, code=app.code).exists():
            raise ValidationError({"detail": "This course is already listed."})
        try:
            course = Course.objects.create(
                tutor=request.user, application=app, code=app.code, title=app.title,
                description=d["description"], format=d["format"], place=d["place"], time_text=d["time"],
                type=d["type"], max_spots=d["maxSpots"], whatsapp_group_link=d["whatsappGroupLink"],
            )
        except IntegrityError:
            raise ValidationError({"detail": "This course is already listed."})
        return Response(rep.course(course), status=status.HTTP_201_CREATED)


class CourseDetailView(APIView):
    throttle_classes = [WriteThrottle]

    def delete(self, request, pk):
        course = Course.objects.filter(pk=pk, tutor=request.user).first()
        if not course:
            raise NotFound()
        if course.requests.filter(status__in=["pending", "accepted"]).exists():
            raise ValidationError({"detail": "Resolve this course's open requests before removing it."})
        course.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ------------------------------------------------------------------ availability
class SlotListView(APIView):
    def get_throttles(self):
        return [WriteThrottle()] if self.request.method == "POST" else super().get_throttles()

    def get(self, request):
        return Response([rep.slot_mine(s) for s in AvailabilitySlot.objects.filter(tutor=request.user)])

    def post(self, request):
        if not request.user.is_tutor:
            raise PermissionDenied("You need an approved tutor application before adding availability.")
        data = ser.SlotCreateSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        if AvailabilitySlot.objects.filter(tutor=request.user).count() >= MAX_SLOTS_PER_TUTOR:
            raise ValidationError({"detail": "You have reached the availability limit."})
        d = data.validated_data
        slot = AvailabilitySlot.objects.create(tutor=request.user, day=d["day"], start=d["start"], end=d["end"], type=d["type"], max_spots=d["maxSpots"])
        return Response(rep.slot_mine(slot), status=status.HTTP_201_CREATED)


class SlotDetailView(APIView):
    throttle_classes = [WriteThrottle]

    def delete(self, request, pk):
        slot = AvailabilitySlot.objects.filter(pk=pk, tutor=request.user).first()
        if not slot:
            raise NotFound()
        slot.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ------------------------------------------------------------------ session requests
class RequestListView(APIView):
    def get_throttles(self):
        return [WriteThrottle()] if self.request.method == "POST" else super().get_throttles()

    def get(self, request):
        as_ = request.query_params.get("as", "student")
        field = "tutor" if as_ == "tutor" else "student"
        qs = SessionRequest.objects.filter(**{field: request.user}).select_related("student", "tutor", "course")
        return Response([rep.request_for(r, request.user) for r in qs])

    def post(self, request):
        data = ser.RequestCreateSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        d = data.validated_data
        with transaction.atomic():
            slot = AvailabilitySlot.objects.select_for_update().select_related("tutor").filter(pk=d["slotId"]).first()
            if not slot:
                raise NotFound("That slot is no longer available.")
            if slot.tutor_id == request.user.id:
                raise PermissionDenied("You can't request a session with yourself.")
            courses = list(Course.objects.filter(tutor=slot.tutor).order_by("created_at"))
            if not courses:
                raise NotFound("That tutor has no listed courses.")
            course = next((c for c in courses if str(c.id) == str(d.get("courseId"))), None) if d.get("courseId") else courses[0]
            if course is None:
                raise ValidationError({"detail": "That course isn't offered by this tutor."})
            accepted = slot.requests.filter(status="accepted").count()
            if rep.slot_is_full(slot, accepted):
                raise ValidationError({"detail": "That slot is full."})
            if SessionRequest.objects.filter(student=request.user, slot=slot, status__in=["pending", "accepted"]).exists():
                raise ValidationError({"detail": "You already have an open request for this slot."})
            if SessionRequest.objects.filter(student=request.user, status="pending").count() >= 30:
                raise ValidationError({"detail": "You have too many pending requests."})
            req = SessionRequest.objects.create(
                student=request.user, tutor=slot.tutor, course=course, slot=slot,
                course_label=f"{course.code}: {course.title}"[:160], when_text=f"{slot.day}, {slot.start} - {slot.end}",
                type=slot.type, format=course.format, place=course.place,
                topic=d.get("topic") or f"Tutoring and revision session for {course.code}", message=d.get("message", ""),
            )
            notify(slot.tutor, "message", "New session request", f"{request.user.full_name} requested {req.course_label} ({req.when_text}).", "tutor", req)
        req = SessionRequest.objects.select_related("student", "tutor", "course").get(pk=req.pk)
        return Response(rep.request_for(req, request.user), status=status.HTTP_201_CREATED)


class RequestStatusView(APIView):
    throttle_classes = [WriteThrottle]

    def patch(self, request, pk):
        data = ser.RequestStatusSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        new, reason = data.validated_data["status"], data.validated_data.get("reason", "")
        with transaction.atomic():
            req = (
                SessionRequest.objects.select_for_update()
                .select_related("student", "tutor", "course", "slot")
                .filter(Q(student=request.user) | Q(tutor=request.user), pk=pk)
                .first()
            )
            if not req:
                raise NotFound()  # 404 (not 403) so other people's request ids can't be probed
            if req.status != "pending":
                raise ValidationError({"detail": "This request has already been answered."})
            is_tutor = req.tutor_id == request.user.id
            if is_tutor and new in ("accepted", "rejected"):
                if new == "accepted" and req.slot and rep.slot_is_full(req.slot, req.slot.requests.filter(status="accepted").count()):
                    raise ValidationError({"detail": "That slot is already full."})
                req.status, req.reason = new, reason
                req.save()
                if new == "accepted":
                    notify(req.student, "accepted", "Request Accepted!", f"Your request for {req.course_label} has been accepted by {req.tutor.full_name}.", "", req)
                else:
                    notify(req.student, "rejected", "Request Declined", f"Your request for {req.course_label} was declined.", "", req)
            elif req.student_id == request.user.id and new == "cancelled":
                req.status = "cancelled"
                req.save()
            else:
                raise PermissionDenied("You can't make that change.")
        return Response(rep.request_for(req, request.user))


# ------------------------------------------------------------------ notifications
class NotificationListView(APIView):
    def get(self, request):
        qs = Notification.objects.filter(user=request.user).select_related("request", "request__tutor", "request__course")[:100]
        return Response([rep.notification(n, request.user) for n in qs])


class NotificationReadView(APIView):
    throttle_classes = [WriteThrottle]

    def patch(self, request, pk):
        updated = Notification.objects.filter(pk=pk, user=request.user).update(unread=False)
        if not updated:
            raise NotFound()
        return Response(status=status.HTTP_204_NO_CONTENT)


class NotificationClearView(APIView):
    throttle_classes = [WriteThrottle]

    def post(self, request):
        Notification.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
