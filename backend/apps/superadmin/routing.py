from django.urls import path
from . import consumers

websocket_urlpatterns = [
    path('ws/superadmin/dashboard/', consumers.DashboardConsumer.as_asgi()),
]