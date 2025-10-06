import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from rest_framework.authtoken.models import Token


class DashboardConsumer(AsyncWebsocketConsumer):
    """
    WebSocket consumer for real-time dashboard updates.
    Sends updates when schools are created, revenue changes, etc.
    """
    
    async def connect(self):
        # Authenticate via token from query string
        token_key = self.scope['query_string'].decode().split('token=')[-1]
        
        user = await self.get_user_from_token(token_key)
        
        if user and await self.is_super_admin(user):
            self.user = user
            self.room_group_name = 'superadmin_dashboard'
            
            # Join dashboard group
            await self.channel_layer.group_add(
                self.room_group_name,
                self.channel_name
            )
            
            await self.accept()
            
            # Send initial connection message
            await self.send(text_data=json.dumps({
                'type': 'connection',
                'message': 'Connected to dashboard updates'
            }))
        else:
            await self.close()
    
    async def disconnect(self, close_code):
        if hasattr(self, 'room_group_name'):
            await self.channel_layer.group_discard(
                self.room_group_name,
                self.channel_name
            )
    
    async def receive(self, text_data):
        """Handle messages from WebSocket (if needed)."""
        pass
    
    async def dashboard_update(self, event):
        """Send dashboard update to WebSocket."""
        await self.send(text_data=json.dumps({
            'type': 'dashboard_update',
            'data': event['data']
        }))
    
    async def school_created(self, event):
        """Send school created notification."""
        await self.send(text_data=json.dumps({
            'type': 'school_created',
            'data': event['data']
        }))
    
    @database_sync_to_async
    def get_user_from_token(self, token_key):
        try:
            token = Token.objects.get(key=token_key)
            return token.user
        except Token.DoesNotExist:
            return None
    
    @database_sync_to_async
    def is_super_admin(self, user):
        try:
            return user.superadminuser.is_super_admin
        except:
            return False