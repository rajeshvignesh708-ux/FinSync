import { Request, Response } from 'express';
import { AccountModel, ExpenseRequestModel, TransactionModel } from '@finsync/db';
import { asyncHandler } from '../middleware/errorHandler';
import {
  adjustAccountBalance,
  createId,
  createNotification,
  recordAudit,
} from '../services/workspaceService';

export const getRequests = asyncHandler(async (req: Request, res: Response) => {
  const familyId = String(req.query.family_id || 'fam-demo-001');
  const requests = await ExpenseRequestModel.find({ family_id: familyId })
    .sort({ created_at: -1 })
    .lean();
  res.json(requests.map(({ _id, ...rest }) => rest));
});

export const createRequest = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body || {};
  const now = new Date().toISOString();
  const reqDoc = await ExpenseRequestModel.create({
    id: body.id || createId('req'),
    family_id: body.family_id || 'fam-demo-001',
    requested_by: body.requested_by || 'user-raj',
    requester_name: body.requester_name || 'Member',
    amount: Number(body.amount || 0),
    category_id: body.category_id || 'cat-other-expense',
    title: body.title || 'Expense Request',
    description: body.description || '',
    request_type: body.request_type,
    status: body.status || 'pending',
    reviewed_by: body.reviewed_by,
    reviewer_name: body.reviewer_name,
    reviewed_at: body.reviewed_at,
    review_comment: body.review_comment,
    created_at: body.created_at || now,
  });

  await recordAudit({
    family_id: reqDoc.family_id,
    user_id: reqDoc.requested_by,
    user_name: reqDoc.requester_name,
    action: 'REQUEST_SUBMITTED',
    entity_type: 'request',
    entity_id: reqDoc.id,
    metadata: { title: reqDoc.title, amount: reqDoc.amount },
  });

  res.status(201).json(reqDoc.toJSON());
});

export const approveRequest = asyncHandler(async (req: Request, res: Response) => {
  const requestId = String(req.params.id);
  const { reviewerId = 'user-raj', reviewerName = 'Family Head', review_comment, account_id } = req.body || {};
  const existing = await ExpenseRequestModel.findOne({ id: requestId });

  if (!existing) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Expense request not found.' } });
    return;
  }

  if (existing.status !== 'pending') {
    res.json(existing.toJSON());
    return;
  }

  const now = new Date().toISOString();
  existing.status = 'approved';
  existing.reviewed_by = reviewerId;
  existing.reviewer_name = reviewerName;
  existing.reviewed_at = now;
  existing.review_comment = review_comment || 'Approved by reviewer';
  await existing.save();

  const primaryAccount = account_id
    ? { id: account_id }
    : await AccountModel.findOne({ family_id: existing.family_id }).lean();

  if (primaryAccount?.id) {
    await TransactionModel.create({
      id: createId('tx'),
      family_id: existing.family_id,
      user_id: existing.requested_by,
      account_id: primaryAccount.id,
      category_id: existing.category_id,
      type: 'expense',
      amount: existing.amount,
      description: `Approved Request: ${existing.title}`,
      transaction_date: now,
      payment_method: 'Family Request Approval',
      is_shared: true,
      status: 'cleared',
      created_at: now,
      updated_at: now,
    });
    await adjustAccountBalance(primaryAccount.id, -existing.amount);
  }

  await recordAudit({
    family_id: existing.family_id,
    user_id: reviewerId,
    user_name: reviewerName,
    action: 'REQUEST_APPROVED',
    entity_type: 'request',
    entity_id: requestId,
    metadata: { requester: existing.requester_name, amount: existing.amount },
  });

  await createNotification({
    family_id: existing.family_id,
    user_id: existing.requested_by,
    type: 'request_resolved',
    title: `Request Approved: ${existing.title}`,
    message: `Your request for ₹${(existing.amount / 100).toLocaleString('en-IN')} was approved by ${reviewerName}.`,
  });

  res.json(existing.toJSON());
});

export const rejectRequest = asyncHandler(async (req: Request, res: Response) => {
  const requestId = String(req.params.id);
  const { reviewerId = 'user-raj', reviewerName = 'Family Head', review_comment } = req.body || {};
  const existing = await ExpenseRequestModel.findOne({ id: requestId });

  if (!existing) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Expense request not found.' } });
    return;
  }

  existing.status = 'rejected';
  existing.reviewed_by = reviewerId;
  existing.reviewer_name = reviewerName;
  existing.reviewed_at = new Date().toISOString();
  existing.review_comment = review_comment || 'Request declined';
  await existing.save();

  await recordAudit({
    family_id: existing.family_id,
    user_id: reviewerId,
    user_name: reviewerName,
    action: 'REQUEST_REJECTED',
    entity_type: 'request',
    entity_id: requestId,
    metadata: { requester: existing.requester_name, amount: existing.amount },
  });

  await createNotification({
    family_id: existing.family_id,
    user_id: existing.requested_by,
    type: 'request_resolved',
    title: `Request Declined: ${existing.title}`,
    message: `Your request for ₹${(existing.amount / 100).toLocaleString('en-IN')} was rejected by ${reviewerName}.`,
  });

  res.json(existing.toJSON());
});
