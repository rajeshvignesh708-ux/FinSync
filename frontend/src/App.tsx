import React, { useState, useEffect } from 'react';
import { RouterProvider, useRouter } from './router/Router';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useFamilyFinance, FamilyFinanceProvider } from './context/FamilyFinanceContext';
import { usePermissions } from './context/FamilyContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AccessRestricted } from './components/auth/AccessRestricted';
import { TopMenubar } from './components/layout/TopMenubar';

// Auth Pages
import { LoginPage } from './components/auth/LoginPage';
import { RegisterPage } from './components/auth/RegisterPage';
import { VerifyEmailPage } from './components/auth/VerifyEmailPage';
import { ForgotPasswordPage } from './components/auth/ForgotPasswordPage';

// Feature Views
import { DashboardPage } from './features/dashboard/DashboardPage';
import { TransactionsPage } from './features/transactions/TransactionsPage';
import { BudgetsPage } from './features/budgets/BudgetsPage';
import { RequestsPage } from './features/requests/RequestsPage';
import { GoalsPage } from './features/goals/GoalsPage';
import { AffordabilityPage } from './features/affordability/AffordabilityPage';
import { ReportsPage } from './features/reports/ReportsPage';
import { RecurringPage } from './features/recurring/RecurringPage';
import { ControlCenterPage } from './features/family/ControlCenterPage';
import { ApprovalCenterPage } from './features/family/ApprovalCenterPage';
import { MembersPage } from './features/family/MembersPage';
import { PermissionsMatrixPage } from './features/family/PermissionsMatrixPage';
import { SpendingLimitsPage } from './features/family/SpendingLimitsPage';
import { AccountsVaultPage } from './features/family/AccountsVaultPage';
import { AuditLogsPage } from './features/audit/AuditLogsPage';
import { SecurityPage } from './features/security/SecurityPage';
import { AccountPage } from './features/account/AccountPage';
import { ReceiptOcrPage } from './features/futures/ReceiptOcrPage';
import { BankSyncPage } from './features/futures/BankSyncPage';
import { AiAdvisorPage } from './features/futures/AiAdvisorPage';

import { LoansPage } from './features/loans/LoansPage';
import { InvestmentsPage } from './features/investments/InvestmentsPage';
import { SharedExpensesPage } from './features/split/SharedExpensesPage';

// Modals
import { NewTransactionModal } from './components/modals/NewTransactionModal';
import { NewRequestModal } from './components/modals/NewRequestModal';
import { AuthUserModal } from './components/modals/AuthUserModal';
import { DataImportModal } from './components/modals/DataImportModal';
import { MiniFinBot } from './components/chat/MiniFinBot';

import {
  LayoutDashboard,
  Receipt,
  PiggyBank,
  GitPullRequest,
  MoreHorizontal,
  Wallet,
} from 'lucide-react';

const pathToTabMap: Record<string, string> = {
  '/dashboard': 'dashboard',
  '/transactions': 'transactions',
  '/income': 'transactions',
  '/expenses': 'transactions',
  '/accounts': 'accounts',
  '/budget': 'budgets',
  '/budgets': 'budgets',
  '/requests': 'requests',
  '/goals': 'goals',
  '/affordability': 'affordability',
  '/reports': 'reports',
  '/recurring': 'recurring',
  '/family': 'control_center',
  '/settings': 'control_center',
  '/family/settings': 'control_center',
  '/family/members': 'members',
  '/family/permissions': 'permissions',
  '/approval_center': 'approval_center',
  '/spending_limits': 'spending_limits',
  '/audit': 'audit',
  '/security': 'security',
  '/receipt_ocr': 'receipt_ocr',
  '/bank_sync': 'bank_sync',
  '/ai_insights': 'ai_insights',
  '/loans': 'loans',
  '/investments': 'investments',
  '/split_expenses': 'split_expenses',
};

const tabToPathMap: Record<string, string> = {
  dashboard: '/dashboard',
  transactions: '/transactions',
  accounts: '/accounts',
  budgets: '/budget',
  requests: '/requests',
  goals: '/goals',
  affordability: '/affordability',
  reports: '/reports',
  recurring: '/recurring',
  control_center: '/family',
  members: '/family/members',
  permissions: '/family/permissions',
  approval_center: '/approval_center',
  spending_limits: '/spending_limits',
  audit: '/audit',
  security: '/security',
  receipt_ocr: '/receipt_ocr',
  bank_sync: '/bank_sync',
  ai_insights: '/ai_insights',
  loans: '/loans',
  investments: '/investments',
  split_expenses: '/split_expenses',
};

const AppInner: React.FC = () => {
  const { currentPath, navigate } = useRouter();
  const { user, isAuthenticated, isEmailVerified, loading: authLoading } = useAuth();

  const [activeTab, setActiveTabState] = useState<string>(() => {
    return pathToTabMap[currentPath] || 'dashboard';
  });

  const [newTxModalOpen, setNewTxModalOpen] = useState(false);
  const [newRequestModalOpen, setNewRequestModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [requestInitialData, setRequestInitialData] = useState<{
    title: string;
    amountRupees: string;
    categoryId: string;
    description: string;
  } | null>(null);

  const { requests } = useFamilyFinance();
  const { can, isFamilyHead, isSpouse, isChild: isPermChild } = usePermissions();
  const pendingCount = requests.filter(r => r.status === 'pending').length;
  const isChild = isPermChild;

  // Sync tab with currentPath
  useEffect(() => {
    if (pathToTabMap[currentPath]) {
      setActiveTabState(pathToTabMap[currentPath]);
    }
  }, [currentPath]);

  // Navigate both activeTab and URL route
  const setActiveTab = (tab: string) => {
    setActiveTabState(tab);
    const targetPath = tabToPathMap[tab] || '/dashboard';
    navigate(targetPath);
  };

  const handleOpenAffordabilityWithData = (data: {
    title: string;
    amountRupees: string;
    categoryId: string;
    description: string;
  }) => {
    setRequestInitialData(data);
    setNewRequestModalOpen(true);
  };

  // ================= 1. PUBLIC ROUTES (Section 30) =================
  if (currentPath === '/login') {
    if (isAuthenticated && isEmailVerified) {
      navigate('/dashboard');
      return null;
    }
    return <LoginPage />;
  }

  if (currentPath === '/register') {
    if (isAuthenticated && isEmailVerified) {
      navigate('/dashboard');
      return null;
    }
    return <RegisterPage />;
  }

  if (currentPath === '/forgot-password') {
    return <ForgotPasswordPage />;
  }

  if (currentPath === '/verify-email') {
    if (isAuthenticated && isEmailVerified) {
      navigate('/dashboard');
      return null;
    }
    return <VerifyEmailPage />;
  }

  // ================= 2. PROTECTED ROUTES (Sections 30, 31) =================
  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardPage
            onOpenNewTx={() => setNewTxModalOpen(true)}
            onOpenNewRequest={() => {
              setRequestInitialData(null);
              setNewRequestModalOpen(true);
            }}
            onOpenAffordability={() => setActiveTab('affordability')}
            setActiveTab={setActiveTab}
            onOpenImportModal={() => setImportModalOpen(true)}
          />
        );
      case 'accounts':
        if (!can('viewAccounts')) {
          return <AccessRestricted onBackToDashboard={() => setActiveTab('dashboard')} message="You don't have permission to view family accounts." />;
        }
        return <AccountsVaultPage />;
      case 'transactions':
        return (
          <TransactionsPage
            onOpenNewTx={() => setNewTxModalOpen(true)}
            onOpenReceiptOcr={() => setActiveTab('receipt_ocr')}
          />
        );
      case 'budgets':
        if (!can('viewBudget')) {
          return <AccessRestricted onBackToDashboard={() => setActiveTab('dashboard')} message="You don't have permission to view family budgets." />;
        }
        return <BudgetsPage />;
      case 'requests':
        return (
          <RequestsPage
            onOpenNewRequest={() => {
              setRequestInitialData(null);
              setNewRequestModalOpen(true);
            }}
          />
        );
      case 'goals':
        return <GoalsPage />;
      case 'affordability':
        return (
          <AffordabilityPage
            onOpenNewRequestWithData={handleOpenAffordabilityWithData}
          />
        );
      case 'reports':
        if (!can('viewReports')) {
          return <AccessRestricted onBackToDashboard={() => setActiveTab('dashboard')} message="You don't have permission to view financial reports." />;
        }
        return <ReportsPage />;
      case 'recurring':
        return <RecurringPage />;
      case 'control_center':
        if (!isFamilyHead && !can('manageFamilySettings')) {
          return <AccessRestricted onBackToDashboard={() => setActiveTab('dashboard')} message="Only the Family Head can access the Family Control Center." />;
        }
        return (
          <ControlCenterPage
            setActiveTab={setActiveTab}
            onOpenImportModal={() => setImportModalOpen(true)}
          />
        );
      case 'approval_center':
        if (!isFamilyHead && !isSpouse) {
          return <AccessRestricted onBackToDashboard={() => setActiveTab('dashboard')} message="You don't have permission to access the Approval Center." />;
        }
        return <ApprovalCenterPage />;
      case 'members':
        if (!can('viewMembers')) {
          return <AccessRestricted onBackToDashboard={() => setActiveTab('dashboard')} message="You don't have permission to view family members." />;
        }
        return <MembersPage />;
      case 'permissions':
        if (!isFamilyHead && !can('managePermissions')) {
          return <AccessRestricted onBackToDashboard={() => setActiveTab('dashboard')} message="Only the Family Head can configure permissions and overrides." />;
        }
        return <PermissionsMatrixPage />;
      case 'spending_limits':
        if (!isFamilyHead && !can('manageBudget')) {
          return <AccessRestricted onBackToDashboard={() => setActiveTab('dashboard')} message="Only the Family Head can configure member spending limits." />;
        }
        return <SpendingLimitsPage />;
      case 'audit':
        if (!isFamilyHead && !can('manageFamilySettings')) {
          return <AccessRestricted onBackToDashboard={() => setActiveTab('dashboard')} message="Only the Family Head can inspect audit trail logs." />;
        }
        return <AuditLogsPage />;
      case 'security':
        return <SecurityPage />;
      case 'account':
        return <AccountPage />;
      case 'receipt_ocr':
        return (
          <ReceiptOcrPage
            onTransactionCreated={() => setActiveTab('transactions')}
          />
        );
      case 'bank_sync':
        return <BankSyncPage />;
      case 'ai_insights':
        return <AiAdvisorPage />;
      case 'loans':
        return <LoansPage />;
      case 'investments':
        return <InvestmentsPage />;
      case 'split_expenses':
        return <SharedExpensesPage />;
      default:
        return (
          <DashboardPage
            onOpenNewTx={() => setNewTxModalOpen(true)}
            onOpenNewRequest={() => {
              setRequestInitialData(null);
              setNewRequestModalOpen(true);
            }}
            onOpenAffordability={() => setActiveTab('affordability')}
            setActiveTab={setActiveTab}
            onOpenImportModal={() => setImportModalOpen(true)}
          />
        );
    }
  };

  return (
    <ProtectedRoute requireVerification={true}>
      <div className="app-viewport-shell">
        {/* Outer Curved Chassis Envelope (Finova & Crextio style) */}
        <div className="neo-chassis-container">
          {/* Floating Capsule Navbar */}
          <TopMenubar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onOpenNewTx={() => setNewTxModalOpen(true)}
            onOpenNewRequest={() => {
              setRequestInitialData(null);
              setNewRequestModalOpen(true);
            }}
            onOpenAffordability={() => setActiveTab('affordability')}
            onOpenReceiptOcr={() => setActiveTab('receipt_ocr')}
            onOpenAuthModal={() => setAuthModalOpen(true)}
            onOpenImportModal={() => setImportModalOpen(true)}
          />

          {/* Dynamic Page Body */}
          <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            {renderActiveView()}
          </main>

          {/* Mobile Floating Capsule Navigation Bar (When screen < 900px) */}
          <nav className="mobile-bottom-capsule-nav">
            <button
              className={`mobile-capsule-item ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              <LayoutDashboard size={18} />
              <span>Home</span>
            </button>

            <button
              className={`mobile-capsule-item ${activeTab === 'accounts' ? 'active' : ''}`}
              onClick={() => setActiveTab('accounts')}
            >
              <Wallet size={18} />
              <span>Accounts</span>
            </button>

            <button
              className={`mobile-capsule-item ${activeTab === 'transactions' ? 'active' : ''}`}
              onClick={() => setActiveTab('transactions')}
            >
              <Receipt size={18} />
              <span>Ledger</span>
            </button>

            {!isChild && (
              <button
                className={`mobile-capsule-item ${activeTab === 'budgets' ? 'active' : ''}`}
                onClick={() => setActiveTab('budgets')}
              >
                <PiggyBank size={18} />
                <span>Budget</span>
              </button>
            )}

            <button
              className={`mobile-capsule-item ${activeTab === 'requests' ? 'active' : ''}`}
              onClick={() => setActiveTab('requests')}
              style={{ position: 'relative' }}
            >
              <GitPullRequest size={18} />
              <span>Requests</span>
              {pendingCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: '2px',
                    right: '12px',
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    backgroundColor: '#EB5757',
                  }}
                ></span>
              )}
            </button>

            <button
              className={`mobile-capsule-item ${activeTab === 'control_center' ? 'active' : ''}`}
              onClick={() => setActiveTab(isChild ? 'affordability' : 'control_center')}
            >
              <MoreHorizontal size={18} />
              <span>{isChild ? 'Afford' : 'More'}</span>
            </button>
          </nav>
        </div>

        {/* Modals */}
        <NewTransactionModal
          isOpen={newTxModalOpen}
          onClose={() => setNewTxModalOpen(false)}
        />

        <NewRequestModal
          isOpen={newRequestModalOpen}
          onClose={() => {
            setNewRequestModalOpen(false);
            setRequestInitialData(null);
          }}
          initialData={requestInitialData}
        />

        <AuthUserModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
        />

        <DataImportModal
          isOpen={importModalOpen}
          onClose={() => setImportModalOpen(false)}
        />

        <MiniFinBot />
      </div>
    </ProtectedRoute>
  );
};

export const App: React.FC = () => {
  return (
    <RouterProvider>
      <AuthProvider>
        <FamilyFinanceProvider>
          <AppInner />
        </FamilyFinanceProvider>
      </AuthProvider>
    </RouterProvider>
  );
};

export default App;
