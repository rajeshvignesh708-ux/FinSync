import {
  FamilyModel,
  FamilyMemberModel,
  CategoryModel,
  AccountModel,
  TransactionModel,
  BudgetModel,
  SavingsGoalModel,
  ExpenseRequestModel,
  RecurringTransactionModel,
  ApprovalRuleModel,
  NotificationModel,
  AuditLogModel,
  LoanModel,
  InvestmentModel,
  SharedExpenseModel,
  FamilyInvitationModel,
  AllowanceConfigModel,
  seedFinSyncDatabase,
} from '@finsync/db';

export function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function recordAudit(params: {
  family_id: string;
  user_id: string;
  user_name: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  metadata?: Record<string, unknown>;
}) {
  return AuditLogModel.create({
    id: createId('aud'),
    family_id: params.family_id,
    user_id: params.user_id,
    user_name: params.user_name,
    action: params.action,
    entity_type: params.entity_type,
    entity_id: params.entity_id,
    metadata: params.metadata || {},
    created_at: new Date().toISOString(),
  });
}

export async function createNotification(params: {
  family_id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
}) {
  return NotificationModel.create({
    id: createId('notif'),
    family_id: params.family_id,
    user_id: params.user_id,
    type: params.type,
    title: params.title,
    message: params.message,
    read_at: null,
    created_at: new Date().toISOString(),
  });
}

export async function adjustAccountBalance(accountId: string, deltaPaise: number): Promise<void> {
  if (!accountId || !deltaPaise) return;
  await AccountModel.updateOne({ id: accountId }, { $inc: { balance: deltaPaise } });
}

export async function getFullFamilyWorkspace(familyId: string) {
  let family = await FamilyModel.findOne({ id: familyId }).lean();

  if (!family && familyId === 'fam-demo-001') {
    await seedFinSyncDatabase();
    family = await FamilyModel.findOne({ id: familyId }).lean();
  }

  if (!family) {
    return null;
  }

  const [
    members,
    categories,
    accounts,
    transactions,
    budgets,
    savingsGoals,
    requests,
    recurring,
    approvalRules,
    notifications,
    auditLogs,
    loans,
    investments,
    sharedExpenses,
    invitations,
    allowances,
  ] = await Promise.all([
    FamilyMemberModel.find({ family_id: familyId }).lean(),
    CategoryModel.find({ family_id: familyId }).lean(),
    AccountModel.find({ family_id: familyId }).lean(),
    TransactionModel.find({ family_id: familyId }).sort({ transaction_date: -1 }).lean(),
    BudgetModel.find({ family_id: familyId }).lean(),
    SavingsGoalModel.find({ family_id: familyId }).lean(),
    ExpenseRequestModel.find({ family_id: familyId }).sort({ created_at: -1 }).lean(),
    RecurringTransactionModel.find({ family_id: familyId }).lean(),
    ApprovalRuleModel.find({ family_id: familyId }).lean(),
    NotificationModel.find({ family_id: familyId }).sort({ created_at: -1 }).lean(),
    AuditLogModel.find({ family_id: familyId }).sort({ created_at: -1 }).limit(100).lean(),
    LoanModel.find({ family_id: familyId }).sort({ created_at: -1 }).lean(),
    InvestmentModel.find({ family_id: familyId }).lean(),
    SharedExpenseModel.find({ family_id: familyId }).sort({ created_at: -1 }).lean(),
    FamilyInvitationModel.find({ family_id: familyId }).sort({ created_at: -1 }).lean(),
    AllowanceConfigModel.find({ family_id: familyId }).lean(),
  ]);

  const stripMongoMeta = <T extends Record<string, any>>(doc: T): Omit<T, '_id' | '__v'> => {
    const { _id, __v, ...rest } = doc;
    return rest;
  };

  const budget = budgets[0] ? stripMongoMeta(budgets[0]) : null;

  return {
    family: stripMongoMeta(family),
    members: members.map(stripMongoMeta),
    categories: categories.map(stripMongoMeta),
    accounts: accounts.map(stripMongoMeta),
    transactions: transactions.map(stripMongoMeta),
    budget,
    savingsGoals: savingsGoals.map(stripMongoMeta),
    requests: requests.map(stripMongoMeta),
    recurring: recurring.map(stripMongoMeta),
    approvalRules: approvalRules.map(stripMongoMeta),
    notifications: notifications.map(stripMongoMeta),
    auditLogs: auditLogs.map(stripMongoMeta),
    loans: loans.map(stripMongoMeta),
    investments: investments.map(stripMongoMeta),
    sharedExpenses: sharedExpenses.map(stripMongoMeta),
    invitations: invitations.map(stripMongoMeta),
    allowances: allowances.map(stripMongoMeta),
  };
}
