"use client";
import { useEffect, useRef, useState } from 'react';
import { afConfig } from '@/lib/config';

interface WebAgentEvent {
  type: string;
  [k: string]: any; // eslint-disable-line @typescript-eslint/no-explicit-any
}

export interface UseWebAgentEventsOptions {
  onEvent?: (e: WebAgentEvent) => void;
  autoReconnect?: boolean;
  reconnectDelayMs?: number;
}

export function useWebAgentEvents(opts: UseWebAgentEventsOptions = {}) {
  const { onEvent, autoReconnect = true, reconnectDelayMs = 3000 } = opts;
  const [status, setStatus] = useState<'idle'|'connecting'|'open'|'closed'|'error'>('idle');
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<number | null>(null);

  useEffect(() => {
    const base = afConfig.wsUrl || afConfig.apiBaseUrl; // allow reuse of api base if same origin
    const url = base.replace(/^http/, 'ws').replace(/\/$/, '') + '/ws';
    function connect() {
      setStatus('connecting');
      try {
        const ws = new WebSocket(url);
        wsRef.current = ws;
        ws.onopen = () => setStatus('open');
        ws.onmessage = (msg) => {
          try {
            const data: WebAgentEvent = JSON.parse(msg.data);
            onEvent?.(data);
          } catch { /* ignore parse */ }
        };
        ws.onerror = () => {
            setStatus('error');
        };
        ws.onclose = () => {
          setStatus('closed');
          if (autoReconnect) {
            reconnectRef.current = window.setTimeout(connect, reconnectDelayMs);
          }
        };
      } catch (e) {
        setStatus('error');
        if (autoReconnect) reconnectRef.current = window.setTimeout(connect, reconnectDelayMs);
      }
    }
    connect();
    return () => {
      if (reconnectRef.current) window.clearTimeout(reconnectRef.current);
      wsRef.current?.close();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { status };
}
