/* =========================================================
   API CONTRACTS & BACKEND SERVICE CLIENT
   Connected to Express + MongoDB (localhost:27017/FinSync)
   ========================================================= */

import {
  Family,
  FamilyMember,
  Transaction,
  Budget,
  ExpenseRequest,
} from '../types';

export interface ApiResponse<T> {
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export class FamilyFinanceApiClient {
  private baseUrl: string;

  constructor(baseUrl = import.meta.env.VITE_API_BASE_URL || '/api') {
    this.baseUrl = baseUrl;
  }

  async getHealth(): Promise<ApiResponse<any>> {
    return this.fetchJson<any>(`${this.baseUrl}/health`);
  }

  async getProfile(): Promise<ApiResponse<FamilyMember>> {
    return this.fetchJson<FamilyMember>(`${this.baseUrl}/auth/profile`);
  }

  async getFamily(familyId: string): Promise<ApiResponse<Family>> {
    return this.fetchJson<Family>(`${this.baseUrl}/families/${familyId}/workspace`);
  }

  async getTransactions(familyId: string): Promise<ApiResponse<Transaction[]>> {
    return this.fetchJson<Transaction[]>(`${this.baseUrl}/transactions?family_id=${familyId}`);
  }

  async createTransaction(tx: Partial<Transaction>): Promise<ApiResponse<Transaction>> {
    return this.fetchJson<Transaction>(`${this.baseUrl}/transactions`, {
      method: 'POST',
      body: JSON.stringify(tx),
    });
  }

  async getBudgets(familyId: string): Promise<ApiResponse<Budget[]>> {
    return this.fetchJson<Budget[]>(`${this.baseUrl}/budgets?family_id=${familyId}`);
  }

  async getRequests(familyId: string): Promise<ApiResponse<ExpenseRequest[]>> {
    return this.fetchJson<ExpenseRequest[]>(`${this.baseUrl}/requests?family_id=${familyId}`);
  }

  async approveRequest(requestId: string, comment?: string): Promise<ApiResponse<ExpenseRequest>> {
    return this.fetchJson<ExpenseRequest>(`${this.baseUrl}/requests/${requestId}/approve`, {
      method: 'POST',
      body: JSON.stringify({ review_comment: comment }),
    });
  }

  async rejectRequest(requestId: string, comment?: string): Promise<ApiResponse<ExpenseRequest>> {
    return this.fetchJson<ExpenseRequest>(`${this.baseUrl}/requests/${requestId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ review_comment: comment }),
    });
  }

  private async fetchJson<T>(endpoint: string, options?: RequestInit): Promise<ApiResponse<T>> {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('ffs_auth_token') : null;
      const res = await fetch(endpoint, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        ...options,
      });

      if (!res.ok) {
        return {
          error: {
            code: `HTTP_${res.status}`,
            message: res.statusText || 'Server API Error',
          },
        };
      }

      const data = await res.json();
      return { data };
    } catch (err: any) {
      return {
        error: {
          code: 'NETWORK_ERROR',
          message: err.message || 'Failed to connect to backend service',
        },
      };
    }
  }
}

export const apiClient = new FamilyFinanceApiClient();
