import { Request, Response } from 'express';
import { TransactionModel } from '@finsync/db';
import { asyncHandler } from '../middleware/errorHandler';
import { adjustAccountBalance, createId, recordAudit } from '../services/workspaceService';

export const getTransactions = asyncHandler(async (req: Request, res: Response) => {
  const familyId = String(req.query.family_id || 'fam-demo-001');
  const transactions = await TransactionModel.find({ family_id: familyId })
    .sort({ transaction_date: -1 })
    .lean();
  res.json(transactions.map(({ _id, ...rest }) => rest));
});

export const createTransaction = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body || {};
  const now = new Date().toISOString();
  const txId = body.id || createId('tx');

  const txDoc = await TransactionModel.create({
    id: txId,
    family_id: body.family_id || 'fam-demo-001',
    user_id: body.user_id || 'user-raj',
    account_id: body.account_id || 'acc-hdfc',
    category_id: body.category_id || 'cat-other-expense',
    custom_category: body.custom_category ?? null,
    type: body.type || 'expense',
    amount: Number(body.amount || 0),
    description: body.description || 'Transaction',
    transaction_date: body.transaction_date || now,
    payment_method: body.payment_method || 'UPI',
    notes: body.notes,
    is_shared: body.is_shared ?? true,
    visibility: body.visibility,
    internal_transfer_type: body.internal_transfer_type,
    idempotency_key: body.idempotency_key,
    status: body.status || 'cleared',
    receipt_url: body.receipt_url,
    from_account_id: body.from_account_id,
    to_account_id: body.to_account_id,
    created_at: body.created_at || now,
    updated_at: now,
  });

  if (txDoc.type === 'income' || txDoc.type === 'expense') {
    const delta = txDoc.type === 'income' ? txDoc.amount : -txDoc.amount;
    await adjustAccountBalance(txDoc.account_id, delta);
  }

  await recordAudit({
    family_id: txDoc.family_id,
    user_id: txDoc.user_id,
    user_name: body.actor_name || txDoc.user_id,
    action: 'TRANSACTION_CREATED',
    entity_type: 'transaction',
    entity_id: txDoc.id,
    metadata: { type: txDoc.type, amount: txDoc.amount, description: txDoc.description },
  });

  res.status(201).json(txDoc.toJSON());
});

export const deleteTransaction = asyncHandler(async (req: Request, res: Response) => {
  const txId = String(req.params.id);
  const existing = await TransactionModel.findOne({ id: txId }).lean();

  if (!existing) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Transaction not found.' } });
    return;
  }

  await TransactionModel.deleteOne({ id: txId });

  if (existing.type === 'income' || existing.type === 'expense') {
    const delta = existing.type === 'income' ? -existing.amount : existing.amount;
    await adjustAccountBalance(existing.account_id, delta);
  }

  await recordAudit({
    family_id: existing.family_id,
    user_id: String(req.body?.user_id || existing.user_id),
    user_name: String(req.body?.actor_name || existing.user_id),
    action: 'TRANSACTION_DELETED',
    entity_type: 'transaction',
    entity_id: txId,
    metadata: { description: existing.description, amount: existing.amount },
  });

  res.json({ deleted: true, id: txId });
});
