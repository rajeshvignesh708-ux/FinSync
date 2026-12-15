import { Request, Response } from 'express';
import {
  AuditLogModel,
  InvestmentModel,
  LoanModel,
  NotificationModel,
  RecurringTransactionModel,
  SharedExpenseModel,
  TransactionModel,
} from '@finsync/db';
import { asyncHandler } from '../middleware/errorHandler';
import { createId, recordAudit } from '../services/workspaceService';

// ---- LOANS ----
export const createLoan = asyncHandler(async (req: Request, res: Response) => {
  const doc = await LoanModel.create({ ...req.body, id: req.body?.id || createId('loan') });
  res.status(201).json(doc.toJSON());
});

export const recordLoanEmi = asyncHandler(async (req: Request, res: Response) => {
  const loanId = String(req.params.id);
  const amountPaise = Number(req.body?.amountPaise || 0);
  const loan = await LoanModel.findOne({ id: loanId });
  if (!loan) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Loan not found.' } });
    return;
  }

  loan.remaining_balance = Math.max(0, loan.remaining_balance - amountPaise);
  loan.total_paid += amountPaise;
  if (loan.remaining_balance === 0) loan.status = 'closed';
  await loan.save();

  const now = new Date().toISOString();
  await TransactionModel.create({
    id: req.body?.txId || createId('tx-emi'),
    family_id: loan.family_id,
    user_id: req.body?.user_id || 'user-raj',
    account_id: req.body?.account_id || 'acc-hdfc',
    category_id: 'cat-utilities',
    type: 'expense',
    amount: amountPaise,
    description: `EMI Payment: ${loan.name}`,
    transaction_date: now,
    payment_method: 'Auto-Debit Net Banking',
    is_shared: true,
    status: 'cleared',
    created_at: now,
    updated_at: now,
  });

  await recordAudit({
    family_id: loan.family_id,
    user_id: req.body?.user_id || 'user-raj',
    user_name: req.body?.actor_name || 'Family Member',
    action: 'EMI_PAYMENT_RECORDED',
    entity_type: 'loan',
    entity_id: loanId,
    metadata: { amountPaise },
  });

  res.json(loan.toJSON());
});

export const deleteLoan = asyncHandler(async (req: Request, res: Response) => {
  await LoanModel.deleteOne({ id: String(req.params.id) });
  res.json({ deleted: true });
});

// ---- INVESTMENTS ----
export const createInvestment = asyncHandler(async (req: Request, res: Response) => {
  const doc = await InvestmentModel.create({ ...req.body, id: req.body?.id || createId('inv') });
  res.status(201).json(doc.toJSON());
});

export const updateInvestment = asyncHandler(async (req: Request, res: Response) => {
  const updated = await InvestmentModel.findOneAndUpdate(
    { id: String(req.params.id) },
    { $set: { current_value: Number(req.body?.current_value || 0) } },
    { new: true }
  ).lean();
  res.json(updated);
});

export const deleteInvestment = asyncHandler(async (req: Request, res: Response) => {
  await InvestmentModel.deleteOne({ id: String(req.params.id) });
  res.json({ deleted: true });
});

// ---- SHARED EXPENSES ----
export const createSharedExpense = asyncHandler(async (req: Request, res: Response) => {
  const doc = await SharedExpenseModel.create({ ...req.body, id: req.body?.id || createId('split') });
  res.status(201).json(doc.toJSON());
});

export const settleSharedExpense = asyncHandler(async (req: Request, res: Response) => {
  const splitId = String(req.params.id);
  const { memberId } = req.body || {};
  const split = await SharedExpenseModel.findOne({ id: splitId });
  if (!split) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Shared expense not found.' } });
    return;
  }

  split.shares = split.shares.map((s: any) =>
    s.member_id === memberId ? { ...s, settled: true, settled_at: new Date().toISOString() } : s
  );
  split.markModified('shares');
  await split.save();
  res.json(split.toJSON());
});

// ---- RECURRING ----
export const markRecurringPaid = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const item = await RecurringTransactionModel.findOne({ id }).lean();
  if (!item) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Recurring item not found.' } });
    return;
  }

  const now = new Date().toISOString();
  const tx = await TransactionModel.create({
    id: req.body?.txId || createId('tx-rec'),
    family_id: item.family_id,
    user_id: req.body?.user_id || item.created_by,
    account_id: item.account_id,
    category_id: item.category_id,
    type: 'expense',
    amount: item.amount,
    description: `Bill Paid: ${item.description}`,
    transaction_date: now,
    payment_method: 'Auto-Debit',
    is_shared: true,
    status: 'cleared',
    created_at: now,
    updated_at: now,
  });

  res.status(201).json(tx.toJSON());
});

// ---- NOTIFICATIONS ----
export const markNotificationRead = asyncHandler(async (req: Request, res: Response) => {
  const updated = await NotificationModel.findOneAndUpdate(
    { id: String(req.params.id) },
    { $set: { read_at: new Date().toISOString() } },
    { new: true }
  ).lean();
  res.json(updated);
});

export const markAllNotificationsRead = asyncHandler(async (req: Request, res: Response) => {
  const familyId = String(req.params.familyId);
  await NotificationModel.updateMany(
    { family_id: familyId, read_at: null },
    { $set: { read_at: new Date().toISOString() } }
  );
  res.json({ success: true });
});

// ---- AUDIT LOGS ----
export const getAuditLogs = asyncHandler(async (req: Request, res: Response) => {
  const familyId = String(req.query.family_id || 'fam-demo-001');
  const logs = await AuditLogModel.find({ family_id: familyId }).sort({ created_at: -1 }).limit(100).lean();
  res.json(logs.map(({ _id, ...rest }) => rest));
});
