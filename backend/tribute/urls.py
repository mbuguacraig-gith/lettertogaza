from django.urls import path
from .views import people, name_meaning, health
urlpatterns = [path('api/people/', people), path('api/name-meaning/', name_meaning), path('api/health/', health)]
