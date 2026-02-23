import { useState, useEffect, useRef, useCallback } from 'react';

interface WSMessage {
  type: string;
  timestamp?: string;
  files?: string[];
  stats?: Record<string, number>;
}

interface WebSocketState {
  status: 'connecting' | 'connected' | 'disconnected';
  lastUpdate: string | null;
  updates: WSMessage[];
}

/**
 * React hook that manages a WebSocket connection to the LiveDocs server
 * for real-time dashboard updates.
 */
export function useWebSocket(): WebSocketState & { sendMessage: (msg: unknown) => void } {
  const [status, setStatus] = useState<WebSocketState['status']>('connecting');
  const [lastUpdate, setLastUpdate] = useState<string | null>(null);
  const [updates, setUpdates] = useState<WSMessage[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const connect = useCallback(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setStatus('connected');
        if (reconnectTimer.current) {
          clearTimeout(reconnectTimer.current);
          reconnectTimer.current = null;
        }
      };

      ws.onmessage = (event) => {
        try {
          const data: WSMessage = JSON.parse(event.data);

          if (data.type === 'docs-updated') {
            setLastUpdate(data.timestamp ?? new Date().toISOString());
            setUpdates((prev) => [data, ...prev].slice(0, 100));
          } else if (data.type === 'connected') {
            setLastUpdate(data.timestamp ?? null);
          }
        } catch {
          // Ignore malformed messages
        }
      };

      ws.onclose = () => {
        setStatus('disconnected');
        wsRef.current = null;
        // Auto-reconnect after 3 seconds
        reconnectTimer.current = setTimeout(connect, 3000);
      };

      ws.onerror = () => {
        ws.close();
      };
    } catch {
      setStatus('disconnected');
      reconnectTimer.current = setTimeout(connect, 3000);
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (wsRef.current) wsRef.current.close();
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    };
  }, [connect]);

  const sendMessage = useCallback((msg: unknown) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  return { status, lastUpdate, updates, sendMessage };
}
