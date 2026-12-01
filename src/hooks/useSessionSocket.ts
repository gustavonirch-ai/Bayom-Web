import { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../lib/api';
import type { LiveSessionPublicState } from '../types/bayom';

export function useSessionSocket(params: {
  sessionId: string | null;
  role: 'host' | 'participant';
  token: string | null;
}) {
  const { sessionId, role, token } = params;
  const [state, setState] = useState<LiveSessionPublicState | null>(null);
  const [connectionState, setConnectionState] = useState<
    'idle' | 'connecting' | 'connected' | 'reconnecting'
  >('idle');
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<number | null>(null);

  const fetchSnapshot = useCallback(async () => {
    if (!sessionId) return;
    try {
      const res = await apiRequest<{ state: LiveSessionPublicState }>(
        `/api/sessions/${sessionId}/public-state`,
      );
      setState(res.state);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao sincronizar sala.');
    }
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    let attempt = 0;

    const connect = () => {
      if (!active) return;
      setConnectionState(attempt === 0 ? 'connecting' : 'reconnecting');

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const qs = new URLSearchParams({
        sessionId,
        role,
        ...(token ? { token } : {}),
      });
      const ws = new WebSocket(`${proto}//${window.location.host}/ws?${qs.toString()}`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!active) return;
        attempt = 0;
        setConnectionState('connected');
        setError(null);
      };

      ws.onmessage = (evt) => {
        if (!active) return;
        try {
          const msg = JSON.parse(evt.data) as {
            type: string;
            payload?: LiveSessionPublicState;
          };
          if (msg.type === 'session_state' && msg.payload) {
            setState(msg.payload);
          }
        } catch {
          // ignore
        }
      };

      ws.onclose = () => {
        if (!active) return;
        setConnectionState('reconnecting');
        attempt += 1;
        const delay = Math.min(5000, 600 * attempt);
        reconnectTimer.current = window.setTimeout(() => {
          fetchSnapshot();
          connect();
        }, delay);
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    fetchSnapshot();
    connect();

    const heartbeat = window.setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'ping' }));
      }
    }, 20000);

    return () => {
      active = false;
      window.clearInterval(heartbeat);
      if (reconnectTimer.current) window.clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [sessionId, role, token, fetchSnapshot]);

  return { state, setState, connectionState, error, refresh: fetchSnapshot };
}
