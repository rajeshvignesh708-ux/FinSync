import { Request, Response } from 'express';
import { AccountModel, TransactionModel } from '@finsync/db';
import { asyncHandler } from '../middleware/errorHandler';
import { adjustAccountBalance, createId, recordAudit } from '../services/workspaceService';

export const getAccounts = asyncHandler(async (req: Request, res: Response) => {
  const familyId = String(req.query.family_id || 'fam-demo-001');
  const accounts = await AccountModel.find({ family_id: familyId }).lean();
  res.json(accounts.map(({ _id, ...rest }) => rest));
});

export const createAccount = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body || {};
  const now = new Date().toISOString();
  const accDoc = await AccountModel.create({
    id: body.id || createId('acc'),
    family_id: body.family_id || 'fam-demo-001',
    name: body.name || 'New Account',
    type: body.type || 'bank',
    balance: Number(body.balance || 0),
    currency: body.currency || 'INR',
    account_number_mask: body.account_number_mask,
    is_shared: body.is_shared ?? true,
    visibility: body.visibility,
    owner_member_id: body.owner_member_id,
    created_at: body.created_at || now,
  });

  await recordAudit({
    family_id: accDoc.family_id,
    user_id: body.actor_id || 'system',
    user_name: body.actor_name || 'Family Member',
    action: 'ACCOUNT_CREATED',
    entity_type: 'account',
    entity_id: accDoc.id,
    metadata: { name: accDoc.name, type: accDoc.type },
  });

  res.status(201).json(accDoc.toJSON());
});

export const deleteAccount = asyncHandler(async (req: Request, res: Response) => {
  const accId = String(req.params.id);
  const deleted = await AccountModel.findOneAndDelete({ id: accId }).lean();

  if (!deleted) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Account not found.' } });
    return;
  }

  await recordAudit({
    family_id: deleted.family_id,
    user_id: String(req.body?.actor_id || 'system'),
    user_name: String(req.body?.actor_name || 'Family Member'),
    action: 'ACCOUNT_DELETED',
    entity_type: 'account',
    entity_id: accId,
  });

  res.json({ deleted: true, id: accId });
});

export const transferFunds = asyncHandler(async (req: Request, res: Response) => {
  const { family_id = 'fam-demo-001', user_id = 'user-raj', actor_name = 'Family Member', fromAccountId, toAccountId, amountPaise, description, txId } = req.body || {};

  if (!fromAccountId || !toAccountId || fromAccountId === toAccountId || Number(amountPaise) <= 0) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Valid source, destination, and positive amount are required.' } });
    return;
  }

  const amount = Number(amountPaise);
  await Promise.all([
    adjustAccountBalance(fromAccountId, -amount),
    adjustAccountBalance(toAccountId, amount),
  ]);

  const now = new Date().toISOString();
  const txDoc = await TransactionModel.create({
    id: txId || createId('tx-transfer'),
    family_id,
    user_id,
    account_id: fromAccountId,
    category_id: 'cat-transfers',
    type: 'transfer',
    amount,
    description: description || 'Internal Account Transfer',
    transaction_date: now,
    payment_method: 'Internal Transfer',
    is_shared: true,
    status: 'cleared',
    from_account_id: fromAccountId,
    to_account_id: toAccountId,
    created_at: now,
    updated_at: now,
  });

  await recordAudit({
    family_id,
    user_id,
    user_name: actor_name,
    action: 'ACCOUNT_TRANSFER',
    entity_type: 'account',
    entity_id: fromAccountId,
    metadata: { fromAccountId, toAccountId, amountPaise: amount },
  });

  res.status(201).json({ transaction: txDoc.toJSON() });
});
