from django.urls import include, path

from core.views import health

urlpatterns = [
    path("healthz", health),
    path("api/", include("core.urls")),
]

handler404 = "core.exceptions.json_404"
