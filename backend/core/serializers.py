"""Input serializers only. They whitelist fields, so clients can never set role, status, ownership, etc."""
from rest_framework import serializers

from . import validators as v
from .models import DAYS, Course

LEVELS = ["100", "200", "300", "400", "500", "600"]


class StrictSerializer(serializers.Serializer):
    def to_internal_value(self, data):
        if isinstance(data, dict):
            unknown = set(data) - set(self.fields)
            if unknown:
                raise serializers.ValidationError({k: "Unexpected field." for k in sorted(unknown)})
        return super().to_internal_value(data)


class SignupSerializer(StrictSerializer):
    fullName = serializers.CharField(min_length=2, max_length=100)
    email = serializers.CharField(max_length=254)
    referenceId = serializers.RegexField(r"^\d{6,10}$", error_messages={"invalid": "Numbers only, 6–10 digits"})
    password = serializers.CharField(max_length=128, trim_whitespace=False, write_only=True)

    def validate_fullName(self, value):
        return v.clean_text(value)

    def validate_email(self, value):
        return v.validate_knust_email(value)

    def validate(self, attrs):
        attrs["password"] = v.validate_new_password(attrs["password"])
        return attrs


class LoginSerializer(StrictSerializer):
    email = serializers.CharField(max_length=254)
    password = serializers.CharField(max_length=128, trim_whitespace=False)


class ProfileSerializer(StrictSerializer):
    fullName = serializers.CharField(min_length=2, max_length=100, required=False)
    phone = serializers.CharField(max_length=20, required=False)
    course = serializers.CharField(min_length=3, max_length=120, required=False)
    level = serializers.ChoiceField(choices=LEVELS, required=False)

    def validate_fullName(self, value):
        return v.clean_text(value)

    def validate_phone(self, value):
        return v.normalize_phone(value)

    def validate_course(self, value):
        return v.clean_text(value)


class ApplicationCreateSerializer(StrictSerializer):
    code = serializers.CharField(max_length=30)
    title = serializers.CharField(min_length=2, max_length=120)
    justification = serializers.CharField(min_length=10, max_length=1000)

    def validate_code(self, value):
        return v.normalize_course_code(value)

    def validate_title(self, value):
        return v.clean_text(value)

    def validate_justification(self, value):
        return v.clean_text(value)


class ApplicationReviewSerializer(StrictSerializer):
    status = serializers.ChoiceField(choices=["approved", "rejected"])
    reviewNote = serializers.CharField(max_length=300, required=False, allow_blank=True)

    def validate_reviewNote(self, value):
        return v.clean_text(value)


class CourseCreateSerializer(StrictSerializer):
    applicationId = serializers.UUIDField()
    description = serializers.CharField(min_length=10, max_length=600)
    format = serializers.ChoiceField(choices=Course.Format.values)
    place = serializers.CharField(min_length=2, max_length=120)
    time = serializers.CharField(min_length=2, max_length=120)
    type = serializers.ChoiceField(choices=Course.SessionType.values)
    maxSpots = serializers.IntegerField(min_value=1, max_value=50, required=False)
    whatsappGroupLink = serializers.CharField(max_length=200, required=False, allow_blank=True)

    def validate_description(self, value):
        return v.clean_text(value)

    def validate_place(self, value):
        return v.clean_text(value)

    def validate_time(self, value):
        return v.clean_text(value)

    def validate(self, attrs):
        if attrs["type"] == Course.SessionType.GROUP:
            if attrs.get("maxSpots", 0) < 2:
                raise serializers.ValidationError({"maxSpots": "Min 2 students for a group"})
            link = v.normalize_whatsapp_group(attrs.get("whatsappGroupLink", ""))
            if not link:
                raise serializers.ValidationError({"whatsappGroupLink": "Provide a WhatsApp group link for the group"})
            attrs["whatsappGroupLink"] = link
        else:
            attrs["maxSpots"] = 1
            attrs["whatsappGroupLink"] = ""
        return attrs


class SlotCreateSerializer(StrictSerializer):
    day = serializers.ChoiceField(choices=DAYS)
    start = serializers.CharField(max_length=20)
    end = serializers.CharField(max_length=20)
    type = serializers.ChoiceField(choices=Course.SessionType.values)
    maxSpots = serializers.IntegerField(min_value=2, max_value=50, required=False)

    def validate_start(self, value):
        return v.normalize_time(value)

    def validate_end(self, value):
        return v.normalize_time(value)

    def validate(self, attrs):
        if attrs["type"] == Course.SessionType.GROUP and not attrs.get("maxSpots"):
            raise serializers.ValidationError({"maxSpots": "Set a max group size"})
        if attrs["type"] != Course.SessionType.GROUP:
            attrs["maxSpots"] = None
        return attrs


class RequestCreateSerializer(StrictSerializer):
    slotId = serializers.UUIDField()
    courseId = serializers.UUIDField(required=False)
    topic = serializers.CharField(max_length=300, required=False, allow_blank=True)
    message = serializers.CharField(max_length=500, required=False, allow_blank=True)

    def validate_topic(self, value):
        return v.clean_text(value)

    def validate_message(self, value):
        return v.clean_text(value)


class RequestStatusSerializer(StrictSerializer):
    status = serializers.ChoiceField(choices=["accepted", "rejected", "cancelled"])
    reason = serializers.CharField(max_length=300, required=False, allow_blank=True)

    def validate_reason(self, value):
        return v.clean_text(value)
