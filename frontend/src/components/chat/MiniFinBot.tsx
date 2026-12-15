/* =========================================================
   MINI FINBOT — FLOATING GEMINI AI CHATBOT WIDGET
   Connected to Express Backend (/api/ai/chat) + Google Gemini
   + Live MongoDB (localhost:27017/FinSync) Workspace Context
   ========================================================= */

import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Database,
  Loader2,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useFamilyFinance } from '../../context/FamilyFinanceContext';
import { mongoDataService } from '../../services/mongoDataService';
import { formatPaise } from '../../utils/currency';

interface MiniChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  source?: 'gemini' | 'local-fallback';
  model?: string;
  actionNote?: string;
}

const QUICK_PROMPTS = [
  'Total balance across accounts?',
  'Where did we spend the most?',
  'Any pending requests?',
  'How can we save more?',
];

export const MiniFinBot: React.FC = () => {
  const { family, currentMember, summary, mongoStatus } = useFamilyFinance();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<MiniChatMessage[]>(() => [
    {
      id: 'welcome',
      sender: 'ai',
      text: `Hi ${currentMember.user.name.split(' ')[0]}! I'm FinBot, powered by Gemini AI and connected to ${family.name}. Ask me anything about your balances (${formatPaise(summary.currentBalancePaise)}), expenses, budgets, loans, or savings goals.`,
      source: 'gemini',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen, sending]);

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || sending) return;

    const userMsg: MiniChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text,
    };

    const nextHistory = messages
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({
        role: (m.sender === 'user' ? 'user' : 'model') as 'user' | 'model',
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInput('');
    setSending(true);

    try {
      const res = await mongoDataService.chatWithAi({
        familyId: family.id,
        memberName: currentMember.user.name,
        memberRole: currentMember.role,
        message: text,
        history: nextHistory,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'ai',
          text: res.reply,
          source: res.source,
          model: res.model,
          actionNote: res.actionNote,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'ai',
          text: `${family.name} currently holds ${formatPaise(summary.currentBalancePaise)} across accounts, with ${formatPaise(summary.monthlyIncomePaise)} income and ${formatPaise(summary.monthlyExpensePaise)} expenses. (Backend AI endpoint is unreachable right now; please start the backend server with npm run dev.)`,
          source: 'local-fallback',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: 'welcome',
        sender: 'ai',
        text: `Chat cleared! Ask me anything about ${family.name}'s accounts, spending, goals, or requests.`,
        source: 'gemini',
      },
    ]);
  };

  return (
    <div
      style={{
        position: 'fixed',
        right: '24px',
        bottom: '24px',
        zIndex: 999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: '0.75rem',
      }}
    >
      {isOpen && (
        <div
          style={{
            width: 'min(370px, calc(100vw - 32px))',
            height: 'min(500px, calc(100vh - 110px))',
            background: 'var(--card-bg)',
            border: '1px solid var(--border-card)',
            borderRadius: '22px',
            boxShadow: '0 20px 50px rgba(11, 16, 13, 0.24)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              background: 'linear-gradient(135deg, #141A17 0%, #1C2E24 100%)',
              color: '#FFFFFF',
              padding: '0.9rem 1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '11px',
                  background: 'rgba(38, 194, 109, 0.18)',
                  border: '1px solid rgba(38, 194, 109, 0.45)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#26C26D',
                }}
              >
                <Sparkles size={17} />
              </div>
              <div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, lineHeight: 1.2 }}>
                  FinBot Mini Assistant
                </div>
                <div
                  style={{
                    fontSize: '0.68rem',
                    color: 'rgba(255,255,255,0.75)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    marginTop: '2px',
                  }}
                >
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: mongoStatus?.connected ? '#26C26D' : '#E5A11E',
                    }}
                  />
                  <span>Gemini AI</span>
                  <span>•</span>
                  <Database size={10} />
                  <span>{mongoStatus?.database || 'FinSync'}</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <button
                type="button"
                title="Reset conversation"
                onClick={handleResetChat}
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  width: 28,
                  height: 28,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <RotateCcw size={13} />
              </button>
              <button
                type="button"
                title="Close FinBot"
                onClick={() => setIsOpen(false)}
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  width: 28,
                  height: 28,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Quick Prompt Pills */}
          <div
            style={{
              padding: '0.55rem 0.75rem',
              borderBottom: '1px solid var(--border-subtle)',
              background: 'var(--bg-canvas-subtle)',
              display: 'flex',
              gap: '0.4rem',
              overflowX: 'auto',
              whiteSpace: 'nowrap',
            }}
          >
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSend(q)}
                disabled={sending}
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  padding: '0.28rem 0.6rem',
                  borderRadius: '9999px',
                  border: '1px solid var(--border-card)',
                  background: 'var(--card-bg)',
                  color: 'var(--text-main)',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                {q}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '0.85rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.7rem',
            }}
          >
            {messages.map((m) => {
              const isAi = m.sender === 'ai';
              return (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    justifyContent: isAi ? 'flex-start' : 'flex-end',
                  }}
                >
                  <div
                    style={{
                      maxWidth: '86%',
                      padding: '0.65rem 0.85rem',
                      borderRadius: isAi ? '14px 14px 14px 4px' : '14px 14px 4px 14px',
                      background: isAi ? 'var(--bg-canvas-subtle)' : 'var(--mint-primary)',
                      color: isAi ? 'var(--text-main)' : '#FFFFFF',
                      border: isAi ? '1px solid var(--border-subtle)' : 'none',
                      fontSize: '0.8rem',
                      lineHeight: 1.48,
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {isAi && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          color: 'var(--mint-primary)',
                          marginBottom: '0.2rem',
                        }}
                      >
                        <Bot size={11} />
                        <span>{m.source === 'gemini' ? 'GEMINI AI' : 'FINBOT'}</span>
                      </div>
                    )}
                    <div>{m.text}</div>
                    {m.actionNote && (
                      <div
                        style={{
                          marginTop: '0.4rem',
                          fontSize: '0.7rem',
                          color: 'var(--mint-primary)',
                          fontWeight: 600,
                        }}
                      >
                        {m.actionNote}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <div
                  style={{
                    padding: '0.55rem 0.85rem',
                    borderRadius: '14px 14px 14px 4px',
                    background: 'var(--bg-canvas-subtle)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '0.78rem',
                    color: 'var(--text-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <Loader2 size={14} className="animate-spin" />
                  <span>FinBot is thinking...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            style={{
              padding: '0.65rem 0.75rem',
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              background: 'var(--card-bg)',
            }}
          >
            <input
              type="text"
              className="input"
              placeholder="Ask FinBot about your finances..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
              style={{
                flex: 1,
                fontSize: '0.82rem',
                padding: '0.55rem 0.8rem',
              }}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={sending || !input.trim()}
              style={{
                padding: '0.55rem 0.8rem',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher Pill */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Toggle FinBot AI Chatbot"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.55rem',
          padding: '0.72rem 1.1rem',
          borderRadius: '9999px',
          border: '1px solid rgba(38, 194, 109, 0.4)',
          background: 'linear-gradient(135deg, #141A17 0%, #156B3D 100%)',
          color: '#FFFFFF',
          fontWeight: 700,
          fontSize: '0.85rem',
          cursor: 'pointer',
          boxShadow: '0 10px 28px rgba(20, 26, 23, 0.3)',
        }}
      >
        {isOpen ? <X size={18} /> : <MessageCircle size={18} color="#26C26D" />}
        <span>{isOpen ? 'Close FinBot' : 'Ask FinBot AI'}</span>
      </button>
    </div>
  );
};
