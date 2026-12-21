import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { ActiveTab, Job } from './types';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { LoginView } from './components/auth/LoginView';
import { DashboardView } from './components/dashboard/DashboardView';
import { ProviderManagementView } from './components/providers/ProviderManagementView';
import { CategoryPricingView } from './components/categories/CategoryPricingView';
import { JobMonitoringView } from './components/jobs/JobMonitoringView';
import { CustomerManagementView } from './components/customers/CustomerManagementView';
import { IssueReportsView } from './components/issues/IssueReportsView';
import { SystemHealthView } from './components/system/SystemHealthView';
import { PublicPages, PublicRoute } from './components/public/PublicPages';

const AdminContent: React.FC = () => {
  const { admin, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('operations');
  const [selectedProviderId, setSelectedProviderId] = useState<string | null>(null);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F6F1] flex flex-col items-center justify-center text-[#141E1A]">
        <RefreshCw className="w-7 h-7 text-[#183E34] animate-spin mb-3" />
        <p className="text-xs font-semibold tracking-wide text-[#52605A]">
          Verifying administrator session...
        </p>
      </div>
    );
  }

  if (!admin) {
    return <LoginView />;
  }

  const handleSelectProvider = (providerId: string) => {
    setSelectedProviderId(providerId);
    setActiveTab('providers');
  };

  const handleSelectJob = (job: Job) => {
    setSelectedJob(job);
    setActiveTab('requests');
  };

  return (
    <div className="flex h-screen bg-[#F5F6F1] overflow-hidden text-[#141E1A]">
      <Sidebar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          if (tab !== 'providers') setSelectedProviderId(null);
          if (tab !== 'requests') setSelectedJob(null);
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          activeTab={activeTab}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'operations' && (
              <DashboardView
                onNavigate={setActiveTab}
                onSelectProvider={handleSelectProvider}
                onSelectJob={handleSelectJob}
              />
            )}

            {activeTab === 'requests' && (
              <JobMonitoringView initialSelectedJob={selectedJob} />
            )}

            {activeTab === 'providers' && (
              <ProviderManagementView initialSelectedId={selectedProviderId} />
            )}

            {activeTab === 'customers' && (
              <CustomerManagementView onSelectJob={handleSelectJob} />
            )}

            {activeTab === 'exceptions' && (
              <IssueReportsView onSelectJob={handleSelectJob} />
            )}

            {activeTab === 'pricing' && <CategoryPricingView />}

            {activeTab === 'system_health' && <SystemHealthView />}
          </div>
        </main>
      </div>
    </div>
  );
};

function resolvePublicRoute(pathname: string): PublicRoute | null {
  const clean = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (clean === '/download' || clean === '/privacy' || clean === '/delete-account') {
    return clean;
  }
  return null;
}

export default function App() {
  const [publicRoute, setPublicRoute] = useState<PublicRoute | null>(() =>
    resolvePublicRoute(window.location.pathname)
  );

  React.useEffect(() => {
    const onPopState = () => {
      setPublicRoute(resolvePublicRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  if (publicRoute) {
    return (
      <PublicPages
        route={publicRoute}
        onNavigate={(path) => {
          window.history.pushState({}, '', path);
          setPublicRoute(resolvePublicRoute(path));
        }}
      />
    );
  }

  return (
    <AuthProvider>
      <DataProvider>
        <AdminContent />
      </DataProvider>
    </AuthProvider>
  );
}
