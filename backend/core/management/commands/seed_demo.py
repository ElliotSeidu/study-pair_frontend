"""Local development only: creates the demo accounts the sign-in page offers in dev builds."""
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from core.models import AvailabilitySlot, Course, Notification, TutorApplication, User

DEMO = [
    ("student@st.knust.edu.gh", "Password123", "Kofi Mensah", "20845912", "0241234567", "BSc Computer Science", "300", False),
    ("tutor@st.knust.edu.gh", "Password123", "Ama Serwaa", "20718420", "0509876543", "BSc Mathematics", "400", False),
    ("admin@studypair.knust.edu.gh", "AdminPassword123!", "Admin System", "10000001", "0322060021", "KNUST UITS Operations", "", True),
]


class Command(BaseCommand):
    help = "Seed demo data (refuses to run unless DJANGO_DEBUG=1)."

    def handle(self, *args, **opts):
        if not settings.DEBUG:
            raise CommandError("seed_demo only runs with DJANGO_DEBUG=1. Never seed demo accounts in production.")
        users = {}
        for email, pw, name, ref, phone, prog, level, admin in DEMO:
            u = User.objects.by_email(email) or User.objects.create_user(email, pw, name, ref)
            u.phone, u.program, u.level, u.is_admin, u.profile_complete = phone, prog, level, admin, True
            u.set_password(pw)
            u.save()
            users[email] = u
        tutor = users["tutor@st.knust.edu.gh"]
        for code, title in [("MATH 151", "Calculus & Linear Algebra I"), ("COE 157", "Introduction to IT & Computing")]:
            app, _ = TutorApplication.objects.get_or_create(applicant=tutor, code=code, defaults={"title": title, "justification": "Scored an A and have tutored juniors.", "status": "approved"})
            Course.objects.get_or_create(
                tutor=tutor, code=code,
                defaults=dict(application=app, title=title, description="Fundamental concepts and exam practice.", place="Library Wing B, Room 402", time_text="Fridays, 3:00 PM - 5:00 PM", type="1-on-1", max_spots=1),
            )
        if not AvailabilitySlot.objects.filter(tutor=tutor).exists():
            AvailabilitySlot.objects.create(tutor=tutor, day="Monday", start="09:00 AM", end="10:00 AM", type="1-on-1")
            AvailabilitySlot.objects.create(tutor=tutor, day="Wednesday", start="02:00 PM", end="04:00 PM", type="group", max_spots=5)
        Notification.objects.get_or_create(user=users["student@st.knust.edu.gh"], title="Welcome to StudyPair", defaults={"type": "system", "message": "Browse tutors and send your first request."})
        self.stdout.write(self.style.SUCCESS("Demo data ready."))
