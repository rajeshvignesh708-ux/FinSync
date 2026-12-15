import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import {
  UserModel,
  FamilyModel,
  FamilyMemberModel,
  AccountModel,
  CategoryModel,
  BudgetModel,
  TransactionModel,
  DEMO_CATEGORIES_DOCS,
} from '@finsync/db';
import { AuthenticatedRequest, signAuthToken } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { createId } from '../services/workspaceService';

function sanitizeUser(user: Record<string, any>) {
  const { _id, __v, password_hash, ...safe } = user;
  return safe;
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { firstName, lastName, email, password, mobile } = req.body || {};

  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !password) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Email and password are required.' } });
    return;
  }

  const existing = await UserModel.findOne({ email: cleanEmail }).lean();
  if (existing) {
    res.status(409).json({
      error: { code: 'auth/email-already-in-use', message: 'An account already exists with this email.' },
    });
    return;
  }

  const now = new Date().toISOString();
  const displayName = `${String(firstName || '').trim()} ${String(lastName || '').trim()}`.trim() || cleanEmail.split('@')[0];
  const userId = createId('usr');
  const familyId = createId('fam');
  const memberId = createId('mem');
  const passwordHash = await bcrypt.hash(String(password), 10);

  const userDoc = await UserModel.create({
    id: userId,
    name: displayName,
    email: cleanEmail,
    password_hash: passwordHash,
    phone: String(mobile || ''),
    email_verified: true,
    active_family_id: familyId,
    created_at: now,
    updated_at: now,
  });

  const familyName = lastName ? `${String(lastName).trim()} Family` : `${displayName}'s Family`;
  await FamilyModel.create({
    id: familyId,
    name: familyName,
    owner_id: userId,
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    created_at: now,
    updated_at: now,
  });

  await FamilyMemberModel.create({
    id: memberId,
    family_id: familyId,
    user_id: userId,
    user: {
      id: userId,
      name: displayName,
      email: cleanEmail,
      phone: String(mobile || ''),
      created_at: now,
      updated_at: now,
    },
    role: 'FAMILY_HEAD',
    status: 'active',
    joined_at: now,
    created_at: now,
    monthly_allowance: 0,
    monthly_spending_limit: 0,
  });

  const mainAccountId = createId('acc');
  await AccountModel.insertMany([
    {
      id: mainAccountId,
      family_id: familyId,
      name: 'Main Bank Account',
      type: 'bank',
      balance: 5000000,
      currency: 'INR',
      account_number_mask: '•••• 4801',
      is_shared: true,
      created_at: now,
    },
    {
      id: createId('acc'),
      family_id: familyId,
      name: 'Family Cash Wallet',
      type: 'cash',
      balance: 1000000,
      currency: 'INR',
      account_number_mask: 'Cash Box',
      is_shared: true,
      created_at: now,
    },
  ]);

  await CategoryModel.insertMany(
    DEMO_CATEGORIES_DOCS.map((cat) => ({
      ...cat,
      id: `${cat.id}-${familyId.slice(-5)}`,
      family_id: familyId,
    }))
  );

  await BudgetModel.create({
    id: createId('bgt'),
    family_id: familyId,
    name: `${familyName} Monthly Budget`,
    period: 'monthly',
    start_date: `${now.slice(0, 7)}-01`,
    end_date: `${now.slice(0, 7)}-30`,
    total_amount: 8500000,
    created_by: userId,
    categories: [],
    created_at: now,
    updated_at: now,
  });

  await TransactionModel.create({
    id: createId('tx'),
    family_id: familyId,
    user_id: userId,
    account_id: mainAccountId,
    category_id: `cat-salary-${familyId.slice(-5)}`,
    type: 'income',
    amount: 5000000,
    description: `Opening Balance Deposit - ${familyName}`,
    transaction_date: now,
    payment_method: 'Direct Deposit',
    is_shared: true,
    status: 'cleared',
    created_at: now,
    updated_at: now,
  });

  const token = signAuthToken({ userId, email: cleanEmail, name: displayName, familyId });
  res.status(201).json({
    token,
    user: sanitizeUser(userDoc.toObject()),
    familyId,
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (!cleanEmail || !password) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Email and password are required.' } });
    return;
  }

  const user = await UserModel.findOne({ email: cleanEmail }).select('+password_hash').lean() as Record<string, any> | null;
  if (!user) {
    res.status(401).json({
      error: { code: 'auth/user-not-found', message: 'No account found with this email address.' },
    });
    return;
  }

  const valid = user.password_hash ? await bcrypt.compare(String(password), user.password_hash) : false;
  if (!valid) {
    res.status(401).json({
      error: { code: 'auth/wrong-password', message: 'Email or password is incorrect.' },
    });
    return;
  }

  const token = signAuthToken({
    userId: user.id,
    email: user.email,
    name: user.name,
    familyId: user.active_family_id,
  });

  res.json({
    token,
    user: sanitizeUser(user),
    familyId: user.active_family_id || 'fam-demo-001',
  });
});

export const getCurrentProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.auth) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated.' } });
    return;
  }

  const user = await UserModel.findOne({ id: req.auth.userId }).lean() as Record<string, any> | null;
  if (!user) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User profile not found.' } });
    return;
  }

  res.json({ user: sanitizeUser(user) });
});
