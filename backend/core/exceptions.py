import logging

from django.http import JsonResponse
from rest_framework.exceptions import APIException, ErrorDetail
from rest_framework.response import Response
from rest_framework.views import exception_handler

log = logging.getLogger("studypair")


class FieldError(APIException):
    """400 that points at one form field: { "detail": message, "field": name }."""

    status_code = 400

    def __init__(self, field, message):
        self.detail = {"detail": ErrorDetail(message), "field": field}


def json_404(request, exception=None):
    return JsonResponse({"detail": "Not found."}, status=404)


def api_exception_handler(exc, context):
    """Uniform JSON errors: { "detail": str, "field"?: str, "errors"?: {...} }. Never leaks internals."""
    response = exception_handler(exc, context)
    if response is None:
        log.exception("Unhandled API error")  # logged server-side without request bodies
        return Response({"detail": "Something went wrong. Please try again."}, status=500)
    data = response.data
    if isinstance(data, dict) and isinstance(data.get("detail"), list):
        data["detail"] = str(data["detail"][0])
    if isinstance(data, dict) and "detail" not in data:
        response.data = {"detail": "Please check the highlighted fields.", "errors": {k: _flat(v) for k, v in data.items()}}
    return response


def _flat(v):
    if isinstance(v, (list, tuple)):
        return [str(i) for i in v]
    return [str(v)]
