import { Request, Response } from 'express';
import { BudgetModel, SavingsGoalModel } from '@finsync/db';
import { asyncHandler } from '../middleware/errorHandler';
import { createId, recordAudit } from '../services/workspaceService';

export const getBudgets = asyncHandler(async (req: Request, res: Response) => {
  const familyId = String(req.query.family_id || 'fam-demo-001');
  const budgets = await BudgetModel.find({ family_id: familyId }).lean();
  res.json(budgets.map(({ _id, ...rest }) => rest));
});

export const updateBudgetCategory = asyncHandler(async (req: Request, res: Response) => {
  const familyId = String(req.params.familyId);
  const { categoryId, amountPaise, actorId = 'system', actorName = 'Family Member' } = req.body || {};

  const budget = await BudgetModel.findOne({ family_id: familyId });
  if (!budget) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Budget not found.' } });
    return;
  }

  const existingCat = budget.categories.find((c: any) => c.category_id === categoryId);
  if (existingCat) {
    existingCat.allocated_amount = Number(amountPaise);
  } else {
    budget.categories.push({
      id: createId('bc'),
      budget_id: budget.id,
      category_id: categoryId,
      allocated_amount: Number(amountPaise),
    });
  }

  budget.total_amount = budget.categories.reduce((sum: number, c: any) => sum + Number(c.allocated_amount || 0), 0);
  budget.updated_at = new Date().toISOString();
  budget.markModified('categories');
  await budget.save();

  await recordAudit({
    family_id: familyId,
    user_id: actorId,
    user_name: actorName,
    action: 'BUDGET_CATEGORY_UPDATED',
    entity_type: 'budget',
    entity_id: categoryId,
    metadata: { amount: Number(amountPaise) },
  });

  res.json(budget.toJSON());
});

export const getGoals = asyncHandler(async (req: Request, res: Response) => {
  const familyId = String(req.query.family_id || 'fam-demo-001');
  const goals = await SavingsGoalModel.find({ family_id: familyId }).lean();
  res.json(goals.map(({ _id, ...rest }) => rest));
});

export const createGoal = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body || {};
  const now = new Date().toISOString();
  const goalDoc = await SavingsGoalModel.create({
    id: body.id || createId('goal'),
    family_id: body.family_id || 'fam-demo-001',
    name: body.name,
    description: body.description || '',
    target_amount: Number(body.target_amount || 0),
    current_amount: Number(body.current_amount || 0),
    target_date: body.target_date,
    created_by: body.created_by || 'user-raj',
    status: body.status || 'in_progress',
    icon: body.icon || 'Target',
    created_at: body.created_at || now,
    updated_at: now,
  });

  await recordAudit({
    family_id: goalDoc.family_id,
    user_id: goalDoc.created_by,
    user_name: body.actor_name || goalDoc.created_by,
    action: 'GOAL_CREATED',
    entity_type: 'savings_goal',
    entity_id: goalDoc.id,
    metadata: { name: goalDoc.name, target: goalDoc.target_amount },
  });

  res.status(201).json(goalDoc.toJSON());
});

export const contributeToGoal = asyncHandler(async (req: Request, res: Response) => {
  const goalId = String(req.params.id);
  const { amountPaise, actorId = 'system', actorName = 'Family Member' } = req.body || {};

  const goal = await SavingsGoalModel.findOne({ id: goalId });
  if (!goal) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Savings goal not found.' } });
    return;
  }

  goal.current_amount = Math.min(goal.target_amount, goal.current_amount + Number(amountPaise || 0));
  if (goal.current_amount >= goal.target_amount) {
    goal.status = 'completed';
  }
  goal.updated_at = new Date().toISOString();
  await goal.save();

  await recordAudit({
    family_id: goal.family_id,
    user_id: actorId,
    user_name: actorName,
    action: 'GOAL_CONTRIBUTION',
    entity_type: 'savings_goal',
    entity_id: goalId,
    metadata: { amount: Number(amountPaise || 0) },
  });

  res.json(goal.toJSON());
});
