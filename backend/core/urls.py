from django.urls import path

from . import views as v

urlpatterns = [
    path("auth/csrf/", v.CsrfView.as_view()),
    path("auth/signup/", v.SignupView.as_view()),
    path("auth/login/", v.LoginView.as_view()),
    path("auth/logout/", v.LogoutView.as_view()),
    path("auth/me/", v.MeView.as_view()),
    path("tutors/", v.TutorListView.as_view()),
    path("tutors/<uuid:pk>/", v.TutorDetailView.as_view()),
    path("applications/", v.ApplicationListView.as_view()),
    path("applications/<uuid:pk>/", v.ApplicationDetailView.as_view()),
    path("applications/<uuid:pk>/review/", v.ApplicationReviewView.as_view()),
    path("courses/", v.CourseListView.as_view()),
    path("courses/<uuid:pk>/", v.CourseDetailView.as_view()),
    path("availability/", v.SlotListView.as_view()),
    path("availability/<uuid:pk>/", v.SlotDetailView.as_view()),
    path("requests/", v.RequestListView.as_view()),
    path("requests/<uuid:pk>/status/", v.RequestStatusView.as_view()),
    path("notifications/", v.NotificationListView.as_view()),
    path("notifications/<uuid:pk>/read/", v.NotificationReadView.as_view()),
    path("notifications/clear/", v.NotificationClearView.as_view()),
]
