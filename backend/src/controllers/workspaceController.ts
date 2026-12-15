import { Request, Response } from 'express';
import {
  FamilyModel,
  FamilyMemberModel,
  CategoryModel,
  AccountModel,
  TransactionModel,
  BudgetModel,
  SavingsGoalModel,
  DEMO_CATEGORIES_DOCS,
  seedFinSyncDatabase,
} from '@finsync/db';
import { asyncHandler } from '../middleware/errorHandler';
import { createId, getFullFamilyWorkspace, recordAudit } from '../services/workspaceService';

export const getWorkspace = asyncHandler(async (req: Request, res: Response) => {
  const familyId = String(req.params.familyId || 'fam-demo-001');
  const workspace = await getFullFamilyWorkspace(familyId);

  if (!workspace) {
    res.status(404).json({ error: { code: 'FAMILY_NOT_FOUND', message: `Workspace ${familyId} not found.` } });
    return;
  }

  res.json(workspace);
});

export const createWorkspace = asyncHandler(async (req: Request, res: Response) => {
  const { family, headMember, accounts, transactions, budget } = req.body || {};
  const now = new Date().toISOString();

  const familyId = family?.id || createId('fam');
  const familyDoc = await FamilyModel.findOneAndUpdate(
    { id: familyId },
    {
      $set: {
        id: familyId,
        name: family?.name || 'My Family Workspace',
        owner_id: family?.owner_id || headMember?.user_id || createId('usr'),
        currency: family?.currency || 'INR',
        timezone: family?.timezone || 'Asia/Kolkata',
        created_at: family?.created_at || now,
        updated_at: now,
      },
    },
    { upsert: true, new: true }
  ).lean();

  if (headMember) {
    await FamilyMemberModel.findOneAndUpdate(
      { id: headMember.id },
      { $set: { ...headMember, family_id: familyId } },
      { upsert: true }
    );
  }

  if (Array.isArray(accounts) && accounts.length > 0) {
    await AccountModel.insertMany(accounts.map((a: any) => ({ ...a, family_id: familyId })));
  }

  if (Array.isArray(transactions) && transactions.length > 0) {
    await TransactionModel.insertMany(transactions.map((t: any) => ({ ...t, family_id: familyId })));
  }

  if (budget) {
    await BudgetModel.findOneAndUpdate(
      { id: budget.id },
      { $set: { ...budget, family_id: familyId } },
      { upsert: true }
    );
  }

  const existingCats = await CategoryModel.countDocuments({ family_id: familyId });
  if (existingCats === 0) {
    await CategoryModel.insertMany(
      DEMO_CATEGORIES_DOCS.map((c) => ({
        ...c,
        id: `${c.id}-${familyId.slice(-5)}`,
        family_id: familyId,
      }))
    );
  }

  await recordAudit({
    family_id: familyId,
    user_id: headMember?.user_id || familyDoc?.owner_id || 'system',
    user_name: headMember?.user?.name || 'Family Head',
    action: 'FAMILY_WORKSPACE_CREATED',
    entity_type: 'family',
    entity_id: familyId,
    metadata: { name: familyDoc?.name },
  });

  const workspace = await getFullFamilyWorkspace(familyId);
  res.status(201).json(workspace);
});

export const updateFamilyDetails = asyncHandler(async (req: Request, res: Response) => {
  const familyId = String(req.params.familyId);
  const { name, currency, timezone, actorId, actorName } = req.body || {};

  const updated = await FamilyModel.findOneAndUpdate(
    { id: familyId },
    {
      $set: {
        ...(name ? { name: String(name).trim() } : {}),
        ...(currency ? { currency } : {}),
        ...(timezone ? { timezone } : {}),
        updated_at: new Date().toISOString(),
      },
    },
    { new: true }
  ).lean();

  if (!updated) {
    res.status(404).json({ error: { code: 'FAMILY_NOT_FOUND', message: 'Family not found.' } });
    return;
  }

  await recordAudit({
    family_id: familyId,
    user_id: actorId || 'system',
    user_name: actorName || 'Family Head',
    action: 'family.name_updated',
    entity_type: 'family',
    entity_id: familyId,
    metadata: { new_name: updated.name },
  });

  res.json({ family: updated });
});

export const bulkImportWorkspace = asyncHandler(async (req: Request, res: Response) => {
  const familyId = String(req.params.familyId);
  const { members = [], accounts = [], transactions = [], savingsGoals = [] } = req.body || {};

  if (members.length) await FamilyMemberModel.insertMany(members.map((m: any) => ({ ...m, family_id: familyId })));
  if (accounts.length) await AccountModel.insertMany(accounts.map((a: any) => ({ ...a, family_id: familyId })));
  if (transactions.length) await TransactionModel.insertMany(transactions.map((t: any) => ({ ...t, family_id: familyId })));
  if (savingsGoals.length) await SavingsGoalModel.insertMany(savingsGoals.map((g: any) => ({ ...g, family_id: familyId })));

  const workspace = await getFullFamilyWorkspace(familyId);
  res.json(workspace);
});

export const resetDemoWorkspace = asyncHandler(async (_req: Request, res: Response) => {
  await seedFinSyncDatabase({ forceResetDemo: true });
  const workspace = await getFullFamilyWorkspace('fam-demo-001');
  res.json(workspace);
});
