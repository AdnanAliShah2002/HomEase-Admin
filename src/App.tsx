import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { ActiveTab } from './types';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { LoginView } from './components/auth/LoginView';
import { DashboardView } from './components/dashboard/DashboardView';
import { ProviderManagementView } from './components/providers/ProviderManagementView';
import { CategoryPricingView } from './components/categories/CategoryPricingView';
import { JobMonitoringView } from './components/jobs/JobMonitoringView';
import { CustomerManagementView } from './components/customers/CustomerManagementView';
import { IssueReportsView } from './components/issues/IssueReportsView';
import { RatingsOverviewView } from './components/ratings/RatingsOverviewView';
import { ThemeManagementView } from './components/themes/ThemeManagementView';
import { SettingsModal } from './components/settings/SettingsModal';
import { RefreshCw } from 'lucide-react';

const AdminContent: React.FC = () => {
  const { admin, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [selectedProviderId, setSelectedProviderId] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white">
        <RefreshCw className="w-8 h-8 text-teal-400 animate-spin mb-3" />
        <p className="text-sm font-semibold tracking-wide">Validating HomEase Admin Credentials...</p>
      </div>
    );
  }

  if (!admin) {
    return <LoginView />;
  }

  const handleNavigate = (tab: ActiveTab) => {
    if (tab === 'settings') {
      setIsSettingsOpen(true);
    } else {
      setActiveTab(tab);
    }
  };

  const handleSelectProviderFromDashboard = (providerId: string) => {
    setSelectedProviderId(providerId);
    setActiveTab('providers');
  };

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden font-sans antialiased text-slate-900">
      {/* Sidebar navigation */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={(tab) => {
          if (tab === 'settings') {
            setIsSettingsOpen(true);
          } else {
            setActiveTab(tab);
            if (tab !== 'providers') {
              setSelectedProviderId(null);
            }
          }
        }}
      />

      {/* Main App Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Sticky Header */}
        <Header onOpenSettings={() => setIsSettingsOpen(true)} />

        {/* Viewport Content Area */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'dashboard' && (
              <DashboardView
                onNavigate={handleNavigate}
                onSelectProvider={handleSelectProviderFromDashboard}
                onSelectIssue={() => setActiveTab('issues')}
              />
            )}

            {activeTab === 'providers' && (
              <ProviderManagementView initialSelectedId={selectedProviderId} />
            )}

            {activeTab === 'categories' && <CategoryPricingView />}

            {activeTab === 'jobs' && <JobMonitoringView />}

            {activeTab === 'customers' && <CustomerManagementView />}

            {activeTab === 'issues' && <IssueReportsView />}

            {activeTab === 'ratings' && <RatingsOverviewView />}

            {activeTab === 'themes' && <ThemeManagementView />}
          </div>
        </main>
      </div>

      {/* Supabase & SQL Setup Modal */}
      {isSettingsOpen && <SettingsModal onClose={() => setIsSettingsOpen(false)} />}
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <AdminContent />
      </DataProvider>
    </AuthProvider>
  );
}
