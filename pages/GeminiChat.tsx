import React, { useState, useRef, useEffect, useCallback } from 'react';
import { chatWithGemini, type ChatMessage, RATE_LIMIT_MSG, getGeminiDisabledReason, isGeminiConfigured } from '../services/gemini';
import { useStore } from '../store';
import { api } from '../services/api';
import VoiceAssistant from '../components/VoiceAssistant';

const SUGGESTED_PROMPTS = [
'Help me prepare for my next customer visit',
'Draft a short follow-up after a visit',
'3 talking points for a cold call',
'How do I handle a price objection?',
'Tips for better check-in notes',
'What should I focus on today?',
];

const GeminiChat: React.FC = () => {
  const { user } = useStore();
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [stats, setStats] = useState<{ totalVisits: number; targetCompletion: number; nearbyCount: number } | null>(null);
  const [showVoiceAssistant, setShowVoiceAssistant] = useState(false);
  const aiReady = isGeminiConfigured();
  const aiDisabledReason = getGeminiDisabledReason();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.getDashboardStats().then(setStats).catch(() => setStats(null));
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages, chatLoading]);

  const buildSystemInstruction = useCallback((): string => {
    const base = `You are the DhyafaTech  assistant for field reps. Help with: preparing for visits, follow-ups, cold calls, objections, check-in notes, and daily priorities. Be concise and action-oriented.`;
    const name = user.name ? ` The user's name is ${user.name}.` : '';
    let ctx = name;
    if (stats) {
      ctx += ` Today: ${stats.totalVisits} visits done, ${stats.targetCompletion}% target completion, ${stats.nearbyCount} customers nearby.`;
    }
    return base + ctx;
  }, [user.name, stats]);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || chatLoading) return;
    if (!aiReady) {
      setChatMessages((m) => [...m, {
        role: 'model',
        text: aiDisabledReason || 'Gemini is not configured. Set VITE_GEMINI_API_KEY.',
      }]);
      return;
    }

    const userMsg: ChatMessage = { role: 'user', text: text.trim() };
    setChatMessages((m) => [...m, userMsg]);
    setChatInput('');
    setChatLoading(true);
    try {
      const reply = await chatWithGemini([...chatMessages, userMsg], {
        systemInstruction: buildSystemInstruction(),
      });
      setChatMessages((m) => [...m, { role: 'model', text: reply || 'No response.' }]);
    } catch (e) {
      const err = e as Error & { code?: string };
      if (err?.message === RATE_LIMIT_MSG || err?.code === 'RATE_LIMIT') {
        setChatMessages((m) => [...m, { role: 'model', text: 'Rate limit reached. The free tier allows 20 requests per day for this model. Try again in a few minutes or tomorrow.' }]);
      } else {
        console.error(e);
        setChatMessages((m) => [...m, { role: 'model', text: 'Sorry, something went wrong. Please try again.' }]);
      }
    } finally {
      setChatLoading(false);
    }
  }, [chatMessages, chatLoading, buildSystemInstruction, aiReady, aiDisabledReason]);

  const handleSendChat = () => sendMessage(chatInput);
  const handleSuggested = (prompt: string) => sendMessage(prompt);

  const isEmpty = chatMessages.length === 0;

  return (
    <>
    <div className="animate-in fade-in duration-500 flex flex-col min-h-[420px]">
      {/* Header: compact, on-brand */}
      <div className="shrink-0 mb-4">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500/30 to-orange-500/20 border border-amber-500/30 flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-400">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-bold text-strong">Sales Assistant</h1>
            <p className="text-glass-muted text-sm">Prepare visits, follow-ups & daily priorities</p>
          </div>
        </div>
      </div>

      {/* Chat card: clean surface, no gradient */}
      <div className="flex-1 min-h-[340px] flex flex-col rounded-2xl border border-border-glass overflow-hidden bg-gray-300 backdrop-blur-sm">
        <div className="flex-1 overflow-y-auto p-4 md:p-5 min-h-0 flex flex-col">
          {isEmpty ? (
            /* Empty state: welcome + suggested prompts */
            <div className="flex-1 flex flex-col justify-center">
              <p className="text-strong font-medium mb-1">
                Hi{user.name ? ` ${user.name}` : ''}, how can I help?
              </p>
              <p className="text-glass-muted text-sm mb-6">
                I can help you prepare for visits, draft follow-ups, handle objections, and plan your day.
              </p>
              <p className="text-xs font-medium text-glass-muted uppercase tracking-wider mb-3">Try asking</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_PROMPTS.map((p) => (
                  <button
                    key={p}
                    onClick={() => handleSuggested(p)}
                    disabled={chatLoading || !aiReady}
                    className="px-4 py-2.5 rounded-xl border border-border-glass hover:bg-glass-300 hover:border-amber-500/40 text-sm text-text-glass transition-all cursor-pointer disabled:opacity-50 text-left"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Messages */
            <div className="space-y-4 pb-2">
              {chatMessages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-2.5 ${
                      m.role === 'user'
                        ? 'bg-brand-600 text-on-accent'
                        : ' border border-border-glass text-text-glass'
                    }`}
                  >
                    <div className="text-sm leading-relaxed whitespace-pre-wrap">{m.text}</div>
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className=" border border-border-glass rounded-2xl px-4 py-2.5">
                    <div className="flex gap-1.5">
                      <span className="w-2 h-2 bg-amber-400/80 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 bg-amber-400/80 rounded-full animate-bounce" style={{ animationDelay: '120ms' }} />
                      <span className="w-2 h-2 bg-amber-400/80 rounded-full animate-bounce" style={{ animationDelay: '240ms' }} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input: always visible */}
        <div className="shrink-0 p-4 border-t border-border-glass bg-[#0f172a]/40">
          <div className="flex gap-2">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendChat()}
              placeholder={aiReady ? "Ask about visits, follow-ups, objections..." : (aiDisabledReason || 'Gemini is unavailable')}
              className="flex-1 bg-glass-200 border border-border-glass rounded-xl px-4 py-3 text-strong placeholder:text-glass-muted focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50"
              disabled={!aiReady}
            />
            <button
              onClick={handleSendChat}
              disabled={!chatInput.trim() || chatLoading || !aiReady}
              className="px-5 py-3 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl font-medium text-slate-900 transition-colors"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
    {showVoiceAssistant && <VoiceAssistant />}
    </>
  );
};

export default GeminiChat;

