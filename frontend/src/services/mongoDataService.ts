/* =========================================================
   MONGODB REST DATA SERVICE — FINSYNC (localhost:27017/FinSync)
   Connects the React frontend to the Express + Mongoose API
   and Gemini AI backend endpoints.
   ========================================================= */

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function requestJson<T>(path: string, options?: RequestInit): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('ffs_auth_token') : null;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options?.headers as Record<string, string>) || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = response.statusText || 'Request failed';
    let code = `HTTP_${response.status}`;
    try {
      const errBody = await response.json();
      if (errBody?.error?.message) message = errBody.error.message;
      if (errBody?.error?.code) code = errBody.error.code;
    } catch {
      // ignore non-json body
    }
    const err: any = new Error(message);
    err.code = code;
    err.status = response.status;
    throw err;
  }

  return response.json() as Promise<T>;
}

export interface MongoHealthResponse {
  status: string;
  service: string;
  timestamp: string;
  mongodb: {
    connected: boolean;
    host: string;
    database: string;
    mongoVersion: string;
    collectionsCount: number;
    collections: Array<{ name: string; count: number }>;
  };
  ai: {
    configured: boolean;
    model: string;
  };
}

export interface AiChatResponse {
  reply: string;
  actionNote?: string;
  model: string;
  source: 'gemini' | 'local-fallback';
  suggestions?: string[];
}

export const mongoDataService = {
  // Health & DB Diagnostics
  getHealth: () => requestJson<MongoHealthResponse>('/health'),

  // Auth
  register: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    mobile?: string;
  }) =>
    requestJson<{ token: string; user: any; familyId: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    requestJson<{ token: string; user: any; familyId: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getProfile: () => requestJson<{ user: any }>('/auth/profile'),

  // Workspace
  fetchWorkspace: (familyId: string) =>
    requestJson<{
      family: any;
      members: any[];
      categories: any[];
      accounts: any[];
      transactions: any[];
      budget: any;
      savingsGoals: any[];
      requests: any[];
      recurring: any[];
      approvalRules: any[];
      notifications: any[];
      auditLogs: any[];
      loans: any[];
      investments: any[];
      sharedExpenses: any[];
      invitations: any[];
      allowances: any[];
    }>(`/families/${encodeURIComponent(familyId)}/workspace`),

  createWorkspace: (payload: any) =>
    requestJson<any>('/families', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateFamily: (familyId: string, payload: any) =>
    requestJson<any>(`/families/${encodeURIComponent(familyId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  bulkImport: (familyId: string, payload: any) =>
    requestJson<any>(`/families/${encodeURIComponent(familyId)}/import`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  resetDemoWorkspace: () =>
    requestJson<any>('/families/fam-demo-001/reset', {
      method: 'POST',
    }),

  // Transactions
  createTransaction: (tx: any) =>
    requestJson<any>('/transactions', {
      method: 'POST',
      body: JSON.stringify(tx),
    }),

  deleteTransaction: (id: string, meta?: { user_id?: string; actor_name?: string }) =>
    requestJson<any>(`/transactions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      body: JSON.stringify(meta || {}),
    }),

  // Accounts
  createAccount: (acc: any) =>
    requestJson<any>('/accounts', {
      method: 'POST',
      body: JSON.stringify(acc),
    }),

  deleteAccount: (id: string, meta?: { actor_id?: string; actor_name?: string }) =>
    requestJson<any>(`/accounts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      body: JSON.stringify(meta || {}),
    }),

  transferFunds: (payload: {
    family_id: string;
    user_id: string;
    actor_name: string;
    fromAccountId: string;
    toAccountId: string;
    amountPaise: number;
    description: string;
    txId?: string;
  }) =>
    requestJson<any>('/accounts/transfer', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Budgets & Goals
  updateBudgetCategory: (
    familyId: string,
    payload: { categoryId: string; amountPaise: number; actorId?: string; actorName?: string }
  ) =>
    requestJson<any>(`/budgets/${encodeURIComponent(familyId)}/category`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  createGoal: (goal: any) =>
    requestJson<any>('/goals', {
      method: 'POST',
      body: JSON.stringify(goal),
    }),

  contributeGoal: (goalId: string, payload: { amountPaise: number; actorId?: string; actorName?: string }) =>
    requestJson<any>(`/goals/${encodeURIComponent(goalId)}/contribute`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Requests
  createRequest: (req: any) =>
    requestJson<any>('/requests', {
      method: 'POST',
      body: JSON.stringify(req),
    }),

  approveRequest: (
    requestId: string,
    payload: { reviewerId: string; reviewerName: string; review_comment?: string; account_id?: string }
  ) =>
    requestJson<any>(`/requests/${encodeURIComponent(requestId)}/approve`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  rejectRequest: (
    requestId: string,
    payload: { reviewerId: string; reviewerName: string; review_comment?: string }
  ) =>
    requestJson<any>(`/requests/${encodeURIComponent(requestId)}/reject`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Members & Invitations
  inviteMember: (member: any) =>
    requestJson<any>('/members', {
      method: 'POST',
      body: JSON.stringify(member),
    }),

  updateMember: (memberId: string, patch: any) =>
    requestJson<any>(`/members/${encodeURIComponent(memberId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  removeMember: (memberId: string, meta?: { actor_id?: string; actor_name?: string }) =>
    requestJson<any>(`/members/${encodeURIComponent(memberId)}`, {
      method: 'DELETE',
      body: JSON.stringify(meta || {}),
    }),

  disburseAllowance: (memberId: string, amountPaise: number, meta?: { actor_id?: string; actor_name?: string }) =>
    requestJson<any>(`/members/${encodeURIComponent(memberId)}/allowance`, {
      method: 'POST',
      body: JSON.stringify({ amountPaise, ...meta }),
    }),

  transferBetweenMembers: (payload: any) =>
    requestJson<any>('/members/transfer', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createInvitation: (inv: any) =>
    requestJson<any>('/invitations', {
      method: 'POST',
      body: JSON.stringify(inv),
    }),

  acceptInvitation: (code: string, member: any) =>
    requestJson<any>('/invitations/accept', {
      method: 'POST',
      body: JSON.stringify({ code, member }),
    }),

  revokeInvitation: (id: string) =>
    requestJson<any>(`/invitations/${encodeURIComponent(id)}/revoke`, {
      method: 'POST',
    }),

  // Loans, Investments, Shared Expenses, Recurring, Notifications
  createLoan: (loan: any) =>
    requestJson<any>('/loans', {
      method: 'POST',
      body: JSON.stringify(loan),
    }),

  recordLoanEmi: (loanId: string, payload: any) =>
    requestJson<any>(`/loans/${encodeURIComponent(loanId)}/emi`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteLoan: (loanId: string) =>
    requestJson<any>(`/loans/${encodeURIComponent(loanId)}`, {
      method: 'DELETE',
    }),

  createInvestment: (inv: any) =>
    requestJson<any>('/investments', {
      method: 'POST',
      body: JSON.stringify(inv),
    }),

  updateInvestment: (invId: string, current_value: number) =>
    requestJson<any>(`/investments/${encodeURIComponent(invId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ current_value }),
    }),

  deleteInvestment: (invId: string) =>
    requestJson<any>(`/investments/${encodeURIComponent(invId)}`, {
      method: 'DELETE',
    }),

  createSharedExpense: (split: any) =>
    requestJson<any>('/shared-expenses', {
      method: 'POST',
      body: JSON.stringify(split),
    }),

  settleSharedExpense: (splitId: string, memberId: string) =>
    requestJson<any>(`/shared-expenses/${encodeURIComponent(splitId)}/settle`, {
      method: 'POST',
      body: JSON.stringify({ memberId }),
    }),

  markRecurringPaid: (id: string, payload: any) =>
    requestJson<any>(`/recurring/${encodeURIComponent(id)}/pay`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  markNotificationRead: (id: string) =>
    requestJson<any>(`/notifications/${encodeURIComponent(id)}/read`, {
      method: 'POST',
    }),

  markAllNotificationsRead: (familyId: string) =>
    requestJson<any>(`/notifications/family/${encodeURIComponent(familyId)}/read-all`, {
      method: 'POST',
    }),

  // Gemini AI Mini Chatbot
  chatWithAi: (payload: {
    familyId: string;
    memberName?: string;
    memberRole?: string;
    message: string;
    history?: Array<{ role: 'user' | 'model'; text: string }>;
    contextSnapshot?: Record<string, unknown>;
  }) =>
    requestJson<AiChatResponse>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAiStatus: () => requestJson<{ configured: boolean; model: string }>('/ai/status'),
};
