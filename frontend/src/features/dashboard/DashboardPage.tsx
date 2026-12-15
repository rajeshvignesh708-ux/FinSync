import React, { useState } from 'react';
import { useFamilyFinance } from '../../context/FamilyFinanceContext';
import { usePermissions } from '../../context/FamilyContext';
import { ROLE_DISPLAY_NAMES, normalizeRole } from '../../utils/permissions';
import { formatPaise, formatDate } from '../../utils/currency';
import { StockOverviewChart } from './components/StockOverviewChart';
import { ChildSpendModal } from '../../components/modals/ChildSpendModal';
import {
  Eye,
  EyeOff,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownLeft,
  Wifi,
  ChevronRight,
  Plus,
  Send,
  Calculator,
  ScanLine,
  Landmark,
  PiggyBank,
  Wallet,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Users,
  Target,
  ListTodo,
  CheckSquare,
  Square,
  Trash2,
  UploadCloud,
  PieChart,
  Receipt,
  BookOpen,
  KeyRound,
  UserPlus,
  CreditCard,
  BarChart3,
  AlertCircle,
} from 'lucide-react';

interface DashboardPageProps {
  onOpenNewTx: () => void;
  onOpenNewRequest: () => void;
  onOpenAffordability: () => void;
  setActiveTab: (tab: string) => void;
  onOpenImportModal?: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onOpenNewTx,
  onOpenNewRequest,
  onOpenAffordability,
  setActiveTab,
  onOpenImportModal,
}) => {
  const {
    currentMember,
    members,
    categories,
    transactions,
    accounts,
    requests,
    auditLogs,
    createGoal,
    loans,
    invitations,
  } = useFamilyFinance();

  const [balanceVisible, setBalanceVisible] = useState(true);

  // Financial Plan To-Do Tasks State
  const [planTasks, setPlanTasks] = useState<Array<{ id: string; title: string; completed: boolean; tag: string }>>([
    { id: '1', title: 'Rebalance Emergency Vault (₹2.5L)', completed: true, tag: 'Vault' },
    { id: '2', title: 'Approve child allowance request', completed: false, tag: 'Requests' },
    { id: '3', title: 'Set up auto-pay for utility bills', completed: true, tag: 'Bills' },
    { id: '4', title: 'Auto-transfer ₹10,000 to Savings', completed: false, tag: 'Savings' },
    { id: '5', title: 'Review Q3 tax receipt OCR scans', completed: false, tag: 'Audit' },
  ]);

  const [newTaskInput, setNewTaskInput] = useState('');

  const handleToggleTask = (id: string) => {
    setPlanTasks(prev =>
      prev.map(t => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskInput.trim()) return;
    setPlanTasks(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        title: newTaskInput.trim(),
        completed: false,
        tag: 'Plan',
      },
    ]);
    setNewTaskInput('');
  };

  const handleDeleteTask = (id: string) => {
    setPlanTasks(prev => prev.filter(t => t.id !== id));
  };

  const [convertedGoalMsg, setConvertedGoalMsg] = useState<string>('');

  const handleConvertTaskToGoal = (task: { id: string; title: string; tag: string }) => {
    createGoal({
      name: `Plan: ${task.title}`,
      description: `Converted from Financial Action Plan item (${task.tag})`,
      target_amount: 15000000,
      target_date: '2027-03-31',
      created_by: currentMember.user_id,
      status: 'in_progress',
    });
    setPlanTasks(prev => prev.map(t => (t.id === task.id ? { ...t, completed: true } : t)));
    setConvertedGoalMsg(`✓ Converted "${task.title}" to Active Family Goal!`);
    setTimeout(() => setConvertedGoalMsg(''), 3500);
  };

  const {
    role,
    isFamilyHead,
    isSpouse,
    isChild: isPermChild,
    isGrandparent,
    isViewer,
    can,
  } = usePermissions();

  const isHead = isFamilyHead;
  const isChild = isPermChild;

  const [childSpendOpen, setChildSpendOpen] = useState(false);
  const [childView, setChildView] = useState<'personal' | 'family'>('personal');

  // Interactive Timeframe Dropdown State (legacy, kept for compat)
  const [overviewTimeframe, setOverviewTimeframe] = useState<'this_month' | 'last_month' | 'q3' | 'yearly'>('this_month');

  // Role-Based Data Privacy Scoping (RBAC):
  // Family Head / Viewer: Monitors family data (viewer is strictly read-only)
  // Spouse / Grandparent: Views shared family accounts + personal transactions
  // Child: Views ONLY child pocket balance, allowance tracker, child transactions & requests
  const scopedTransactions = (isHead || isViewer)
    ? transactions
    : isChild
    ? transactions.filter(t => t.user_id === currentMember.user_id)
    : transactions.filter(t => t.is_shared || t.user_id === currentMember.user_id);

  const scopedAccounts = (isHead || isViewer)
    ? accounts
    : isChild
    ? accounts.filter(a => a.name.toLowerCase().includes('pocket') || a.name.toLowerCase().includes('child'))
    : accounts.filter(a => a.is_shared || a.name.includes(currentMember.user.name));

  // Timeframe multiplier simulation
  const timeframeMultiplier = overviewTimeframe === 'last_month' ? 1.08 : overviewTimeframe === 'q3' ? 3.1 : overviewTimeframe === 'yearly' ? 11.5 : 1;

  // Financial aggregates
  const totalIncomePaise = Math.round(scopedTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0) * timeframeMultiplier);

  const totalExpensePaise = Math.round(scopedTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0) * timeframeMultiplier);

  const totalLiquidPaise = scopedAccounts.reduce((sum, a) => sum + a.balance, 0);
  const totalSavingsPaise = Math.max(0, totalIncomePaise - totalExpensePaise);
  const totalDebtPaise = (loans || []).reduce((sum, l) => sum + (l.remaining_balance || 0), 0);
  const activeMembersCount = members.filter(m => m.status === 'active').length;
  const pendingInvitesCount = (invitations || []).filter(i => i.status === 'PENDING').length;

  // Child metrics
  const childAllowancePaise = currentMember.monthly_allowance || 500000;
  const childTransactions = transactions.filter(t => t.user_id === currentMember.user_id && t.type === 'expense');
  const childSpentPaise = childTransactions.reduce((sum, t) => sum + t.amount, 0);
  const childRemainingPaise = Math.max(0, childAllowancePaise - childSpentPaise);
  const childRequests = requests.filter(r => r.requested_by === currentMember.user_id);

  // ================= SPENDING BREAKDOWN (INTERACTIVE & DATA-DRIVEN) =================
  const [breakdownUser, setBreakdownUser] = useState<string>('all');
  const [breakdownMode, setBreakdownMode] = useState<'category' | 'member'>('category');
  const [breakdownTimeframe, setBreakdownTimeframe] = useState<'this_month' | 'last_month' | 'all_time'>('this_month');
  const [hoveredSliceId, setHoveredSliceId] = useState<string | null>(null);

  // Filter scoped transactions for spending breakdown based on user selection & timeframe
  const isDemoDate = transactions.some(t => t.transaction_date.startsWith('2026'));
  const sysNow = new Date();
  const currentYear = isDemoDate ? 2026 : sysNow.getFullYear();
  const currentMonth = isDemoDate ? 8 : sysNow.getMonth(); // 8 = September (0-indexed)

  const breakdownFilteredTx = scopedTransactions.filter(tx => {
    if (tx.type !== 'expense') return false;

    // Option: Filter by specific user
    if (breakdownUser !== 'all' && tx.user_id !== breakdownUser) {
      return false;
    }

    // Option: Filter by timeframe
    if (breakdownTimeframe === 'all_time') return true;

    const d = new Date(tx.transaction_date);
    const txYear = d.getFullYear();
    const txMonth = d.getMonth();

    if (breakdownTimeframe === 'this_month') {
      return txYear === currentYear && txMonth === currentMonth;
    }
    if (breakdownTimeframe === 'last_month') {
      const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      return txYear === prevYear && txMonth === prevMonth;
    }
    return true;
  });

  const breakdownTotalSpentPaise = breakdownFilteredTx.reduce((sum, tx) => sum + tx.amount, 0);

  const memberColorMap: Record<string, string> = {
    'user-arun': '#22A05B',
    'user-priya': '#3E8BF5',
    'user-rahul': '#E5A11E',
    'user-anu': '#9B51E0',
  };

  const effectiveBreakdownMode = breakdownUser !== 'all' ? 'category' : breakdownMode;

  interface BreakdownItem {
    id: string;
    name: string;
    spent: number;
    percentage: number;
    color: string;
    subtext?: string;
  }

  let breakdownItems: BreakdownItem[] = [];

  if (effectiveBreakdownMode === 'category') {
    const categoryMap = new Map<string, number>();
    breakdownFilteredTx.forEach(tx => {
      categoryMap.set(tx.category_id, (categoryMap.get(tx.category_id) || 0) + tx.amount);
    });

    breakdownItems = Array.from(categoryMap.entries()).map(([catId, spent]) => {
      const cat = categories.find(c => c.id === catId);
      const percentage = breakdownTotalSpentPaise > 0 ? (spent / breakdownTotalSpentPaise) * 100 : 0;
      return {
        id: catId,
        name: cat?.name || 'Other',
        spent,
        percentage,
        color: cat?.color || '#22A05B',
      };
    }).sort((a, b) => b.spent - a.spent);
  } else {
    // Breakdown distributed by family member
    const memberMap = new Map<string, number>();
    breakdownFilteredTx.forEach(tx => {
      memberMap.set(tx.user_id, (memberMap.get(tx.user_id) || 0) + tx.amount);
    });

    breakdownItems = Array.from(memberMap.entries()).map(([userId, spent]) => {
      const mem = members.find(m => m.user_id === userId);
      const percentage = breakdownTotalSpentPaise > 0 ? (spent / breakdownTotalSpentPaise) * 100 : 0;
      return {
        id: userId,
        name: mem?.user.name || 'Member',
        spent,
        percentage,
        color: memberColorMap[userId] || '#00B4B6',
        subtext: mem?.role.replace(/_/g, ' '),
      };
    }).sort((a, b) => b.spent - a.spent);
  }

  const donutSlices = breakdownItems.map((item, idx) => {
    const offset = breakdownItems
      .slice(0, idx)
      .reduce((sum, prev) => sum + prev.percentage, 0);
    return {
      ...item,
      dashArray: `${item.percentage.toFixed(2)} ${(100 - item.percentage).toFixed(2)}`,
      dashOffset: -offset,
    };
  });

  const activeHoveredSlice = breakdownItems.find(i => i.id === hoveredSliceId);
  const selectedBreakdownMember = members.find(m => m.user_id === breakdownUser);

  const formatActionText = (action: string) => {
    switch (action) {
      case 'SPENDING_LIMIT_UPDATED': return 'Spending limit adjusted';
      case 'REQUEST_SUBMITTED': return 'New expense request filed';
      case 'REQUEST_APPROVED': return 'Expense request approved';
      case 'BUDGET_UPDATED': return 'Monthly budget adjusted';
      case 'ROLE_PERMISSION_UPDATED': return 'Security permissions updated';
      default: return action.toLowerCase().replace(/_/g, ' ');
    }
  };

  return (
    <div className="neo-page-body">
      {/* Prominent VIEW ONLY Banner for Viewer Role */}
      {isViewer && (
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.12) 0%, rgba(37, 99, 235, 0.06) 100%)',
            border: '1px solid rgba(59, 130, 246, 0.35)',
            borderRadius: '16px',
            padding: '0.85rem 1.25rem',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            boxShadow: '0 4px 15px rgba(59, 130, 246, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
            <span
              style={{
                background: '#2563EB',
                color: '#FFFFFF',
                fontSize: '0.72rem',
                fontWeight: 800,
                letterSpacing: '0.08em',
                padding: '0.28rem 0.65rem',
                borderRadius: '8px',
                textTransform: 'uppercase',
                boxShadow: '0 2px 6px rgba(37, 99, 235, 0.35)',
              }}
            >
              VIEW ONLY
            </span>
            <span style={{ fontSize: '0.86rem', color: 'var(--text-main)', fontWeight: 600 }}>
              You have view-only access to this family workspace. All transaction recording, editing, and administrative actions are disabled.
            </span>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
            Assigned Role: <strong>Viewer</strong>
          </span>
        </div>
      )}

      {/* ================= CHILD MODE: CREXTIO DESIGN (IMAGE 1) ================= */}
      {isChild ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Welcome In & Status Segments Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
                Welcome in, {currentMember.user.name}
              </h1>
              <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.6rem', flexWrap: 'wrap' }}>
                <div style={{ background: '#1B241E', color: '#FFF', borderRadius: '9999px', padding: '0.35rem 0.85rem', fontSize: '0.78rem', fontWeight: 600 }}>
                  Allowance 65%
                </div>
                <div style={{ background: 'var(--mint-primary)', color: '#FFF', borderRadius: '9999px', padding: '0.35rem 0.85rem', fontSize: '0.78rem', fontWeight: 600 }}>
                  Pocket Balance 35%
                </div>
                <div style={{ background: 'rgba(34, 160, 91, 0.2)', color: 'var(--mint-dark)', borderRadius: '9999px', padding: '0.35rem 0.85rem', fontSize: '0.78rem', fontWeight: 600, border: '1px dashed var(--mint-primary)' }}>
                  Education Goal 60%
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '1.8rem', fontWeight: 800, fontFamily: 'var(--font-mono)' }}>
                  {formatPaise(childRemainingPaise)}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Pocket Balance</div>
              </div>
              <div>
                <div style={{ fontSize: '1.8rem', fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--amber-accent)' }}>
                  {childRequests.filter(r => r.status === 'pending').length}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Pending Requests</div>
              </div>
            </div>
          </div>

          {/* Child Cards Grid (Crextio style) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
            {/* Profile Card with Balance Pill */}
            <div className="neo-card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div style={{ position: 'relative', height: '170px' }}>
                <img
                  src={currentMember.user.avatar_url}
                  alt={currentMember.user.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div
                  style={{
                    position: 'absolute',
                    bottom: '12px',
                    left: '12px',
                    right: '12px',
                    background: 'rgba(16, 24, 20, 0.65)',
                    backdropFilter: 'blur(8px)',
                    borderRadius: '16px',
                    padding: '0.5rem 0.85rem',
                    color: '#FFFFFF',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{currentMember.user.name}</div>
                    <div style={{ fontSize: '0.72rem', color: '#D5F2E2' }}>Child Member</div>
                  </div>
                  <div
                    style={{
                      background: 'rgba(255, 255, 255, 0.15)',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '9999px',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                    }}
                  >
                    {formatPaise(childRemainingPaise)}
                  </div>
                </div>
              </div>

              <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <button
                  className="btn btn-primary btn-sm"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={() => setChildSpendOpen(true)}
                >
                  <Wallet size={15} /> Enter My Spending
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={onOpenNewRequest}
                >
                  <Plus size={15} /> Ask Family Head (+ Request)
                </button>
              </div>
            </div>

            {/* Child Spend Modal */}
            <ChildSpendModal isOpen={childSpendOpen} onClose={() => setChildSpendOpen(false)} />

            {/* Progress / Activity Bar Chart */}
            <div className="neo-card">
              <div className="neo-card-header">
                <div>
                  <div className="neo-card-title">Allowance Progress</div>
                  <div className="neo-card-subtitle">{formatPaise(childSpentPaise)} of {formatPaise(childAllowancePaise)}</div>
                </div>
                <span className="badge badge-sage">65% SPENT</span>
              </div>

              {/* Vertical Bar Chart (Crextio Image 1 style) */}
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: '110px', padding: '0 0.5rem', marginTop: '1rem' }}>
                {[
                  { day: 'S', h: '30%', active: false },
                  { day: 'M', h: '60%', active: false },
                  { day: 'T', h: '45%', active: false },
                  { day: 'W', h: '85%', active: false },
                  { day: 'T', h: '70%', active: false },
                  { day: 'F', h: '95%', active: true, val: '₹3,250' },
                  { day: 'S', h: '20%', active: false },
                ].map((col, idx) => (
                  <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem' }}>
                    {col.active && (
                      <span style={{ fontSize: '0.68rem', background: 'var(--mint-primary)', color: '#FFF', padding: '0.1rem 0.4rem', borderRadius: '9999px', fontWeight: 700 }}>
                        {col.val}
                      </span>
                    )}
                    <div
                      style={{
                        width: '12px',
                        height: col.h,
                        borderRadius: '9999px',
                        background: col.active ? 'var(--mint-primary)' : 'var(--text-main)',
                      }}
                    ></div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{col.day}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Time / Allowance Ring Gauge Tracker */}
            <div className="neo-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
              <div className="neo-card-title" style={{ alignSelf: 'flex-start', marginBottom: '0.5rem' }}>
                Pocket Allowance Tracker
              </div>
              <div style={{ position: 'relative', width: '130px', height: '130px', margin: '0.5rem 0' }}>
                <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="var(--bg-canvas)"
                    strokeWidth="3.2"
                  />
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="var(--mint-primary)"
                    strokeWidth="3.5"
                    strokeDasharray={`${childAllowancePaise > 0 ? Math.min(100, Math.round((childRemainingPaise / childAllowancePaise) * 100)) : 0}, 100`}
                    strokeLinecap="round"
                  />
                </svg>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: '1.25rem', fontWeight: 800, fontFamily: 'var(--font-mono)' }}>
                    {formatPaise(childRemainingPaise)}
                  </span>
                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Available</span>
                </div>
              </div>
            </div>

            {/* Dark Onboarding Task / Request Card (Crextio Image 1 style) */}
            <div
              style={{
                background: 'var(--card-dark)',
                borderRadius: 'var(--radius-card)',
                padding: '1.35rem',
                color: '#FFFFFF',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>My Requests & Tasks</div>
                <span style={{ background: 'rgba(255, 255, 255, 0.1)', padding: '0.2rem 0.6rem', borderRadius: '9999px', fontSize: '0.78rem' }}>
                  2 / 3 Resolved
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {childRequests.map(r => (
                  <div
                    key={r.id}
                    style={{
                      background: 'rgba(255, 255, 255, 0.05)',
                      padding: '0.75rem',
                      borderRadius: '14px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{r.title}</div>
                      <div style={{ fontSize: '0.72rem', color: '#94A69C' }}>{formatPaise(r.amount)}</div>
                    </div>
                    {r.status === 'approved' ? (
                      <CheckCircle2 size={18} color="var(--mint-vibrant)" />
                    ) : (
                      <span className="badge badge-brass" style={{ fontSize: '0.68rem' }}>PENDING</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ================= EXECUTIVE FINOVA VIEW WITH ROLE GOVERNANCE (SECTIONS 19-23) ================= */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Executive Quick Actions Bar (Sections 19, 20, 22, 23) */}
          <div
            className="neo-card"
            style={{
              padding: '1rem 1.35rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
              background: 'var(--card-bg)',
              border: '1px solid var(--border-card)',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                  {isHead ? 'Family Financial Command' : isSpouse ? 'Family Overview & Contributions' : isGrandparent ? 'Family Financial Overview' : 'Family Read-Only Overview'}
                </h3>
                {isHead && (
                  <span
                    style={{
                      background: 'rgba(22, 163, 74, 0.1)',
                      color: 'var(--mint-primary)',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      padding: '0.15rem 0.5rem',
                      borderRadius: '9999px',
                      border: '1px solid rgba(22, 163, 74, 0.25)',
                    }}
                  >
                    Members: {members.length} • Active: {activeMembersCount} {pendingInvitesCount > 0 && `• Pending: ${pendingInvitesCount}`}
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                {isHead
                  ? 'Full administrative control over workspace, transactions, members, and permissions.'
                  : isSpouse
                  ? 'View shared family accounts, monitor budgets, and record personal or shared transactions.'
                  : isGrandparent
                  ? 'Overview of permitted family financials and personal transaction records.'
                  : 'View-only access across permitted family financial data.'}
              </div>
            </div>

            {/* Role-governed Quick Actions */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              {/* Add Income: Head, Spouse, or permitted */}
              {!isViewer && can('addIncome') && (
                <button
                  className="btn btn-secondary btn-sm"
                  style={{ gap: '0.35rem', fontWeight: 700, fontSize: '0.75rem' }}
                  onClick={onOpenNewTx}
                >
                  <Plus size={13} color="var(--mint-primary)" /> Add Income
                </button>
              )}

              {/* Add Expense: Head, Spouse, Grandparent, or permitted */}
              {!isViewer && can('addExpense') && (
                <button
                  className="btn btn-primary btn-sm"
                  style={{ gap: '0.35rem', fontWeight: 700, fontSize: '0.75rem' }}
                  onClick={onOpenNewTx}
                >
                  <Plus size={13} /> Add Expense
                </button>
              )}

              {/* Family Head Quick Actions */}
              {isHead && (
                <>
                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ gap: '0.35rem', fontWeight: 600, fontSize: '0.75rem' }}
                    onClick={() => setActiveTab('members')}
                  >
                    <UserPlus size={13} /> Add Member
                  </button>

                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ gap: '0.35rem', fontWeight: 600, fontSize: '0.75rem' }}
                    onClick={() => setActiveTab('budgets')}
                  >
                    <PiggyBank size={13} /> Create Budget
                  </button>

                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ gap: '0.35rem', fontWeight: 600, fontSize: '0.75rem' }}
                    onClick={() => setActiveTab('permissions')}
                  >
                    <KeyRound size={13} /> Manage Permissions
                  </button>
                </>
              )}

              {/* Spouse View Budget Action */}
              {isSpouse && can('viewBudget') && (
                <button
                  className="btn btn-secondary btn-sm"
                  style={{ gap: '0.35rem', fontWeight: 600, fontSize: '0.75rem' }}
                  onClick={() => setActiveTab('budgets')}
                >
                  <PiggyBank size={13} /> View Budget
                </button>
              )}

              {/* View Reports Action */}
              {can('viewReports') && (
                <button
                  className="btn btn-secondary btn-sm"
                  style={{ gap: '0.35rem', fontWeight: 600, fontSize: '0.75rem' }}
                  onClick={() => setActiveTab('reports')}
                >
                  <BarChart3 size={13} /> Reports
                </button>
              )}
            </div>
          </div>

          {/* Section 19: Top Summary Cards (Total Balance, Income, Expenses, Savings, Debt) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: '1rem',
            }}
          >
            {/* 1. Total Family Balance */}
            <div className="neo-card" style={{ padding: '1rem 1.15rem' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
                Total Family Balance
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.25rem', fontFamily: 'var(--font-mono)' }}>
                {balanceVisible ? formatPaise(totalLiquidPaise) : '••••••••'}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--mint-primary)', fontWeight: 600, marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <TrendingUp size={13} /> Liquid Vaults
              </div>
            </div>

            {/* 2. Monthly Income */}
            <div className="neo-card" style={{ padding: '1rem 1.15rem' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
                Monthly Income
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--mint-primary)', marginTop: '0.25rem', fontFamily: 'var(--font-mono)' }}>
                {formatPaise(totalIncomePaise)}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 500, marginTop: '0.2rem' }}>
                Inflow this period
              </div>
            </div>

            {/* 3. Monthly Expenses */}
            <div className="neo-card" style={{ padding: '1rem 1.15rem' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
                Monthly Expenses
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--coral-accent)', marginTop: '0.25rem', fontFamily: 'var(--font-mono)' }}>
                {formatPaise(totalExpensePaise)}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 500, marginTop: '0.2rem' }}>
                Outflow this period
              </div>
            </div>

            {/* 4. Monthly Savings */}
            <div className="neo-card" style={{ padding: '1rem 1.15rem' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
                Monthly Savings
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#3E8BF5', marginTop: '0.25rem', fontFamily: 'var(--font-mono)' }}>
                {formatPaise(totalSavingsPaise)}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 500, marginTop: '0.2rem' }}>
                Retained surplus
              </div>
            </div>

            {/* 5. Outstanding Debt */}
            <div className="neo-card" style={{ padding: '1rem 1.15rem' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
                Outstanding Debt
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: totalDebtPaise > 0 ? '#E5A11E' : 'var(--text-muted)', marginTop: '0.25rem', fontFamily: 'var(--font-mono)' }}>
                {formatPaise(totalDebtPaise)}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 500, marginTop: '0.2rem' }}>
                Active liabilities & EMIs
              </div>
            </div>
          </div>

          <div className="finova-grid-3col">
            {/* ================= COLUMN 1 (LEFT) ================= */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            {/* 1. Total Balance Card */}
            <div className="neo-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--text-muted)', fontSize: '0.82rem', fontWeight: 600 }}>
                    <span>Total Balance</span>
                    <button
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                      onClick={() => setBalanceVisible(!balanceVisible)}
                    >
                      {balanceVisible ? <Eye size={15} /> : <EyeOff size={15} />}
                    </button>
                  </div>

                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.35rem', fontFamily: 'var(--font-mono)' }}>
                    {balanceVisible ? formatPaise(totalLiquidPaise) : '••••••••'}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.35rem', fontSize: '0.78rem', color: 'var(--mint-primary)', fontWeight: 600 }}>
                    <TrendingUp size={14} />
                    <span>+12.5% from last month</span>
                  </div>
                </div>

                {/* Money bag green pill icon */}
                <div
                  className="pastel-icon-box"
                  style={{ background: '#D5F2E2', color: 'var(--mint-primary)' }}
                >
                  <PiggyBank size={22} />
                </div>
              </div>
            </div>

            {/* 2. Financial Action Plan & To-Do List Widget */}
            <div
              style={{
                background: 'var(--card-dark)',
                borderRadius: 'var(--radius-card)',
                padding: '1.25rem',
                color: '#FFFFFF',
                boxShadow: '0 10px 28px rgba(0, 0, 0, 0.35)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem',
                position: 'relative',
              }}
            >
              {/* Widget Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: '10px',
                      background: 'rgba(34, 160, 91, 0.2)',
                      color: 'var(--mint-vibrant)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <ListTodo size={17} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#FFFFFF', lineHeight: 1.2 }}>
                      Action Plan & To-Do
                    </div>
                    <div style={{ fontSize: '0.68rem', color: '#94A69C' }}>
                      Financial Milestones & Goal Converter
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  {onOpenImportModal && (
                    <button
                      type="button"
                      style={{
                        background: 'rgba(62, 139, 245, 0.2)',
                        color: 'var(--sky-accent)',
                        border: '1px solid rgba(62, 139, 245, 0.4)',
                        padding: '0.2rem 0.55rem',
                        borderRadius: '9999px',
                        fontSize: '0.65rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                      }}
                      onClick={onOpenImportModal}
                      title="Import Family Excel / DOCX / PDF"
                    >
                      <UploadCloud size={12} /> Import
                    </button>
                  )}
                  <span
                    style={{
                      background: 'rgba(38, 194, 109, 0.2)',
                      color: '#4ADE80',
                      border: '1px solid rgba(38, 194, 109, 0.35)',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '9999px',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                    }}
                  >
                    {planTasks.filter(t => t.completed).length} / {planTasks.length} Done
                  </span>
                </div>
              </div>

              {/* Converted Goal Success Toast */}
              {convertedGoalMsg && (
                <div
                  style={{
                    background: 'rgba(34, 160, 91, 0.25)',
                    border: '1px solid var(--mint-primary)',
                    color: '#D5F2E2',
                    padding: '0.45rem 0.65rem',
                    borderRadius: '10px',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <CheckCircle2 size={14} color="var(--mint-vibrant)" />
                  <span>{convertedGoalMsg}</span>
                </div>
              )}

              {/* Progress Bar */}
              {planTasks.length > 0 && (
                <div>
                  <div style={{ width: '100%', height: '5px', background: 'rgba(255, 255, 255, 0.1)', borderRadius: '9999px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.round((planTasks.filter(t => t.completed).length / planTasks.length) * 100)}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #22A05B, #26C26D)',
                        borderRadius: '9999px',
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Upgraded 2-Row Layout To-Do List with Convert to Goal Action */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', maxHeight: '235px', overflowY: 'auto' }}>
                {planTasks.map(task => (
                  <div
                    key={task.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.35rem',
                      background: task.completed ? 'rgba(255, 255, 255, 0.03)' : 'rgba(255, 255, 255, 0.07)',
                      padding: '0.55rem 0.7rem',
                      borderRadius: '12px',
                      cursor: 'pointer',
                      transition: 'background 0.15s ease',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                    }}
                    onClick={() => handleToggleTask(task.id)}
                  >
                    {/* Row 1: Checkbox + Full Title (Zero clipping!) */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', width: '100%' }}>
                      <div style={{ color: task.completed ? 'var(--mint-vibrant)' : '#7A8E83', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                        {task.completed ? <CheckSquare size={16} /> : <Square size={16} />}
                      </div>
                      <span
                        style={{
                          fontSize: '0.8rem',
                          color: task.completed ? '#8A9E93' : '#FFFFFF',
                          textDecoration: task.completed ? 'line-through' : 'none',
                          fontWeight: task.completed ? 400 : 600,
                          lineHeight: '1.3',
                          wordBreak: 'break-word',
                        }}
                      >
                        {task.title}
                      </span>
                    </div>

                    {/* Row 2: Tag + Convert Button + Delete Icon */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingLeft: '1.45rem', marginTop: '0.1rem' }}>
                      <span
                        style={{
                          fontSize: '0.62rem',
                          background: 'rgba(255, 255, 255, 0.1)',
                          color: '#C8D8CE',
                          padding: '0.1rem 0.45rem',
                          borderRadius: '6px',
                          fontWeight: 600,
                        }}
                      >
                        {task.tag}
                      </span>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        {!task.completed && (
                          <button
                            type="button"
                            style={{
                              background: 'rgba(34, 160, 91, 0.25)',
                              color: '#4ADE80',
                              border: '1px solid rgba(34, 160, 91, 0.4)',
                              borderRadius: '6px',
                              padding: '0.18rem 0.5rem',
                              fontSize: '0.64rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                            }}
                            onClick={e => {
                              e.stopPropagation();
                              handleConvertTaskToGoal(task);
                            }}
                            title="Convert item to an active Family Savings Goal"
                          >
                            <Target size={11} /> Convert to Plan
                          </button>
                        )}

                        <button
                          type="button"
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#7A8E83',
                            cursor: 'pointer',
                            padding: '0.15rem',
                            display: 'flex',
                            alignItems: 'center',
                          }}
                          onClick={e => {
                            e.stopPropagation();
                            handleDeleteTask(task.id);
                          }}
                          title="Delete task"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add New Plan/Task Input */}
              <form onSubmit={handleAddTask} style={{ display: 'flex', gap: '0.4rem', marginTop: '0.2rem' }}>
                <input
                  type="text"
                  placeholder="+ Add new plan or task..."
                  value={newTaskInput}
                  onChange={e => setNewTaskInput(e.target.value)}
                  style={{
                    flex: 1,
                    background: 'rgba(0, 0, 0, 0.3)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    borderRadius: '10px',
                    padding: '0.45rem 0.75rem',
                    color: '#FFFFFF',
                    fontSize: '0.75rem',
                    outline: 'none',
                  }}
                />
                <button
                  type="submit"
                  style={{
                    background: 'var(--mint-primary)',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '0.45rem 0.75rem',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Plus size={14} /> Add
                </button>
              </form>
            </div>

            {/* 3. Accounts List (+ Add) */}
            <div className="neo-card">
              <div className="neo-card-header">
                <div className="neo-card-title">Accounts</div>
                <button
                  className="btn btn-secondary btn-sm"
                  style={{ borderRadius: '9999px', padding: '0.2rem 0.65rem' }}
                  onClick={() => setActiveTab('accounts')}
                >
                  + Add
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {scopedAccounts.map((acc, i) => {
                  const bgColors = ['#D5F2E2', '#E1EDFE', '#F3E8FC', '#FEF6E6'];
                  const iconColors = ['var(--mint-primary)', 'var(--sky-accent)', 'var(--purple-accent)', 'var(--amber-accent)'];
                  const IconComp = i === 0 ? Landmark : i === 1 ? PiggyBank : i === 2 ? ShieldCheck : Wallet;

                  return (
                    <div key={acc.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div className="pastel-icon-box" style={{ background: bgColors[i % 4], color: iconColors[i % 4] }}>
                          <IconComp size={19} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--text-main)' }}>
                            {acc.name}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                            {acc.account_number_mask || 'Physical Vault'}
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '0.88rem' }}>
                        {formatPaise(acc.balance)}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div
                style={{
                  borderTop: '1px solid var(--border-subtle)',
                  marginTop: '1rem',
                  paddingTop: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                }}
                onClick={() => setActiveTab('accounts')}
              >
                <span>View all accounts</span>
                <ChevronRight size={14} />
              </div>
            </div>
          </div>

          {/* ================= COLUMN 2 (CENTER) ================= */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            {/* 4. Financial Overview (Stock Market Chart with Date Synchronization) */}
            <div className="neo-card" style={{ padding: '1.4rem' }}>
              <StockOverviewChart
                transactions={scopedTransactions}
              />
            </div>


            {/* 5. Recent Transactions List (Image 2 style) */}
            <div className="neo-card">
              <div className="neo-card-header">
                <div className="neo-card-title">Recent Transactions</div>
                <button
                  style={{ background: 'none', border: 'none', color: 'var(--sky-accent)', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                  onClick={() => setActiveTab('transactions')}
                >
                  View All
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {transactions.slice(0, 5).map(tx => {
                  const isExp = tx.type === 'expense';
                  return (
                    <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div
                          className="pastel-icon-box"
                          style={{
                            background: isExp ? '#FEF2F2' : '#D5F2E2',
                            color: isExp ? 'var(--coral-accent)' : 'var(--mint-primary)',
                          }}
                        >
                          {isExp ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--text-main)' }}>
                            {tx.description}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                            {formatDate(tx.transaction_date)} • {tx.payment_method}
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 700,
                          fontSize: '0.9rem',
                          color: isExp ? 'var(--coral-accent)' : 'var(--mint-primary)',
                        }}
                      >
                        {isExp ? '-' : '+'}
                        {formatPaise(tx.amount)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ================= COLUMN 3 (RIGHT) ================= */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            {/* 6. Quick Actions Dark Card (Image 2 style) */}
            <div className="quick-actions-dark-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>Quick Actions</div>
                {can('addExpense') && (
                  <button
                    onClick={onOpenNewTx}
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: '50%',
                      background: 'var(--mint-primary)',
                      color: '#FFF',
                      border: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                    title="Record new transaction"
                  >
                    <Plus size={15} />
                  </button>
                )}
              </div>

              {/* 4 Square Action Tiles */}
              <div className="quick-actions-grid">
                {can('addExpense') ? (
                  <button className="action-tile-btn" onClick={onOpenNewTx}>
                    <div className="action-tile-icon-wrap" style={{ background: 'rgba(34, 160, 91, 0.2)', color: 'var(--mint-vibrant)' }}>
                      <Plus size={18} />
                    </div>
                    <span>Add Expense</span>
                  </button>
                ) : (
                  <button className="action-tile-btn" onClick={() => setActiveTab('transactions')}>
                    <div className="action-tile-icon-wrap" style={{ background: 'rgba(34, 160, 91, 0.2)', color: 'var(--mint-vibrant)' }}>
                      <Receipt size={18} />
                    </div>
                    <span>View Ledger</span>
                  </button>
                )}

                <button
                  className="action-tile-btn"
                  onClick={onOpenNewRequest}
                  disabled={isViewer}
                  style={{ opacity: isViewer ? 0.45 : 1, cursor: isViewer ? 'not-allowed' : 'pointer' }}
                  title={isViewer ? 'Action disabled in View-Only mode' : 'Submit request'}
                >
                  <div className="action-tile-icon-wrap" style={{ background: 'rgba(62, 139, 245, 0.2)', color: 'var(--sky-accent)' }}>
                    <Send size={16} />
                  </div>
                  <span>Request</span>
                </button>

                <button className="action-tile-btn" onClick={onOpenAffordability}>
                  <div className="action-tile-icon-wrap" style={{ background: 'rgba(229, 161, 30, 0.2)', color: 'var(--amber-accent)' }}>
                    <Calculator size={16} />
                  </div>
                  <span>Afford This?</span>
                </button>

                <button className="action-tile-btn" onClick={() => setActiveTab('receipt_ocr')}>
                  <div className="action-tile-icon-wrap" style={{ background: 'rgba(155, 81, 224, 0.2)', color: 'var(--purple-accent)' }}>
                    <ScanLine size={16} />
                  </div>
                  <span>OCR Scan</span>
                </button>
              </div>
            </div>

            {/* 7. Spending Breakdown (Interactive Donut Chart - Based on User Data) */}
            <div className="neo-card">
              <div className="neo-card-header" style={{ marginBottom: '0.65rem' }}>
                <div>
                  <div className="neo-card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <span>Spending Breakdown</span>
                    <span
                      style={{
                        fontSize: '0.62rem',
                        padding: '0.12rem 0.45rem',
                        borderRadius: '9999px',
                        background: 'rgba(34, 160, 91, 0.12)',
                        color: 'var(--mint-dark)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                      }}
                    >
                      {breakdownUser === 'all' ? 'All Family' : (selectedBreakdownMember?.user.name || 'Selected User')}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                    {breakdownUser === 'all'
                      ? (effectiveBreakdownMode === 'category' ? 'Family expenses by category' : 'Spending split across members')
                      : `Expenses for ${selectedBreakdownMember?.user.name || 'member'}`}
                  </div>
                </div>

                {/* Timeframe Selector */}
                <select
                  value={breakdownTimeframe}
                  onChange={e => setBreakdownTimeframe(e.target.value as any)}
                  style={{
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border-card)',
                    borderRadius: '9999px',
                    padding: '0.22rem 0.6rem',
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    color: 'var(--text-main)',
                    cursor: 'pointer',
                    outline: 'none',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <option value="this_month">This Month</option>
                  <option value="last_month">Last Month</option>
                  <option value="all_time">All Time</option>
                </select>
              </div>

              {/* Selection Options Bar (User Data + View Mode) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  {/* Select Option: User Data */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flex: 1, minWidth: '140px' }}>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                      User:
                    </span>
                    <select
                      value={breakdownUser}
                      onChange={e => {
                        setBreakdownUser(e.target.value);
                        setHoveredSliceId(null);
                      }}
                      disabled={isChild}
                      style={{
                        flex: 1,
                        background: 'var(--bg-canvas)',
                        border: '1px solid var(--border-card)',
                        borderRadius: '8px',
                        padding: '0.28rem 0.5rem',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        color: 'var(--text-main)',
                        cursor: isChild ? 'not-allowed' : 'pointer',
                        outline: 'none',
                      }}
                    >
                      <option value="all">👥 All Family Members</option>
                      <option value={currentMember.user_id}>👤 My Spending ({currentMember.user.name})</option>
                      <optgroup label="Individual Members">
                        {members.map(m => (
                          <option key={m.user_id} value={m.user_id}>
                            {m.user.name} ({ROLE_DISPLAY_NAMES[normalizeRole(m.role)] || m.role.replace(/_/g, ' ')})
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>

                  {/* Select Option: Breakdown Mode (Category vs By Member) */}
                  {breakdownUser === 'all' && (
                    <div
                      style={{
                        display: 'flex',
                        background: 'var(--bg-canvas)',
                        border: '1px solid var(--border-card)',
                        borderRadius: '8px',
                        padding: '2px',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setBreakdownMode('category');
                          setHoveredSliceId(null);
                        }}
                        style={{
                          background: effectiveBreakdownMode === 'category' ? 'var(--mint-primary)' : 'transparent',
                          color: effectiveBreakdownMode === 'category' ? '#FFFFFF' : 'var(--text-muted)',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '0.2rem 0.5rem',
                          fontSize: '0.67rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        Category
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBreakdownMode('member');
                          setHoveredSliceId(null);
                        }}
                        style={{
                          background: effectiveBreakdownMode === 'member' ? 'var(--mint-primary)' : 'transparent',
                          color: effectiveBreakdownMode === 'member' ? '#FFFFFF' : 'var(--text-muted)',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '0.2rem 0.5rem',
                          fontSize: '0.67rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        By Member
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Dynamic Donut Chart & Legend */}
              {breakdownItems.length === 0 ? (
                <div
                  style={{
                    padding: '1.25rem 0.8rem',
                    textAlign: 'center',
                    background: 'var(--bg-canvas)',
                    borderRadius: '12px',
                    border: '1px dashed var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(34, 160, 91, 0.1)', color: 'var(--mint-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <PieChart size={18} />
                  </div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    No Expenses Recorded
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    No expense data found for {breakdownUser === 'all' ? 'the family' : (selectedBreakdownMember?.user.name || 'this member')} in this period.
                  </div>
                  {can('addExpense') && (
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ marginTop: '0.2rem', fontSize: '0.7rem', padding: '0.2rem 0.6rem' }}
                      onClick={onOpenNewTx}
                    >
                      <Plus size={12} /> Add Expense
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.15rem', margin: '0.3rem 0 0.7rem' }}>
                    {/* SVG Donut Chart */}
                    <div style={{ position: 'relative', width: '110px', height: '110px', flexShrink: 0 }}>
                      <svg viewBox="0 0 42 42" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                        <circle cx="21" cy="21" r="15.9155" fill="none" stroke="var(--bg-canvas)" strokeWidth="6" />
                        {donutSlices.map(slice => {
                          const isHovered = hoveredSliceId === slice.id;
                          return (
                            <circle
                              key={slice.id}
                              cx="21"
                              cy="21"
                              r="15.9155"
                              fill="none"
                              stroke={slice.color}
                              strokeWidth={isHovered ? 7.5 : 6}
                              strokeDasharray={slice.dashArray}
                              strokeDashoffset={slice.dashOffset}
                              style={{
                                transition: 'stroke-width 0.2s ease, opacity 0.2s ease',
                                cursor: 'pointer',
                                opacity: hoveredSliceId ? (isHovered ? 1 : 0.45) : 1,
                              }}
                              onMouseEnter={() => setHoveredSliceId(slice.id)}
                              onMouseLeave={() => setHoveredSliceId(null)}
                            />
                          );
                        })}
                      </svg>
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          textAlign: 'center',
                          padding: '0.2rem',
                          pointerEvents: 'none',
                        }}
                      >
                        {activeHoveredSlice ? (
                          <>
                            <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', fontWeight: 600, maxWidth: '85px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {activeHoveredSlice.name}
                            </span>
                            <span style={{ fontSize: '0.82rem', fontWeight: 800, fontFamily: 'var(--font-mono)', color: activeHoveredSlice.color }}>
                              {Math.round(activeHoveredSlice.percentage)}%
                            </span>
                            <span style={{ fontSize: '0.62rem', color: 'var(--text-main)', fontWeight: 600 }}>
                              {formatPaise(activeHoveredSlice.spent)}
                            </span>
                          </>
                        ) : (
                          <>
                            <span style={{ fontSize: '0.85rem', fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--text-main)' }}>
                              {formatPaise(breakdownTotalSpentPaise)}
                            </span>
                            <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>
                              {breakdownUser === 'all' ? 'Total' : (selectedBreakdownMember?.user.name || 'Spent')}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Dynamic Breakdown Legend / Percentages */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', flex: 1, fontSize: '0.75rem', minWidth: 0 }}>
                      {breakdownItems.slice(0, 5).map(item => {
                        const isHovered = hoveredSliceId === item.id;
                        return (
                          <div
                            key={item.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: '0.15rem 0.3rem',
                              borderRadius: '6px',
                              background: isHovered ? 'rgba(34, 160, 91, 0.08)' : 'transparent',
                              transition: 'background 0.15s ease',
                              cursor: 'pointer',
                            }}
                            onMouseEnter={() => setHoveredSliceId(item.id)}
                            onMouseLeave={() => setHoveredSliceId(null)}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', minWidth: 0, flex: 1 }}>
                              <span
                                style={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: '50%',
                                  backgroundColor: item.color,
                                  flexShrink: 0,
                                }}
                              />
                              <span
                                style={{
                                  fontWeight: isHovered ? 700 : 500,
                                  color: 'var(--text-main)',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                  maxWidth: '85px',
                                }}
                                title={item.name}
                              >
                                {item.name}
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontFamily: 'var(--font-mono)', flexShrink: 0 }}>
                              <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                                {formatPaise(item.spent)}
                              </span>
                              <span style={{ fontWeight: 700, minWidth: '26px', textAlign: 'right', color: item.color }}>
                                {Math.round(item.percentage)}%
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick Link to Analytics */}
                  <div
                    style={{
                      borderTop: '1px solid var(--border-subtle)',
                      paddingTop: '0.45rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '0.72rem',
                      color: 'var(--sky-accent)',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                    onClick={() => setActiveTab('reports')}
                  >
                    <span>View in Full Reports</span>
                    <ChevronRight size={13} />
                  </div>
                </>
              )}
            </div>

            {/* 8. Recent Activity / Audit Log (Image 2 style) */}
            <div className="neo-card">
              <div className="neo-card-header">
                <div className="neo-card-title">Recent Activity</div>
                <button
                  style={{ background: 'none', border: 'none', color: 'var(--sky-accent)', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                  onClick={() => setActiveTab('audit')}
                >
                  View All
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                {auditLogs.slice(0, 3).map(log => {
                  const isPending = log.action.includes('REQUEST_SUBMITTED');
                  return (
                    <div key={log.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <div
                          className="pastel-icon-box"
                          style={{
                            width: 32,
                            height: 32,
                            background: isPending ? '#FEF6E6' : '#E1EDFE',
                            color: isPending ? 'var(--amber-accent)' : 'var(--sky-accent)',
                          }}
                        >
                          {isPending ? <Clock size={15} /> : <ShieldCheck size={15} />}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                            {formatActionText(log.action)}
                          </div>
                          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                            {log.user_name}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`badge ${isPending ? 'badge-brass' : 'badge-sage'}`}
                        style={{ fontSize: '0.65rem' }}
                      >
                        {isPending ? 'PENDING' : 'SUCCESS'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* ================= BOTTOM FLOATING TRUST PILLS (IMAGE 2) ================= */}
      <div className="bottom-floating-pills">
        <button className="trust-pill-btn" onClick={() => setActiveTab('members')}>
          <Users size={16} />
          <span>4 Active Family Members</span>
          <ChevronRight size={14} />
        </button>

        <button className="trust-pill-btn trust-pill-center" onClick={() => setActiveTab('transactions')}>
          <Landmark size={17} />
          <span>₹1,05,000 Total Monthly Inflow • Live Sync</span>
          <ChevronRight size={16} />
        </button>

        <button className="trust-pill-btn" onClick={() => setActiveTab('security')}>
          <ShieldCheck size={16} />
          <span>99.9% Secure & Isolated</span>
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
};
