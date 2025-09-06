"use client";
import { useEffect, useState, useRef } from 'react';
import PageBreadcrumb from '@/components/common/PageBreadCrumb';
import { openEventStream, AfEvent } from '@/lib/events';

interface AgentMessage {
  id: string;
  topic: string;
  timestamp: string;
  agentId?: string;
  event?: string;
  payload: any;
}

// Placeholder – will be replaced with live SSE / WebSocket stream
export default function AgentMessagesPage() {
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [status, setStatus] = useState<'connecting' | 'open' | 'closed' | 'error'>('connecting');
  const nextIdRef = useRef(0);
  const CACHE_KEY = 'af.agentMessages.cache.v1';

  // Load cached
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setMessages(parsed);
      }
    } catch {}
  }, []);

  // Persist on change
  useEffect(() => {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(messages.slice(-500))); } catch {}
  }, [messages]);

  // Open live stream (global events for now)
  useEffect(() => {
    const handle = openEventStream({
      onEvent: (ev: AfEvent) => {
        // Filter to agent or project lifecycle for now
        const topic = ev.topic || ev.event || 'event';
        if (!['project_created','project_completed','agent_started','agent_stopped'].some(t => topic.includes(t)) && !topic.includes('project') && !topic.includes('agent')) {
          // still record everything but could filter out if too noisy
        }
        nextIdRef.current += 1;
        setMessages(prev => [...prev.slice(-499), {
          id: String(nextIdRef.current),
          topic,
          timestamp: ev.timestamp || new Date().toISOString(),
          agentId: ev.agent,
          event: ev.event,
          payload: ev,
        }]);
      },
      onStatus: (s) => setStatus(s),
    });
    return () => handle.close();
  }, []);

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Agent Messages" />
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm p-4">
        <div className="flex items-center justify-between mb-4 text-sm">
          <p className="text-slate-600 dark:text-slate-300">Live agent & project broker events.</p>
          <span className={`text-xs px-2 py-0.5 rounded font-medium ${status === 'open' ? 'bg-emerald-600 text-white' : status === 'error' ? 'bg-rose-600 text-white' : 'bg-amber-500 text-white'}`}>{status}</span>
        </div>
        {messages.length === 0 ? (
          <div className="text-sm text-slate-500 dark:text-slate-400 space-y-2">
            <p>No messages received yet.</p>
            <p>
              Ensure agents are running and emitting lifecycle/project events. If using streaming, set
              {' '}<code className="px-1 py-0.5 bg-slate-200 dark:bg-slate-700 rounded text-xs">NEXT_PUBLIC_AF_EVENTS_PROTOCOL</code>{' '}
              to <code className="px-1 py-0.5 bg-slate-200 dark:bg-slate-700 rounded text-xs">ws</code> or <code className="px-1 py-0.5 bg-slate-200 dark:bg-slate-700 rounded text-xs">sse</code> and define
              {' '}<code className="px-1 py-0.5 bg-slate-200 dark:bg-slate-700 rounded text-xs">NEXT_PUBLIC_AF_WS_URL</code>.
            </p>
            <p className="text-xs">Currently connected via: <strong>{status}</strong>. Fallback polling will capture events once they appear.</p>
          </div>
        ) : (
          <ul className="space-y-2 max-h-[60vh] overflow-auto text-xs font-mono">
            {messages.slice().reverse().map(m => (
              <li key={m.id} className="border border-slate-200 dark:border-slate-700 rounded p-2 bg-slate-50 dark:bg-slate-700/40">
                <div className="flex justify-between mb-1"><span className="font-semibold">{m.topic}</span><span>{new Date(m.timestamp).toLocaleTimeString()}</span></div>
                <pre className="whitespace-pre-wrap break-words">{JSON.stringify(m.payload, null, 2)}</pre>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
