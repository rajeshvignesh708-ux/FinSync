import { Router } from 'express';
import { getHealth } from '../controllers/healthController';
import { register, login, getCurrentProfile } from '../controllers/authController';
import {
  getWorkspace,
  createWorkspace,
  updateFamilyDetails,
  bulkImportWorkspace,
  resetDemoWorkspace,
} from '../controllers/workspaceController';
import { getTransactions, createTransaction, deleteTransaction } from '../controllers/transactionController';
import { getAccounts, createAccount, deleteAccount, transferFunds } from '../controllers/accountController';
import { getBudgets, updateBudgetCategory, getGoals, createGoal, contributeToGoal } from '../controllers/budgetGoalController';
import { getRequests, createRequest, approveRequest, rejectRequest } from '../controllers/requestController';
import {
  getMembers,
  inviteMember,
  updateMember,
  removeMember,
  disburseAllowance,
  transferBetweenMembers,
  createInvitation,
  lookupInvitation,
  acceptInvitation,
  revokeInvitation,
} from '../controllers/memberController';
import {
  createLoan,
  recordLoanEmi,
  deleteLoan,
  createInvestment,
  updateInvestment,
  deleteInvestment,
  createSharedExpense,
  settleSharedExpense,
  markRecurringPaid,
  markNotificationRead,
  markAllNotificationsRead,
  getAuditLogs,
} from '../controllers/financeModulesController';
import { chatWithFinBot, getAiStatus } from '../controllers/aiController';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Health & Diagnostics
router.get('/health', getHealth);

// Authentication
router.post('/auth/register', register);
router.post('/auth/login', login);
router.get('/auth/profile', requireAuth, getCurrentProfile);

// Family Workspaces
router.get('/families/:familyId/workspace', getWorkspace);
router.post('/families', createWorkspace);
router.patch('/families/:familyId', updateFamilyDetails);
router.post('/families/:familyId/import', bulkImportWorkspace);
router.post('/families/fam-demo-001/reset', resetDemoWorkspace);

// Transactions
router.get('/transactions', getTransactions);
router.post('/transactions', createTransaction);
router.delete('/transactions/:id', deleteTransaction);

// Accounts & Transfers
router.get('/accounts', getAccounts);
router.post('/accounts', createAccount);
router.delete('/accounts/:id', deleteAccount);
router.post('/accounts/transfer', transferFunds);

// Budgets & Goals
router.get('/budgets', getBudgets);
router.put('/budgets/:familyId/category', updateBudgetCategory);
router.get('/goals', getGoals);
router.post('/goals', createGoal);
router.post('/goals/:id/contribute', contributeToGoal);

// Expense Requests & Approval Workflow
router.get('/requests', getRequests);
router.post('/requests', createRequest);
router.post('/requests/:id/approve', approveRequest);
router.post('/requests/:id/reject', rejectRequest);

// Members & Invitations
router.get('/members', getMembers);
router.post('/members', inviteMember);
router.patch('/members/:id', updateMember);
router.delete('/members/:id', removeMember);
router.post('/members/:id/allowance', disburseAllowance);
router.post('/members/transfer', transferBetweenMembers);

router.post('/invitations', createInvitation);
router.get('/invitations/lookup', lookupInvitation);
router.post('/invitations/accept', acceptInvitation);
router.post('/invitations/:id/revoke', revokeInvitation);

// Loans, Investments, Shared Expenses, Recurring, Notifications, Audit Logs
router.post('/loans', createLoan);
router.post('/loans/:id/emi', recordLoanEmi);
router.delete('/loans/:id', deleteLoan);

router.post('/investments', createInvestment);
router.patch('/investments/:id', updateInvestment);
router.delete('/investments/:id', deleteInvestment);

router.post('/shared-expenses', createSharedExpense);
router.post('/shared-expenses/:id/settle', settleSharedExpense);

router.post('/recurring/:id/pay', markRecurringPaid);

router.post('/notifications/:id/read', markNotificationRead);
router.post('/notifications/family/:familyId/read-all', markAllNotificationsRead);

router.get('/audit-logs', getAuditLogs);

// Gemini AI Mini Chatbot & Financial Advisor
router.get('/ai/status', getAiStatus);
router.post('/ai/chat', chatWithFinBot);

export default router;
