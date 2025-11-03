
import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from rest_framework.authtoken.models import Token


class FinanceConsumer(AsyncWebsocketConsumer):
    """
    WebSocket consumer for real-time finance updates.
    Notifies about:
    - New invoices created
    - Payments received
    - Invoice status changes
    - Receipt generation
    """
    
    async def connect(self):
        # Authenticate via token from query string
        query_string = self.scope['query_string'].decode()
        token_key = None
        
        if 'token=' in query_string:
            token_key = query_string.split('token=')[-1]
        
        user = await self.get_user_from_token(token_key)
        
        if user:
            self.user = user
            
            # Get branch_id from query string
            branch_id = self.scope['url_route']['kwargs'].get('branch_id')
            
            if branch_id:
                self.room_group_name = f'finance_branch_{branch_id}'
                
                # Join branch finance group
                await self.channel_layer.group_add(
                    self.room_group_name,
                    self.channel_name
                )
                
                await self.accept()
                
                # Send initial connection message
                await self.send(text_data=json.dumps({
                    'type': 'connection',
                    'message': f'Connected to branch {branch_id} finance updates'
                }))
            else:
                await self.close()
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
    
    # Event handlers
    async def invoice_created(self, event):
        """Send invoice created notification."""
        await self.send(text_data=json.dumps({
            'type': 'invoice_created',
            'data': event['data']
        }))
    
    async def payment_received(self, event):
        """Send payment received notification."""
        await self.send(text_data=json.dumps({
            'type': 'payment_received',
            'data': event['data']
        }))
    
    async def invoice_status_changed(self, event):
        """Send invoice status change notification."""
        await self.send(text_data=json.dumps({
            'type': 'invoice_status_changed',
            'data': event['data']
        }))
    
    async def receipt_generated(self, event):
        """Send receipt generated notification."""
        await self.send(text_data=json.dumps({
            'type': 'receipt_generated',
            'data': event['data']
        }))
    
    @database_sync_to_async
    def get_user_from_token(self, token_key):
        try:
            token = Token.objects.get(key=token_key)
            return token.user
        except Token.DoesNotExist:
            return None