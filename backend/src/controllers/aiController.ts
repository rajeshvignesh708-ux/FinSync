import https from 'node:https';
import { Request, Response } from 'express';
import { env } from '../config/env';
import { asyncHandler } from '../middleware/errorHandler';
import { getFullFamilyWorkspace } from '../services/workspaceService';

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

function formatInrFromPaise(paise: number): string {
  const rupees = (Number(paise) || 0) / 100;
  return `₹${rupees.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function postJsonIPv4(urlStr: string, headers: Record<string, string>, payload: unknown, timeoutMs = 20000): Promise<{ status: number; body: any }> {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const bodyStr = JSON.stringify(payload);

    const req = https.request(
      {
        hostname: url.hostname,
        port: 443,
        path: `${url.pathname}${url.search}`,
        method: 'POST',
        family: 4,
        timeout: timeoutMs,
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(bodyStr),
          ...headers,
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8');
          try {
            resolve({ status: res.statusCode || 500, body: JSON.parse(raw) });
          } catch {
            resolve({ status: res.statusCode || 500, body: { raw } });
          }
        });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error(`Gemini request timed out after ${timeoutMs}ms`));
    });
    req.on('error', reject);
    req.write(bodyStr);
    req.end();
  });
}

function buildFinancialSummaryContext(workspace: any, memberName?: string, memberRole?: string) {
  if (!workspace) return 'No workspace data available.';

  const accounts = workspace.accounts || [];
  const transactions = workspace.transactions || [];
  const categories = workspace.categories || [];
  const goals = workspace.savingsGoals || [];
  const requests = workspace.requests || [];
  const loans = workspace.loans || [];
  const investments = workspace.investments || [];
  const recurring = workspace.recurring || [];
  const budget = workspace.budget;

  const totalLiquidity = accounts.reduce((s: number, a: any) => s + Number(a.balance || 0), 0);
  const totalIncome = transactions
    .filter((t: any) => t.type === 'income')
    .reduce((s: number, t: any) => s + Number(t.amount || 0), 0);
  const totalExpense = transactions
    .filter((t: any) => t.type === 'expense')
    .reduce((s: number, t: any) => s + Number(t.amount || 0), 0);
  const netSavings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.round((netSavings / totalIncome) * 100) : 0;

  const catTotals = categories
    .filter((c: any) => c.type === 'expense')
    .map((c: any) => {
      const spent = transactions
        .filter((t: any) => t.category_id === c.id && t.type === 'expense')
        .reduce((s: number, t: any) => s + Number(t.amount || 0), 0);
      return { name: c.name, spent };
    })
    .filter((c: any) => c.spent > 0)
    .sort((a: any, b: any) => b.spent - a.spent)
    .slice(0, 6);

  const pendingReqs = requests.filter((r: any) => r.status === 'pending');
  const activeLoansTotal = loans
    .filter((l: any) => l.status === 'active')
    .reduce((s: number, l: any) => s + Number(l.remaining_balance || 0), 0);
  const totalInvested = investments.reduce((s: number, i: any) => s + Number(i.invested_amount || 0), 0);
  const totalInvValue = investments.reduce((s: number, i: any) => s + Number(i.current_value || 0), 0);

  return [
    `Workspace: ${workspace.family?.name || 'FinSync Family'} (Currency: ${workspace.family?.currency || 'INR'})`,
    `Active User: ${memberName || 'Family Member'} (Role: ${memberRole || 'member'})`,
    `Accounts (${accounts.length}): ${accounts.map((a: any) => `${a.name}: ${formatInrFromPaise(a.balance)}`).join(' | ')}`,
    `Total Liquid Balance: ${formatInrFromPaise(totalLiquidity)}`,
    `Period Cashflow: Income ${formatInrFromPaise(totalIncome)}, Expenses ${formatInrFromPaise(totalExpense)}, Net Surplus ${formatInrFromPaise(netSavings)} (${savingsRate}% savings rate)`,
    `Top Expense Categories: ${catTotals.map((c: any) => `${c.name}: ${formatInrFromPaise(c.spent)}`).join(', ') || 'None'}`,
    budget ? `Monthly Budget Cap: ${formatInrFromPaise(budget.total_amount)}` : 'Monthly Budget: Not configured',
    `Savings Goals (${goals.length}): ${goals.map((g: any) => `${g.name} (${formatInrFromPaise(g.current_amount)} / ${formatInrFromPaise(g.target_amount)})`).join(' | ')}`,
    `Pending Expense Requests (${pendingReqs.length}): ${pendingReqs.map((r: any) => `${r.requester_name}: ${r.title} (${formatInrFromPaise(r.amount)})`).join(' | ') || 'None'}`,
    `Active Loans (${loans.length}): Total remaining ${formatInrFromPaise(activeLoansTotal)}`,
    `Investments (${investments.length}): Invested ${formatInrFromPaise(totalInvested)}, Current Value ${formatInrFromPaise(totalInvValue)}`,
    `Recurring Bills (${recurring.length}): ${recurring.slice(0, 4).map((r: any) => `${r.description} (${formatInrFromPaise(r.amount)})`).join(', ')}`,
  ].join('\n');
}

function buildLocalFallbackReply(message: string, workspace: any) {
  const transactions = workspace?.transactions || [];
  const accounts = workspace?.accounts || [];
  const requests = workspace?.requests || [];

  const totalIncome = transactions.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + Number(t.amount || 0), 0);
  const totalExpense = transactions.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + Number(t.amount || 0), 0);
  const totalBalance = accounts.reduce((s: number, a: any) => s + Number(a.balance || 0), 0);
  const pendingCount = requests.filter((r: any) => r.status === 'pending').length;
  const q = message.toLowerCase();

  if (q.includes('balance') || q.includes('account') || q.includes('liquidity')) {
    return {
      reply: `Your family holds ${formatInrFromPaise(totalBalance)} across ${accounts.length} accounts: ${accounts.map((a: any) => `${a.name} (${formatInrFromPaise(a.balance)})`).join(', ')}.`,
      actionNote: 'Live data fetched from MongoDB FinSync.',
    };
  }
  if (q.includes('request') || q.includes('pending') || q.includes('approve')) {
    return {
      reply: `There are currently ${pendingCount} pending expense requests waiting for review in ${workspace?.family?.name || 'your workspace'}.`,
      actionNote: 'Open Requests or Approval Center to review.',
    };
  }
  return {
    reply: `${workspace?.family?.name || 'FinSync'} currently shows ${formatInrFromPaise(totalIncome)} in income, ${formatInrFromPaise(totalExpense)} in expenses, and ${formatInrFromPaise(totalBalance)} across ${accounts.length} accounts.`,
    actionNote: 'Connected to FinSync MongoDB workspace.',
  };
}

export const getAiStatus = asyncHandler(async (_req: Request, res: Response) => {
  res.json({
    configured: Boolean(env.geminiApiKey),
    model: env.geminiModel,
  });
});

export const chatWithFinBot = asyncHandler(async (req: Request, res: Response) => {
  const {
    familyId = 'fam-demo-001',
    memberName,
    memberRole,
    message,
    history = [],
  } = req.body || {};

  const cleanMessage = String(message || '').trim();
  if (!cleanMessage) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Chat message is required.' } });
    return;
  }

  const workspace = await getFullFamilyWorkspace(String(familyId));
  const summaryText = buildFinancialSummaryContext(workspace, memberName, memberRole);

  if (!env.geminiApiKey) {
    const fallback = buildLocalFallbackReply(cleanMessage, workspace);
    res.json({
      ...fallback,
      model: 'local-rules',
      source: 'local-fallback',
    });
    return;
  }

  const systemInstruction = [
    'You are FinBot, the built-in AI financial assistant inside the FinSync (Family Finance Sync) application.',
    'Answer concisely (2-5 sentences or crisp bullet points), clearly, and accurately using the live MongoDB FinSync workspace data below.',
    'Always use Indian Rupee formatting (₹) for amounts unless the workspace currency differs. Never invent numbers not present in the context.',
    '',
    'LIVE WORKSPACE CONTEXT (MongoDB FinSync):',
    summaryText,
  ].join('\n');

  const safeHistory = (Array.isArray(history) ? history : [])
    .slice(-8)
    .map((turn: ChatTurn) => ({
      role: turn.role === 'model' ? 'model' : 'user',
      parts: [{ text: String(turn.text || '') }],
    }));

  const payload = {
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: [
      ...safeHistory,
      {
        role: 'user',
        parts: [{ text: cleanMessage }],
      },
    ],
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 512,
    },
  };

  const modelsToTry = Array.from(new Set([env.geminiModel, 'gemini-3.5-flash-lite', 'gemini-flash-latest']));

  for (const modelName of modelsToTry) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`;
      const result = await postJsonIPv4(endpoint, { 'x-goog-api-key': env.geminiApiKey }, payload);

      if (result.status >= 200 && result.status < 300) {
        const parts: any[] = result.body?.candidates?.[0]?.content?.parts || [];
        const replyText = parts
          .filter((p) => typeof p?.text === 'string' && !p?.thought)
          .map((p) => p.text)
          .join('\n')
          .trim();

        if (replyText) {
          res.json({
            reply: replyText,
            model: modelName,
            source: 'gemini',
            suggestions: [
              'What is my total account balance?',
              'Any pending approval requests?',
              'How can we save more this month?',
            ],
          });
          return;
        }
      }
      console.warn(`[Gemini AI] Model ${modelName} returned status ${result.status}:`, result.body?.error?.message || '');
    } catch (err: any) {
      console.warn(`[Gemini AI] Model ${modelName} failed:`, err?.message);
    }
  }

  const fallback = buildLocalFallbackReply(cleanMessage, workspace);
  res.json({
    ...fallback,
    model: 'local-fallback',
    source: 'local-fallback',
  });
});
