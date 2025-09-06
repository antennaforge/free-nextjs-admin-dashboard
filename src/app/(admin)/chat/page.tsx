"use client";
import { useState, useEffect, useRef } from 'react';
import { useWebAgentEvents } from '@/hooks/useWebAgentEvents';
import PageBreadcrumb from '@/components/common/PageBreadCrumb';
import { apiFetch } from '@/lib/http';

interface ChatTurn { role: 'user'|'agent'; content: string; ts: string }
interface ChatResponse { session_id: string; user_message: string; agent_reply: string; timestamp: string }

export default function ChatPage() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [latencySummary, setLatencySummary] = useState<Record<string, {avg:number;max:number;min:number}>|null>(null);
  const [wsStatus, setWsStatus] = useState<string>('idle');
  const bottomRef = useRef<HTMLDivElement | null>(null);
  // WebSocket events (chat_turn + latency_metrics)
  useWebAgentEvents({
    onEvent: (e) => {
      if (e.type === 'chat_turn') {
        // server already appended turn via POST response, so we don't duplicate user/agent messages here
        return;
      }
      if (e.type === 'latency_metrics' && e.summary) {
        setLatencySummary(e.summary as any);
      }
    },
    autoReconnect: true,
  });

  useEffect(() => { bottomRef.current?.scrollIntoView({behavior:'smooth'}); }, [turns]);

  async function send() {
    if (!input.trim()) return;
    const msg = input.trim();
    setInput('');
    setTurns(t => [...t, {role:'user', content: msg, ts: new Date().toISOString()}]);
    setLoading(true);
    try {
      const body: any = { message: msg };
      if (sessionId) body.session_id = sessionId;
      const resp = await apiFetch<ChatResponse>('/chat', { method:'POST', body: JSON.stringify(body) });
      setSessionId(resp.session_id);
      setTurns(t => [...t, {role:'agent', content: resp.agent_reply, ts: resp.timestamp}]);
    } catch (e:any) {
      setTurns(t => [...t, {role:'agent', content: 'Error: '+ (e?.message || 'unknown'), ts: new Date().toISOString()}]);
    } finally { setLoading(false); }
  }

  function onKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  }

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Chat" />
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm flex flex-col h-[70vh]">
        {latencySummary && (
          <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-700 text-[11px] flex flex-wrap gap-4 bg-slate-50 dark:bg-slate-700/40">
            {Object.entries(latencySummary).map(([topic, v]) => (
              <div key={topic} className="space-x-1"><span className="font-medium">{topic.replace(/llm_conversation\./,'')}</span>
                <span>avg {(v.avg).toFixed(3)}s</span>
                <span>max {(v.max).toFixed(3)}s</span>
                <span>min {(v.min).toFixed(3)}s</span>
              </div>
            ))}
          </div>
        )}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {turns.length === 0 && (
            <div className="text-sm text-slate-500 dark:text-slate-400">Start a conversation. Your first message will create a session.</div>
          )}
          {turns.map((t,i) => (
            <div key={i} className={`max-w-prose ${t.role==='user'?'ml-auto text-right':''}`}> 
              <div className={`inline-block rounded px-3 py-2 text-sm whitespace-pre-wrap ${t.role==='user'?'bg-emerald-600 text-white':'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100'}`}>{t.content}</div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
        <div className="border-t border-slate-200 dark:border-slate-700 p-3 space-y-2">
          <textarea value={input} onChange={e=>setInput(e.target.value)} onKeyDown={onKey} rows={2} placeholder="Type a message..." className="w-full resize-none rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-500 dark:text-slate-400">{sessionId ? 'Session: '+sessionId.slice(0,8)+'…' : 'No session yet'}</div>
            <button disabled={loading || !input.trim()} onClick={send} className="px-4 py-1.5 rounded bg-emerald-600 disabled:opacity-50 text-white text-sm">{loading?'Sending...':'Send'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
