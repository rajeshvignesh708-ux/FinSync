import { Model } from 'mongoose';
import { connectMongoDB, disconnectMongoDB, getMongoStats } from '../connection/mongodb';
import {
  UserModel,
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
} from '../models';
import {
  buildDemoUserDocs,
  DEMO_FAMILY_DOC,
  DEMO_MEMBERS_DOCS,
  DEMO_CATEGORIES_DOCS,
  DEMO_ACCOUNTS_DOCS,
  DEMO_BUDGET_DOC,
  DEMO_TRANSACTIONS_DOCS,
  DEMO_SAVINGS_GOALS_DOCS,
  DEMO_REQUESTS_DOCS,
  DEMO_RECURRING_DOCS,
  DEMO_APPROVAL_RULES_DOCS,
  DEMO_NOTIFICATIONS_DOCS,
  DEMO_AUDIT_LOGS_DOCS,
  DEMO_LOANS_DOCS,
  DEMO_INVESTMENTS_DOCS,
  DEMO_SHARED_EXPENSES_DOCS,
} from './demoData';

async function upsertById<T extends { id: string }>(model: Model<T>, docs: T[]): Promise<void> {
  if (docs.length === 0) return;
  const ops = docs.map((doc) => ({
    updateOne: {
      filter: { id: doc.id },
      update: { $set: doc },
      upsert: true,
    },
  }));
  await model.bulkWrite(ops as any);
}

/**
 * Idempotently seed the FinSync MongoDB database with the Vignesh Family demo workspace.
 */
export async function seedFinSyncDatabase(options: { forceResetDemo?: boolean } = {}): Promise<void> {
  await connectMongoDB();

  const existingFamily = await FamilyModel.findOne({ id: DEMO_FAMILY_DOC.id }).lean();
  if (existingFamily && !options.forceResetDemo) {
    console.log('[Seed] Demo workspace fam-demo-001 already exists in MongoDB FinSync. Skipping overwrite.');
    return;
  }

  if (options.forceResetDemo) {
    await Promise.all([
      FamilyMemberModel.deleteMany({ family_id: DEMO_FAMILY_DOC.id }),
      CategoryModel.deleteMany({ family_id: DEMO_FAMILY_DOC.id }),
      AccountModel.deleteMany({ family_id: DEMO_FAMILY_DOC.id }),
      TransactionModel.deleteMany({ family_id: DEMO_FAMILY_DOC.id }),
      BudgetModel.deleteMany({ family_id: DEMO_FAMILY_DOC.id }),
      SavingsGoalModel.deleteMany({ family_id: DEMO_FAMILY_DOC.id }),
      ExpenseRequestModel.deleteMany({ family_id: DEMO_FAMILY_DOC.id }),
      RecurringTransactionModel.deleteMany({ family_id: DEMO_FAMILY_DOC.id }),
      ApprovalRuleModel.deleteMany({ family_id: DEMO_FAMILY_DOC.id }),
      NotificationModel.deleteMany({ family_id: DEMO_FAMILY_DOC.id }),
      AuditLogModel.deleteMany({ family_id: DEMO_FAMILY_DOC.id }),
      LoanModel.deleteMany({ family_id: DEMO_FAMILY_DOC.id }),
      InvestmentModel.deleteMany({ family_id: DEMO_FAMILY_DOC.id }),
      SharedExpenseModel.deleteMany({ family_id: DEMO_FAMILY_DOC.id }),
    ]);
  }

  const demoUsers = await buildDemoUserDocs();

  await Promise.all([
    upsertById(UserModel as any, demoUsers),
    upsertById(FamilyModel as any, [DEMO_FAMILY_DOC]),
    upsertById(FamilyMemberModel as any, DEMO_MEMBERS_DOCS),
    upsertById(CategoryModel as any, DEMO_CATEGORIES_DOCS),
    upsertById(AccountModel as any, DEMO_ACCOUNTS_DOCS),
    upsertById(BudgetModel as any, [DEMO_BUDGET_DOC]),
    upsertById(TransactionModel as any, DEMO_TRANSACTIONS_DOCS),
    upsertById(SavingsGoalModel as any, DEMO_SAVINGS_GOALS_DOCS),
    upsertById(ExpenseRequestModel as any, DEMO_REQUESTS_DOCS),
    upsertById(RecurringTransactionModel as any, DEMO_RECURRING_DOCS),
    upsertById(ApprovalRuleModel as any, DEMO_APPROVAL_RULES_DOCS),
    upsertById(NotificationModel as any, DEMO_NOTIFICATIONS_DOCS),
    upsertById(AuditLogModel as any, DEMO_AUDIT_LOGS_DOCS),
    upsertById(LoanModel as any, DEMO_LOANS_DOCS),
    upsertById(InvestmentModel as any, DEMO_INVESTMENTS_DOCS),
    upsertById(SharedExpenseModel as any, DEMO_SHARED_EXPENSES_DOCS),
  ]);

  console.log('[Seed] Successfully seeded FinSync database in MongoDB.');
}

// Allow running directly via CLI: `npm run db:seed`
const isCliExecution = process.argv[1]?.includes('seedFinSync');
if (isCliExecution) {
  const forceReset = process.argv.includes('--reset');
  seedFinSyncDatabase({ forceResetDemo: forceReset })
    .then(async () => {
      const stats = await getMongoStats();
      console.log('[Seed] Live MongoDB FinSync stats:', JSON.stringify(stats, null, 2));
      await disconnectMongoDB();
    })
    .catch(async (err) => {
      console.error('[Seed] Error seeding FinSync:', err);
      await disconnectMongoDB();
      process.exit(1);
    });
}
