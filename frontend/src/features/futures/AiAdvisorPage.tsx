/* =========================================================
   AI FINANCIAL ASSISTANT (Module 20)
   Connected to Google Gemini AI + Live MongoDB Workspace
   ========================================================= */

import React, { useState } from 'react';
import { useFamilyFinance } from '../../context/FamilyFinanceContext';
import { mongoDataService } from '../../services/mongoDataService';
import { formatPaise } from '../../utils/currency';
import {
  Bot,
  Sparkles,
  Lightbulb,
  Send,
  MessageSquare,
  Loader2,
  Database,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
  actionNote?: string;
  source?: 'gemini' | 'local-fallback';
}

export const AiAdvisorPage: React.FC = () => {
  const { family, currentMember, transactions, categories, accounts, mongoStatus } = useFamilyFinance();

  const totalIncomePaise = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpensePaise = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalSavingsPaise = Math.max(0, totalIncomePaise - totalExpensePaise);

  const categorySpending = categories
    .map(cat => {
      const spent = transactions
        .filter(t => t.category_id === cat.id && t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
      return { ...cat, spent };
    })
    .sort((a, b) => b.spent - a.spent);

  const topCategory = categorySpending[0] || { name: 'Food & Groceries', spent: 0 };

  const [inputQuery, setInputQuery] = useState('');
  const [sending, setSending] = useState(false);
  const [chatLog, setChatLog] = useState<ChatMessage[]>([
    {
      id: 'msg-1',
      sender: 'ai',
      text: `Hello ${currentMember.user.name.split(' ')[0]}! I'm your FinSync Gemini AI Advisor. I analyze ${family.name}'s live MongoDB ledger (${formatPaise(totalIncomePaise)} income, ${formatPaise(totalExpensePaise)} expenses) in real time. How can I assist your family today?`,
      timestamp: 'Just now',
      source: 'gemini',
    },
  ]);

  const presetQueries = [
    'Where did my money go?',
    'Why did expenses increase this month?',
    'How much can I save this month?',
    'Which category is consuming the most money?',
  ];

  const generateFallbackAnswer = (query: string): { text: string; actionNote?: string } => {
    const q = query.toLowerCase();
    const safeExp = totalExpensePaise || 1;
    const safeInc = totalIncomePaise || 1;

    if (q.includes('where') || q.includes('go')) {
      return {
        text: `Your family has spent ${formatPaise(totalExpensePaise)} this cycle. Top allocation is ${topCategory.name} at ${formatPaise(topCategory.spent)} (${Math.round((topCategory.spent / safeExp) * 100)}% of total burn).`,
        actionNote: 'Live summary calculated from local FinSync ledger.',
      };
    }
    if (q.includes('how much') || q.includes('save')) {
      return {
        text: `Current net surplus is ${formatPaise(totalSavingsPaise)} (${Math.round((totalSavingsPaise / safeInc) * 100)}% retention rate).`,
        actionNote: 'Recommended Action: Sweep surplus into an emergency fund goal.',
      };
    }
    return {
      text: `Your family maintains a ${Math.round((totalSavingsPaise / safeInc) * 100)}% savings rate across ${accounts.length} accounts with ${formatPaise(accounts.reduce((s, a) => s + a.balance, 0))} in consolidated liquidity.`,
      actionNote: 'Connect the Express backend to enable full Gemini AI analysis.',
    };
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputQuery).trim();
    if (!text || sending) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-user`,
      sender: 'user',
      text,
      timestamp: 'Just now',
    };

    const history = chatLog
      .filter(m => m.id !== 'msg-1')
      .map(m => ({
        role: (m.sender === 'user' ? 'user' : 'model') as 'user' | 'model',
        text: m.text,
      }));

    setChatLog(prev => [...prev, userMsg]);
    if (!textToSend) setInputQuery('');
    setSending(true);

    try {
      const res = await mongoDataService.chatWithAi({
        familyId: family.id,
        memberName: currentMember.user.name,
        memberRole: currentMember.role,
        message: text,
        history,
      });

      setChatLog(prev => [
        ...prev,
        {
          id: `msg-${Date.now()}-ai`,
          sender: 'ai',
          text: res.reply,
          timestamp: 'Just now',
          actionNote: res.actionNote,
          source: res.source,
        },
      ]);
    } catch {
      const fallback = generateFallbackAnswer(text);
      setChatLog(prev => [
        ...prev,
        {
          id: `msg-${Date.now()}-ai`,
          sender: 'ai',
          text: fallback.text,
          timestamp: 'Just now',
          actionNote: fallback.actionNote,
          source: 'local-fallback',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="content-page">
      {/* Header */}
      <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="brand-icon-wrap" style={{ width: 44, height: 44 }}>
            <Bot size={24} color="var(--mint-primary)" />
          </div>
          <div>
            <h1>AI Family Financial Advisor</h1>
            <p style={{ fontSize: '0.88rem', marginTop: '0.2rem' }}>
              Powered by Google Gemini AI &amp; live MongoDB ({mongoStatus?.database || 'FinSync'}) ledger telemetry
            </p>
          </div>
        </div>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.35rem 0.8rem',
            borderRadius: '9999px',
            background: 'var(--mint-light)',
            color: 'var(--mint-primary)',
            fontSize: '0.76rem',
            fontWeight: 700,
          }}
        >
          <Database size={13} />
          <span>{mongoStatus?.connected ? `MongoDB Connected (${mongoStatus.collectionsCount} collections)` : 'Offline Fallback Ready'}</span>
        </div>
      </div>

      {/* Preset Query Chips */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.25rem' }}>
        {presetQueries.map((pq, idx) => (
          <button
            key={idx}
            className="btn btn-secondary btn-sm"
            onClick={() => handleSend(pq)}
            disabled={sending}
            style={{ borderRadius: '9999px', fontSize: '0.78rem' }}
          >
            <Sparkles size={12} color="var(--mint-primary)" />
            {pq}
          </button>
        ))}
      </div>

      {/* Interactive Chat Window Card */}
      <div className="card" style={{ flex: 1, minHeight: '420px', display: 'flex', flexDirection: 'column', padding: '1.25rem 1.5rem' }}>
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem', paddingBottom: '1rem' }}>
          {chatLog.map(msg => {
            const isAi = msg.sender === 'ai';

            return (
              <div
                key={msg.id}
                style={{
                  display: 'flex',
                  justifyContent: isAi ? 'flex-start' : 'flex-end',
                }}
              >
                <div
                  style={{
                    maxWidth: '82%',
                    background: isAi ? 'var(--bg-canvas-subtle)' : 'var(--card-dark)',
                    color: isAi ? 'var(--text-main)' : '#FFFFFF',
                    padding: '1rem 1.25rem',
                    borderRadius: isAi ? '20px 20px 20px 4px' : '20px 20px 4px 20px',
                    border: isAi ? '1px solid var(--border-subtle)' : 'none',
                    boxShadow: 'var(--shadow-sm)',
                    lineHeight: 1.55,
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.35rem', fontSize: '0.72rem', color: isAi ? 'var(--mint-primary)' : 'var(--mint-light)', fontWeight: 700 }}>
                    {isAi ? <Bot size={13} /> : <MessageSquare size={13} />}
                    <span>{isAi ? (msg.source === 'gemini' ? 'GEMINI AI ADVISOR' : 'SYNC AI ADVISOR') : 'YOU'}</span>
                  </div>

                  <p style={{ fontSize: '0.88rem', margin: 0 }}>
                    {msg.text}
                  </p>

                  {msg.actionNote && (
                    <div
                      style={{
                        marginTop: '0.65rem',
                        padding: '0.5rem 0.75rem',
                        borderRadius: '10px',
                        background: 'rgba(34, 160, 91, 0.12)',
                        border: '1px solid rgba(34, 160, 91, 0.25)',
                        color: 'var(--mint-primary)',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                      }}
                    >
                      <Lightbulb size={14} />
                      <span>{msg.actionNote}</span>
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
                  padding: '0.85rem 1.15rem',
                  borderRadius: '20px 20px 20px 4px',
                  background: 'var(--bg-canvas-subtle)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.85rem',
                  color: 'var(--text-muted)',
                }}
              >
                <Loader2 size={16} className="animate-spin" color="var(--mint-primary)" />
                <span>Analyzing {family.name} data with Gemini AI...</span>
              </div>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <form
          onSubmit={e => {
            e.preventDefault();
            handleSend();
          }}
          style={{ display: 'flex', gap: '0.5rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}
        >
          <input
            type="text"
            className="input"
            placeholder="Ask anything about family spending, savings, or upcoming bills..."
            value={inputQuery}
            onChange={e => setInputQuery(e.target.value)}
            disabled={sending}
          />
          <button type="submit" className="btn btn-primary" disabled={sending || !inputQuery.trim()} style={{ padding: '0 1.25rem' }}>
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
};
