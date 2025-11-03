from django.urls import path
from . import consumers

websocket_urlpatterns = [
    path('ws/finance/<int:branch_id>/', consumers.FinanceConsumer.as_asgi()),
]