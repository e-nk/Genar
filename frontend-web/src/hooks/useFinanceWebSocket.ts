'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

interface FinanceWebSocketMessage {
  type: 'connection' | 'invoice_created' | 'payment_received' | 'invoice_status_changed' | 'receipt_generated';
  message?: string;
  data?: any;
}

export function useFinanceWebSocket(branchId: number | null, onMessage?: (message: FinanceWebSocketMessage) => void) {
  const ws = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const reconnectTimeout = useRef<NodeJS.Timeout | undefined>(undefined);

  useEffect(() => {
    if (!branchId) return;

    const token = localStorage.getItem('auth_token');
    if (!token) return;

    const connect = () => {
      const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'wss://api.eskolhub.com';
      const url = `${wsUrl}/ws/finance/${branchId}/?token=${token}`;

      ws.current = new WebSocket(url);

      ws.current.onopen = () => {
        setConnected(true);
        console.log('Finance WebSocket connected');
      };

      ws.current.onmessage = (event) => {
        try {
          const message: FinanceWebSocketMessage = JSON.parse(event.data);
          
          // Show toast notifications
          if (message.type === 'invoice_created') {
            toast.success('New Invoice Created', {
              description: `Invoice ${message.data?.reference} for ${message.data?.student_name}`,
            });
          } else if (message.type === 'payment_received') {
            toast.success('Payment Received', {
              description: `KES ${message.data?.amount_paid} received on ${message.data?.reference}`,
            });
          } else if (message.type === 'receipt_generated') {
            toast.success('Receipt Generated', {
              description: `Receipt ${message.data?.reference} created`,
            });
          }

          // Call custom handler if provided
          if (onMessage) {
            onMessage(message);
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      ws.current.onclose = () => {
        setConnected(false);
        console.log('Finance WebSocket disconnected. Reconnecting...');
        
        // Reconnect after 5 seconds
        reconnectTimeout.current = setTimeout(connect, 5000);
      };

      ws.current.onerror = (error) => {
        console.error('Finance WebSocket error:', error);
      };
    };

    connect();

    return () => {
      if (reconnectTimeout.current) {
        clearTimeout(reconnectTimeout.current);
      }
      if (ws.current) {
        ws.current.close();
      }
    };
  }, [branchId, onMessage]);

  return { connected };
}