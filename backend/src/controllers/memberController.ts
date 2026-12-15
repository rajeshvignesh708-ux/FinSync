import { Request, Response } from 'express';
import {
  AccountModel,
  FamilyInvitationModel,
  FamilyMemberModel,
  FamilyModel,
  UserModel,
} from '@finsync/db';
import { asyncHandler } from '../middleware/errorHandler';
import { adjustAccountBalance, createId, recordAudit } from '../services/workspaceService';

export const getMembers = asyncHandler(async (req: Request, res: Response) => {
  const familyId = String(req.query.family_id || 'fam-demo-001');
  const members = await FamilyMemberModel.find({ family_id: familyId }).lean();
  res.json(members.map(({ _id, ...rest }) => rest));
});

export const inviteMember = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body || {};
  const now = new Date().toISOString();
  const memberDoc = await FamilyMemberModel.create({
    id: body.id || createId('mem'),
    family_id: body.family_id || 'fam-demo-001',
    user_id: body.user_id || createId('user'),
    user: body.user,
    role: body.role || 'ADULT_MEMBER',
    status: body.status || 'active',
    joined_at: body.joined_at || now,
    created_at: body.created_at || now,
    monthly_allowance: Number(body.monthly_allowance || 0),
    monthly_spending_limit: Number(body.monthly_spending_limit || 0),
  });

  await recordAudit({
    family_id: memberDoc.family_id,
    user_id: body.actor_id || 'system',
    user_name: body.actor_name || 'Family Head',
    action: 'MEMBER_INVITED',
    entity_type: 'member',
    entity_id: memberDoc.id,
    metadata: { name: memberDoc.user?.name, role: memberDoc.role },
  });

  res.status(201).json(memberDoc.toJSON());
});

export const updateMember = asyncHandler(async (req: Request, res: Response) => {
  const memberId = String(req.params.id);
  const updates = req.body || {};

  const member = await FamilyMemberModel.findOne({ id: memberId });
  if (!member) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Member not found.' } });
    return;
  }

  if (updates.role !== undefined) member.role = updates.role;
  if (updates.monthly_spending_limit !== undefined) member.monthly_spending_limit = Number(updates.monthly_spending_limit);
  if (updates.monthly_allowance !== undefined) member.monthly_allowance = Number(updates.monthly_allowance);
  if (updates.custom_permissions !== undefined) {
    member.custom_permissions = updates.custom_permissions;
    member.markModified('custom_permissions');
  }
  if (updates.user !== undefined) {
    member.user = { ...member.user, ...updates.user, updated_at: new Date().toISOString() };
    member.markModified('user');
    await UserModel.updateOne(
      { id: member.user_id },
      { $set: { name: member.user.name, email: member.user.email, avatar_url: member.user.avatar_url, updated_at: new Date().toISOString() } }
    );
  }

  await member.save();
  res.json(member.toJSON());
});

export const removeMember = asyncHandler(async (req: Request, res: Response) => {
  const memberId = String(req.params.id);
  const deleted = await FamilyMemberModel.findOneAndDelete({ id: memberId }).lean();
  if (!deleted) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Member not found.' } });
    return;
  }

  await recordAudit({
    family_id: deleted.family_id,
    user_id: String(req.body?.actor_id || 'system'),
    user_name: String(req.body?.actor_name || 'Family Head'),
    action: 'MEMBER_REMOVED',
    entity_type: 'member',
    entity_id: memberId,
  });

  res.json({ deleted: true, id: memberId });
});

export const disburseAllowance = asyncHandler(async (req: Request, res: Response) => {
  const memberId = String(req.params.id);
  const amountPaise = Number(req.body?.amountPaise || 0);
  const updated = await FamilyMemberModel.findOneAndUpdate(
    { id: memberId },
    { $inc: { monthly_allowance: amountPaise } },
    { new: true }
  ).lean();

  if (!updated) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Member not found.' } });
    return;
  }

  await recordAudit({
    family_id: updated.family_id,
    user_id: String(req.body?.actor_id || 'system'),
    user_name: String(req.body?.actor_name || 'Family Head'),
    action: 'ALLOWANCE_DISBURSED',
    entity_type: 'member',
    entity_id: memberId,
    metadata: { name: updated.user?.name, amount: amountPaise },
  });

  res.json(updated);
});

export const transferBetweenMembers = asyncHandler(async (req: Request, res: Response) => {
  const { family_id = 'fam-demo-001', fromMemberId, toMemberId, amountPaise, note, actor_id = 'system', actor_name = 'Family Head' } = req.body || {};
  const accounts = await AccountModel.find({ family_id }).lean();
  const fromAcc = accounts.find((a) => a.type === 'wallet' || a.is_shared) || accounts[0];
  const toAcc = accounts.find((a) => a.id !== fromAcc?.id) || accounts[0];

  if (fromAcc && toAcc && Number(amountPaise) > 0) {
    await adjustAccountBalance(fromAcc.id, -Number(amountPaise));
    await adjustAccountBalance(toAcc.id, Number(amountPaise));
  }

  await recordAudit({
    family_id,
    user_id: actor_id,
    user_name: actor_name,
    action: 'INTERNAL_MEMBER_TRANSFER',
    entity_type: 'transfer',
    entity_id: `${fromMemberId}->${toMemberId}`,
    metadata: { amount: Number(amountPaise), note },
  });

  res.json({ success: true });
});

export const createInvitation = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body || {};
  const invDoc = await FamilyInvitationModel.create(body);
  res.status(201).json(invDoc.toJSON());
});

export const lookupInvitation = asyncHandler(async (req: Request, res: Response) => {
  const code = String(req.query.code || '').trim().toUpperCase();
  const invite = await FamilyInvitationModel.findOne({ invite_code: code }).lean();
  if (!invite) {
    res.status(404).json({ found: false });
    return;
  }
  const family = await FamilyModel.findOne({ id: invite.family_id }).lean();
  const inviter = await FamilyMemberModel.findOne({ family_id: invite.family_id, user_id: invite.created_by }).lean();
  res.json({
    found: true,
    invitation: invite,
    familyName: family?.name || 'FinSync Family',
    inviterName: inviter?.user?.name || 'Family Head',
    assignedRole: invite.invited_role,
  });
});

export const acceptInvitation = asyncHandler(async (req: Request, res: Response) => {
  const { code, member } = req.body || {};
  if (code) {
    await FamilyInvitationModel.updateOne({ invite_code: String(code).trim().toUpperCase() }, { $set: { status: 'ACCEPTED' } });
  }
  if (member) {
    await FamilyMemberModel.findOneAndUpdate({ id: member.id }, { $set: member }, { upsert: true });
  }
  res.status(201).json({ success: true, member });
});

export const revokeInvitation = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const updated = await FamilyInvitationModel.findOneAndUpdate(
    { id },
    { $set: { status: 'REVOKED' } },
    { new: true }
  ).lean();
  res.json(updated || { id, status: 'REVOKED' });
});
