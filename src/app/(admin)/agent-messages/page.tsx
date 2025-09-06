"use client";
import { useEffect, useState } from 'react';
import PageBreadcrumb from '@/components/common/PageBreadCrumb';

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

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Agent Messages" />
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm p-4">
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
          Live agent lifecycle / project events stream (placeholder). Upcoming: subscribe to project_lifecycle & agent_lifecycle topics via backend SSE.
        </p>
        {messages.length === 0 ? (
          <div className="text-sm text-slate-500 dark:text-slate-400">No messages yet. (Streaming not implemented)</div>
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
