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
  const wsConnectedRef = useRef(false);
  const pollInFlight = useRef(false);
  const pollGeneration = useRef(0);

  const fetchSnapshot = useCallback(async () => {
    if (!sessionId || pollInFlight.current) return;
    const generation=pollGeneration.current;
    pollInFlight.current=true;
    try {
      const qs =
        role === 'participant' && token ? `?token=${encodeURIComponent(token)}` : '';
      const res = await apiRequest<{ state: LiveSessionPublicState }>(
        `/api/sessions/${sessionId}/public-state${qs}`,
      );
      if(generation!==pollGeneration.current)return;
      setState(res.state);
      setConnectionState('connected');
      setError(null);
    } catch (err) {
      if(generation===pollGeneration.current){setConnectionState('reconnecting');setError(err instanceof Error ? err.message : 'Erro ao sincronizar sala.');}
    } finally { if(generation===pollGeneration.current)pollInFlight.current=false; }
  }, [sessionId, role, token]);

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
        wsConnectedRef.current = true;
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
        wsConnectedRef.current = false;
        setConnectionState('reconnecting');
        attempt += 1;
        const delay = Math.min(4000, 700 * attempt);
        reconnectTimer.current = window.setTimeout(() => {
          fetchSnapshot();
          connect();
        }, delay);
      };

      ws.onerror = () => {
        wsConnectedRef.current = false;
        ws.close();
      };
    };

    fetchSnapshot();
    if (import.meta.env.VITE_BAYOM_POLL_ONLY !== 'true' && !import.meta.env.PROD) connect();
    else setConnectionState('connecting');

    // Resilient sync poll ensures real-time transitions even if iframe proxy drops WebSockets
    const syncPoll = window.setInterval(() => {
      if (!wsConnectedRef.current) {
        fetchSnapshot();
      }
    }, 900);

    // Gentle background consistency heartbeat even when connected
    const heartbeat = window.setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'ping' }));
      }
      fetchSnapshot();
    }, 4000);

    return () => {
      active = false;
      pollGeneration.current++;
      pollInFlight.current=false;
      wsConnectedRef.current = false;
      window.clearInterval(syncPoll);
      window.clearInterval(heartbeat);
      if (reconnectTimer.current) window.clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [sessionId, role, token, fetchSnapshot]);

  return { state, setState, connectionState, error, refresh: fetchSnapshot };
}
