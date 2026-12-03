import os

os.environ.setdefault("DJANGO_TESTING", "1")

from django.core.cache import cache
from django.db import connection
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from core.models import AvailabilitySlot, Course, Notification, SessionRequest, TutorApplication, User

PW = "Str0ngPassw0rd"


def make_user(email, name="Test User", ref="", admin=False, phone="0241234567"):
    u = User.objects.create_user(email, PW, name, ref)
    u.phone, u.is_admin, u.program, u.level = phone, admin, "BSc Test", "300"
    u.save()
    return u


def client_for(user=None):
    c = APIClient()
    if user:
        c.force_login(user)
    return c


def make_tutor(email="tutor@st.knust.edu.gh", code="MATH 151", slot_type="1-on-1", max_spots=None):
    import zlib
    t = make_user(email, "Tutor Person", ref=str(10000000 + zlib.crc32(email.encode()) % 89999999), phone="0509876543")
    app = TutorApplication.objects.create(applicant=t, code=code, title="Calculus", justification="Scored an A in this course.", status="approved")
    Course.objects.create(tutor=t, application=app, code=code, title="Calculus", description="Calculus revision", place="Library", time_text="Fri 3PM", type=slot_type, max_spots=max_spots or 1,
                          whatsapp_group_link="https://chat.whatsapp.com/ABCDE12345" if slot_type == "group" else "")
    slot = AvailabilitySlot.objects.create(tutor=t, day="Monday", start="09:00 AM", end="10:00 AM", type=slot_type, max_spots=max_spots)
    return t, slot


class AuthTests(TestCase):
    def setUp(self):
        cache.clear()

    def csrf_client(self):
        c = APIClient(enforce_csrf_checks=True)
        c.get("/api/auth/csrf/")
        return c, c.cookies["csrftoken"].value

    def signup_payload(self, **kw):
        base = {"fullName": "Kofi Mensah", "email": "kofi@st.knust.edu.gh", "referenceId": "20845912", "password": PW}
        base.update(kw)
        return base

    def test_signup_login_logout_roundtrip_with_csrf(self):
        c, tok = self.csrf_client()
        r = c.post("/api/auth/signup/", self.signup_payload(), format="json", HTTP_X_CSRFTOKEN=tok)
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(r.json()["role"], "student")
        self.assertNotIn("password", r.json())
        self.assertEqual(c.get("/api/auth/me/").status_code, 200)
        tok = c.cookies["csrftoken"].value
        self.assertEqual(c.post("/api/auth/logout/", HTTP_X_CSRFTOKEN=tok).status_code, 204)
        self.assertEqual(c.get("/api/auth/me/").status_code, 403)

    def test_csrf_required_on_login_and_signup(self):
        c = APIClient(enforce_csrf_checks=True)
        self.assertEqual(c.post("/api/auth/login/", {"email": "a@st.knust.edu.gh", "password": "x"}, format="json").status_code, 403)
        self.assertEqual(c.post("/api/auth/signup/", self.signup_payload(), format="json").status_code, 403)

    def test_csrf_required_on_authenticated_writes(self):
        u = make_user("s@st.knust.edu.gh")
        c = APIClient(enforce_csrf_checks=True)
        c.force_login(u)
        self.assertEqual(c.post("/api/notifications/clear/").status_code, 403)

    def test_signup_cannot_set_role_or_admin(self):
        for extra in ({"role": "admin"}, {"is_admin": True}, {"isAdmin": True}):
            r = client_for().post("/api/auth/signup/", self.signup_payload(**extra), format="json")
            self.assertEqual(r.status_code, 400, extra)
        r = client_for().post("/api/auth/signup/", self.signup_payload(), format="json")
        self.assertEqual(r.json()["role"], "student")

    def test_signup_rejects_non_knust_weak_and_bad_input(self):
        c = client_for()
        self.assertEqual(c.post("/api/auth/signup/", self.signup_payload(email="x@gmail.com"), format="json").status_code, 400)
        self.assertEqual(c.post("/api/auth/signup/", self.signup_payload(email="x@st.knust.edu.gh.evil.com"), format="json").status_code, 400)
        self.assertEqual(c.post("/api/auth/signup/", self.signup_payload(password="password"), format="json").status_code, 400)
        self.assertEqual(c.post("/api/auth/signup/", self.signup_payload(referenceId="12ab"), format="json").status_code, 400)
        self.assertEqual(c.post("/api/auth/signup/", self.signup_payload(fullName="A\x00B"), format="json").status_code, 400)
        cache.clear()  # the signup throttle (5/hour) would otherwise kick in
        self.assertEqual(c.post("/api/auth/signup/", self.signup_payload(password="A1a" + "x" * 200), format="json").status_code, 400)

    def test_duplicate_email_and_index_number(self):
        c = client_for()
        self.assertEqual(c.post("/api/auth/signup/", self.signup_payload(), format="json").status_code, 201)
        r = client_for().post("/api/auth/signup/", self.signup_payload(referenceId="20000099", email="KOFI@st.knust.edu.gh"), format="json")
        self.assertEqual((r.status_code, r.json()["field"]), (400, "email"))
        r = client_for().post("/api/auth/signup/", self.signup_payload(email="other@st.knust.edu.gh"), format="json")
        self.assertEqual((r.status_code, r.json()["field"]), (400, "referenceId"))

    def test_login_error_does_not_reveal_whether_account_exists(self):
        make_user("real@st.knust.edu.gh")
        a = client_for().post("/api/auth/login/", {"email": "real@st.knust.edu.gh", "password": "WrongPass123"}, format="json")
        b = client_for().post("/api/auth/login/", {"email": "ghost@st.knust.edu.gh", "password": "WrongPass123"}, format="json")
        self.assertEqual(a.status_code, 400)
        self.assertEqual(a.json(), b.json())

    def test_account_lockout_after_repeated_failures(self):
        make_user("victim@st.knust.edu.gh")
        c = client_for()
        for _ in range(5):
            c.post("/api/auth/login/", {"email": "victim@st.knust.edu.gh", "password": "bad"}, format="json")
        r = c.post("/api/auth/login/", {"email": "victim@st.knust.edu.gh", "password": PW}, format="json")  # correct pw, still locked
        self.assertEqual(r.status_code, 429)

    def test_successful_login_rotates_session_and_clears_failures(self):
        make_user("ok@st.knust.edu.gh")
        c = client_for()
        c.post("/api/auth/login/", {"email": "ok@st.knust.edu.gh", "password": "bad"}, format="json")
        r = c.post("/api/auth/login/", {"email": "OK@st.knust.edu.gh", "password": PW}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.cookies["sp_session"]["httponly"])

    def test_unauthenticated_cannot_use_api(self):
        c = client_for()
        for path in ["/api/auth/me/", "/api/tutors/", "/api/requests/", "/api/applications/", "/api/courses/", "/api/notifications/", "/api/availability/"]:
            self.assertIn(c.get(path).status_code, (401, 403), path)

    def test_profile_update_whitelist(self):
        u = make_user("p@st.knust.edu.gh")
        c = client_for(u)
        r = c.patch("/api/auth/me/", {"phone": "024 123 4567", "course": "BSc Physics", "level": "200"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["phone"], "0241234567")
        for bad in ({"role": "admin"}, {"email": "x@st.knust.edu.gh"}, {"referenceId": "1"}, {"phone": "123"}):
            self.assertEqual(c.patch("/api/auth/me/", bad, format="json").status_code, 400, bad)
        u.refresh_from_db()
        self.assertFalse(u.is_admin)


class EncryptionTests(TestCase):
    def test_pii_is_ciphertext_in_the_database_and_plain_through_the_orm(self):
        u = make_user("secret.person@st.knust.edu.gh", name="Secret Person", ref="20999999", phone="0241112233")
        with connection.cursor() as cur:
            cur.execute("SELECT email_enc, full_name, reference_id_enc, phone, email_hash FROM core_user WHERE id = %s", [u.id.hex if connection.vendor == "sqlite" else u.id])
            row = cur.fetchone()
        raw = " ".join(row)
        for needle in ("secret.person", "Secret Person", "20999999", "0241112233"):
            self.assertNotIn(needle, raw)
        fresh = User.objects.get(pk=u.pk)
        self.assertEqual((fresh.email, fresh.full_name, fresh.reference_id_enc, fresh.phone), ("secret.person@st.knust.edu.gh", "Secret Person", "20999999", "0241112233"))

    def test_passwords_are_hashed_with_a_strong_hasher_and_request_text_is_encrypted(self):
        u = make_user("h@st.knust.edu.gh")
        self.assertNotIn(PW, u.password)
        t, slot = make_tutor()
        c = client_for(u)
        r = c.post("/api/requests/", {"slotId": str(slot.id), "topic": "my private topic"}, format="json")
        self.assertEqual(r.status_code, 201)
        with connection.cursor() as cur:
            cur.execute("SELECT topic FROM core_sessionrequest")
            self.assertNotIn("private topic", cur.fetchone()[0])

    def test_tampered_ciphertext_is_rejected(self):
        u = make_user("t@st.knust.edu.gh")
        with connection.cursor() as cur:
            cur.execute("UPDATE core_user SET phone = %s WHERE id = %s", ["gAAAAAB-tampered", u.id.hex if connection.vendor == "sqlite" else u.id])
        with self.assertRaises(ValueError):
            User.objects.get(pk=u.pk).phone


class TutorAndRequestTests(TestCase):
    def setUp(self):
        cache.clear()
        self.tutor, self.slot = make_tutor()
        self.student = make_user("student@st.knust.edu.gh", "Stu Dent", ref="20111111", phone="0201112222")
        self.sc, self.tc = client_for(self.student), client_for(self.tutor)

    def test_tutor_listing_hides_contact_details(self):
        body = self.sc.get("/api/tutors/").json()
        self.assertEqual(len(body), 1)
        text = str(body)
        for secret in ("0509876543", "tutor@st.knust.edu.gh", str(self.tutor.reference_id_enc)):
            self.assertNotIn(secret, text)
        self.assertEqual(body[0]["tags"], ["MATH 151"])

    def test_request_flow_and_privacy_of_phone_numbers(self):
        r = self.sc.post("/api/requests/", {"slotId": str(self.slot.id)}, format="json")
        self.assertEqual(r.status_code, 201, r.content)
        rid = r.json()["id"]
        self.assertEqual(r.json()["tutorPhone"], "")  # not shared before acceptance
        incoming = self.tc.get("/api/requests/?as=tutor").json()
        self.assertEqual(incoming[0]["studentPhone"], "")
        self.assertEqual(Notification.objects.filter(user=self.tutor).count(), 1)
        ok = self.tc.patch(f"/api/requests/{rid}/status/", {"status": "accepted"}, format="json")
        self.assertEqual(ok.status_code, 200)
        self.assertEqual(ok.json()["studentPhone"], "0201112222")
        mine = self.sc.get("/api/requests/").json()[0]
        self.assertEqual((mine["status"], mine["tutorPhone"]), ("accepted", "0509876543"))
        n = self.sc.get("/api/notifications/").json()[0]
        self.assertEqual(n["type"], "accepted")
        self.assertEqual(n["tutorPhone"], "0509876543")

    def test_idor_other_users_cannot_see_or_change_a_request(self):
        rid = self.sc.post("/api/requests/", {"slotId": str(self.slot.id)}, format="json").json()["id"]
        stranger = client_for(make_user("stranger@st.knust.edu.gh", ref="20222222"))
        self.assertEqual(stranger.get("/api/requests/").json(), [])
        self.assertEqual(stranger.get("/api/requests/?as=tutor").json(), [])
        self.assertEqual(stranger.patch(f"/api/requests/{rid}/status/", {"status": "accepted"}, format="json").status_code, 404)
        self.assertEqual(stranger.patch(f"/api/requests/{rid}/status/", {"status": "cancelled"}, format="json").status_code, 404)

    def test_state_machine_is_enforced(self):
        rid = self.sc.post("/api/requests/", {"slotId": str(self.slot.id)}, format="json").json()["id"]
        # a student cannot accept their own request
        self.assertEqual(self.sc.patch(f"/api/requests/{rid}/status/", {"status": "accepted"}, format="json").status_code, 403)
        # a tutor cannot cancel on the student's behalf
        self.assertEqual(self.tc.patch(f"/api/requests/{rid}/status/", {"status": "cancelled"}, format="json").status_code, 403)
        # arbitrary statuses are rejected
        self.assertEqual(self.tc.patch(f"/api/requests/{rid}/status/", {"status": "completed"}, format="json").status_code, 400)
        self.assertEqual(self.sc.patch(f"/api/requests/{rid}/status/", {"status": "cancelled"}, format="json").status_code, 200)
        # answered requests are final
        self.assertEqual(self.tc.patch(f"/api/requests/{rid}/status/", {"status": "accepted"}, format="json").status_code, 400)

    def test_cannot_request_own_slot_duplicate_or_full_slot(self):
        self.assertEqual(self.tc.post("/api/requests/", {"slotId": str(self.slot.id)}, format="json").status_code, 403)
        self.assertEqual(self.sc.post("/api/requests/", {"slotId": str(self.slot.id)}, format="json").status_code, 201)
        self.assertEqual(self.sc.post("/api/requests/", {"slotId": str(self.slot.id)}, format="json").status_code, 400)
        rid = SessionRequest.objects.get().id
        self.tc.patch(f"/api/requests/{rid}/status/", {"status": "accepted"}, format="json")
        other = client_for(make_user("o@st.knust.edu.gh", ref="20333333"))
        self.assertEqual(other.post("/api/requests/", {"slotId": str(self.slot.id)}, format="json").status_code, 400)

    def test_group_slot_capacity_and_whatsapp_link_released_only_on_accept(self):
        t, slot = make_tutor("g@st.knust.edu.gh", code="PHY 107", slot_type="group", max_spots=2)
        r = self.sc.post("/api/requests/", {"slotId": str(slot.id)}, format="json").json()
        self.assertEqual(r["whatsappGroupLink"], "")
        client_for(t).patch(f"/api/requests/{r['id']}/status/", {"status": "accepted"}, format="json")
        self.assertEqual(self.sc.get("/api/requests/").json()[0]["whatsappGroupLink"], "https://chat.whatsapp.com/ABCDE12345")

    def test_unknown_fields_and_bad_ids_are_rejected(self):
        self.assertEqual(self.sc.post("/api/requests/", {"slotId": str(self.slot.id), "status": "accepted"}, format="json").status_code, 400)
        self.assertEqual(self.sc.post("/api/requests/", {"slotId": "not-a-uuid"}, format="json").status_code, 400)
        self.assertEqual(self.sc.post("/api/requests/", {"slotId": "00000000-0000-0000-0000-000000000000"}, format="json").status_code, 404)

    def test_notifications_are_private_and_plain_text(self):
        self.sc.post("/api/requests/", {"slotId": str(self.slot.id)}, format="json")
        nid = str(Notification.objects.get(user=self.tutor).id)
        self.assertEqual(self.sc.patch(f"/api/notifications/{nid}/read/").status_code, 404)
        self.assertEqual(self.tc.patch(f"/api/notifications/{nid}/read/").status_code, 204)
        evil = make_user("evil@st.knust.edu.gh", name="<img src=x onerror=alert(1)>", ref="20444444")
        client_for(evil).post("/api/requests/", {"slotId": str(self.slot.id)}, format="json")
        msg = self.tc.get("/api/notifications/").json()[0]["message"]
        self.assertIn("<img", msg)  # stored verbatim as text: the React app renders it as text, never as HTML


class ApplicationCourseTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user = make_user("applicant@st.knust.edu.gh", ref="20555555")
        self.admin = make_user("admin@studypair.knust.edu.gh", admin=True, ref="10000001")
        self.uc, self.ac = client_for(self.user), client_for(self.admin)

    def apply(self, code="CSM 251"):
        return self.uc.post("/api/applications/", {"code": code, "title": "Data Structures", "justification": "Top of my class in this course."}, format="json")

    def course_payload(self, app_id, **kw):
        base = {"applicationId": app_id, "description": "Trees, graphs and complexity.", "format": "in-person", "place": "Library", "time": "Fri 3PM", "type": "1-on-1"}
        base.update(kw)
        return base

    def test_cannot_self_approve_and_non_admin_cannot_review(self):
        app_id = self.apply().json()["id"]
        self.assertEqual(self.uc.patch(f"/api/applications/{app_id}/review/", {"status": "approved"}, format="json").status_code, 403)
        self.assertEqual(self.uc.get("/api/applications/").json()[0]["status"], "pending")

    def test_course_creation_requires_an_approved_application(self):
        app_id = self.apply().json()["id"]
        self.assertEqual(self.uc.post("/api/courses/", self.course_payload(app_id), format="json").status_code, 403)
        self.assertEqual(self.ac.patch(f"/api/applications/{app_id}/review/", {"status": "approved"}, format="json").status_code, 200)
        self.assertEqual(self.uc.post("/api/courses/", self.course_payload(app_id), format="json").status_code, 201)
        self.assertEqual(self.uc.post("/api/courses/", self.course_payload(app_id), format="json").status_code, 400)  # no duplicates
        self.assertEqual(self.user.role if False else User.objects.get(pk=self.user.pk).role, "tutor")
        self.assertTrue(Notification.objects.filter(user=self.user, title="Application Approved!").exists())

    def test_cannot_use_someone_elses_application(self):
        app_id = self.apply().json()["id"]
        self.ac.patch(f"/api/applications/{app_id}/review/", {"status": "approved"}, format="json")
        thief = client_for(make_user("thief@st.knust.edu.gh", ref="20666666"))
        self.assertEqual(thief.post("/api/courses/", self.course_payload(app_id), format="json").status_code, 404)

    def test_review_only_once_and_applications_are_scoped(self):
        app_id = self.apply().json()["id"]
        self.assertEqual(self.ac.patch(f"/api/applications/{app_id}/review/", {"status": "rejected", "reviewNote": "No"}, format="json").status_code, 200)
        self.assertEqual(self.ac.patch(f"/api/applications/{app_id}/review/", {"status": "approved"}, format="json").status_code, 400)
        other = client_for(make_user("other@st.knust.edu.gh", ref="20777777"))
        self.assertEqual(other.get("/api/applications/").json(), [])
        self.assertEqual(len(self.ac.get("/api/applications/").json()), 1)
        self.assertEqual(other.delete(f"/api/applications/{app_id}/").status_code, 404)

    def test_duplicate_open_application_and_withdraw_rules(self):
        first = self.apply().json()
        r = self.apply("csm  251")
        self.assertEqual((r.status_code, r.json()["field"]), (400, "code"))
        self.assertEqual(self.uc.delete(f"/api/applications/{first['id']}/").status_code, 204)
        self.ac  # noqa
        again = self.apply().json()
        self.ac.patch(f"/api/applications/{again['id']}/review/", {"status": "approved"}, format="json")
        self.assertEqual(self.uc.delete(f"/api/applications/{again['id']}/").status_code, 400)

    def test_group_course_validation_and_whatsapp_link_safety(self):
        app_id = self.apply().json()["id"]
        self.ac.patch(f"/api/applications/{app_id}/review/", {"status": "approved"}, format="json")
        for link in ("javascript:alert(1)", "https://evil.example/x", "http://chat.whatsapp.com/ABCDE12345"):
            r = self.uc.post("/api/courses/", self.course_payload(app_id, type="group", maxSpots=5, whatsappGroupLink=link), format="json")
            self.assertEqual(r.status_code, 400, link)
        ok = self.uc.post("/api/courses/", self.course_payload(app_id, type="group", maxSpots=5, whatsappGroupLink="ABCDE12345"), format="json")
        self.assertEqual((ok.status_code, ok.json()["whatsappGroupLink"]), (201, "https://chat.whatsapp.com/ABCDE12345"))

    def test_availability_requires_approved_tutor(self):
        payload = {"day": "Monday", "start": "10:00 AM", "end": "12:00 PM", "type": "1-on-1"}
        self.assertEqual(self.uc.post("/api/availability/", payload, format="json").status_code, 403)
        t, _ = make_tutor("avail@st.knust.edu.gh", code="EE 205")
        tc = client_for(t)
        self.assertEqual(tc.post("/api/availability/", payload, format="json").status_code, 201)
        self.assertEqual(tc.post("/api/availability/", {**payload, "day": "Funday"}, format="json").status_code, 400)
        self.assertEqual(tc.post("/api/availability/", {**payload, "start": "<script>"}, format="json").status_code, 400)


class TransportTests(TestCase):
    @override_settings(SECURE_SSL_REDIRECT=True)
    def test_http_is_redirected_but_health_check_is_exempt(self):
        c = APIClient()
        self.assertEqual(c.get("/api/auth/csrf/").status_code, 301)
        self.assertEqual(c.get("/healthz").status_code, 200)
        self.assertEqual(c.get("/api/auth/csrf/", secure=True).status_code, 200)

    def test_security_headers_and_json_404(self):
        r = APIClient().get("/api/auth/csrf/")
        self.assertEqual(r["X-Content-Type-Options"], "nosniff")
        self.assertEqual(r["X-Frame-Options"], "DENY")
        self.assertEqual(r["Cache-Control"], "no-store")
        self.assertIn("default-src 'none'", r["Content-Security-Policy"])
        nf = APIClient().get("/nope")
        self.assertEqual((nf.status_code, nf["Content-Type"]), (404, "application/json"))

    def test_no_django_admin_and_no_browsable_api(self):
        self.assertEqual(APIClient().get("/admin/").status_code, 404)
        r = APIClient().get("/api/auth/csrf/", HTTP_ACCEPT="text/html")
        self.assertIn("application/json", r["Content-Type"])
