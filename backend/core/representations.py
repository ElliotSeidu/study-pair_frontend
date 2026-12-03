"""Output shapes (camelCase, matching the React app). Contact details are released only when the policy allows."""
import hashlib

from django.db.models import Count, Q
from django.utils.timesince import timesince

from .models import DAYS, SessionRequest

AVATAR_COLORS = ["#0E7490", "#005A71", "#155E75", "#0F766E", "#794602", "#0B5D4F", "#1D5D8F", "#6B4F1D"]


def avatar_color(user_id) -> str:
    return AVATAR_COLORS[int(hashlib.sha256(str(user_id).encode()).hexdigest(), 16) % len(AVATAR_COLORS)]


def ordinal_year(level: str) -> str:
    try:
        n = int(level) // 100
    except (TypeError, ValueError):
        return ""
    return f"{n}{'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')} Year"


def me(user):
    return {
        "id": str(user.id),
        "fullName": user.full_name,
        "email": user.email,
        "referenceId": user.reference_id_enc,
        "role": user.role,
        "profileComplete": user.profile_complete,
        "course": user.program,
        "level": user.level,
        "phone": user.phone,
    }


def application(app, include_applicant=False):
    data = {
        "id": str(app.id),
        "code": app.code,
        "title": app.title,
        "justification": app.justification,
        "status": app.status,
        "reviewNote": app.review_note,
        "appliedOn": f"{app.created_at.day} {app.created_at.strftime('%b %Y')}",
    }
    if include_applicant:
        data["applicantName"] = app.applicant.full_name
    return data


def course(c):
    stats = c.requests.aggregate(
        students=Count("student", filter=Q(status__in=["accepted", "completed"]), distinct=True),
        sessions=Count("id", filter=Q(status="completed")),
    )
    return {
        "id": str(c.id),
        "code": c.code,
        "title": c.title,
        "description": c.description,
        "format": c.format,
        "place": c.place,
        "time": c.time_text,
        "type": c.type,
        "maxSpots": c.max_spots,
        "whatsappGroupLink": c.whatsapp_group_link,
        "students": stats["students"],
        "sessions": stats["sessions"],
    }


def slot_mine(s):
    return {"id": str(s.id), "day": s.day, "start": s.start, "end": s.end, "type": s.type, "maxSpots": s.max_spots}


def slot_is_full(s, accepted_count):
    cap = (s.max_spots or 1) if s.type == "group" else 1
    return accepted_count >= cap


def tutor(user, courses, slots, accepted_by_slot):
    """Public tutor card/profile. Never includes phone/email/index number."""
    open_slots = 0
    by_day = {d: [] for d in DAYS}
    for s in slots:
        filled = accepted_by_slot.get(s.id, 0)
        full = slot_is_full(s, filled)
        open_slots += 0 if full else 1
        item = {"id": str(s.id), "time": f"{s.start} - {s.end}", "type": s.type, "state": "full" if full else "open"}
        if s.type == "group":
            item["spotsFilled"] = filled
            item["spotsTotal"] = s.max_spots or 1
        by_day[s.day].append(item)
    state = "full" if open_slots == 0 else "limited" if open_slots == 1 else "open"
    label = "Full" if open_slots == 0 else "1 slot left" if open_slots == 1 else f"{open_slots} slots open"
    first = courses[0] if courses else None
    return {
        "id": str(user.id),
        "name": user.full_name,
        "program": user.program,
        "level": int(user.level) if user.level.isdigit() else user.level,
        "year": f"{ordinal_year(user.level)} {user.program}".strip(),
        "rating": None,  # no review feature yet: the UI hides the rating when it is null
        "reviewCount": 0,
        "bio": first.description if first else "",
        "tags": [c.code for c in courses],
        "avatarColor": avatar_color(user.id),
        "slotsLabel": label,
        "slotsState": state,
        "availability": [{"day": d, "slots": by_day[d]} for d in DAYS if by_day[d]],
    }


def request_for(r, viewer):
    """Contact details are shared only after the tutor accepts, and only with the other party."""
    accepted = r.status == SessionRequest.Status.ACCEPTED
    is_student = r.student_id == viewer.id
    data = {
        "id": str(r.id),
        "course": r.course_label,
        "courseId": str(r.course_id) if r.course_id else None,
        "tutorName": r.tutor.full_name,
        "tutorColor": avatar_color(r.tutor_id),
        "studentName": r.student.full_name,
        "when": r.when_text,
        "type": r.type,
        "format": r.format,
        "place": r.place,
        "status": r.status,
        "topic": r.topic,
        "reason": r.reason,
        "createdAt": r.created_at.isoformat(),
        "whatsappGroupLink": r.course.whatsapp_group_link if (accepted and r.type == "group" and r.course_id) else "",
    }
    if is_student:
        data["tutorPhone"] = r.tutor.phone if accepted else ""
    else:
        data["studentPhone"] = r.student.phone if accepted else ""
        data["message"] = r.message
    return data


def notification(n, viewer):
    data = {
        "id": str(n.id),
        "type": n.type,
        "title": n.title,
        "message": n.message,
        "time": "Just now" if (n.created_at is None) else _ago(n.created_at),
        "unread": n.unread,
        "audience": n.audience or None,
    }
    r = n.request
    if r is not None:
        data["course"] = r.course_label
        if r.student_id == viewer.id:
            accepted = r.status == SessionRequest.Status.ACCEPTED
            data["tutorName"] = r.tutor.full_name
            data["tutorPhone"] = r.tutor.phone if accepted else ""
            data["sessionDetails"] = {
                "topic": r.topic or f"Session for {r.course_label}",
                "format": r.format,
                "place": r.place,
                "time": r.when_text,
                "type": r.type,
                "whatsappGroupLink": r.course.whatsapp_group_link if (accepted and r.type == "group" and r.course_id) else "",
            }
    return data


def _ago(dt):
    from django.utils import timezone

    delta = timezone.now() - dt
    if delta.total_seconds() < 60:
        return "Just now"
    return f"{timesince(dt).split(',')[0]} ago"
