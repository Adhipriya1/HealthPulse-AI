import { useState } from 'react';
import { Activity, LogOut, LayoutDashboard, Users, Package, Calendar, Bell, Lightbulb, FileText } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import OverviewTab from './OverviewTab';
import PatientsTab from './PatientsTab';
import SuppliesTab from './SuppliesTab';
import SurgeEventsTab from './SurgeEventsTab';
import AlertsTab from './AlertsTab';
import RecommendationsTab from './RecommendationsTab';
import PatientReportTab from './PatientReportTab';

type TabType = 'overview' | 'patients' | 'supplies' | 'events' | 'alerts' | 'recommendations' | 'reports';

export default function Dashboard() {
  const { profile, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  const tabs = [
    { id: 'overview' as TabType, label: 'Overview', icon: LayoutDashboard, color: 'blue' },
    { id: 'patients' as TabType, label: 'Patients', icon: Users, color: 'green' },
    { id: 'supplies' as TabType, label: 'Supplies', icon: Package, color: 'red' },
    { id: 'events' as TabType, label: 'Surge Events', icon: Calendar, color: 'blue' },
    { id: 'alerts' as TabType, label: 'Alerts', icon: Bell, color: 'red' },
    { id: 'recommendations' as TabType, label: 'AI Insights', icon: Lightbulb, color: 'green' },
    { id: 'reports' as TabType, label: 'Patient Reports', icon: FileText, color: 'blue' },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewTab />;
      case 'patients':
        return <PatientsTab />;
      case 'supplies':
        return <SuppliesTab />;
      case 'events':
        return <SurgeEventsTab />;
      case 'alerts':
        return <AlertsTab />;
      case 'recommendations':
        return <RecommendationsTab />;
      case 'reports':
        return <PatientReportTab />;
      default:
        return <OverviewTab />;
    }
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-blue-50 via-green-50 to-red-50">
      <aside className="w-64 bg-white border-r-2 border-blue-200 flex flex-col shadow-lg">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 via-green-600 to-red-600 rounded-lg flex items-center justify-center shadow-md">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 via-green-600 to-red-600 bg-clip-text text-transparent">HealthPulse AI</h1>
          </div>
          <div className="mt-4 p-3 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg border border-blue-200">
            <p className="text-sm font-medium text-gray-900">{profile?.full_name}</p>
            <p className="text-xs text-gray-600 capitalize">{profile?.role}</p>
          </div>
        </div>

        <nav className="flex-1 px-3 space-y-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const colorClasses = {
              blue: isActive ? 'bg-blue-100 text-blue-800 border-blue-300' : 'text-blue-600 hover:bg-blue-50 hover:text-blue-800',
              green: isActive ? 'bg-green-100 text-green-800 border-green-300' : 'text-green-600 hover:bg-green-50 hover:text-green-800',
              red: isActive ? 'bg-red-100 text-red-800 border-red-300' : 'text-red-600 hover:bg-red-50 hover:text-red-800'
            };
            
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-all border-2 ${
                  isActive ? colorClasses[tab.color as keyof typeof colorClasses] : 'border-transparent'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3">
          <button
            onClick={() => signOut()}
            className="w-full flex items-center gap-3 px-3 py-3 text-red-600 hover:bg-red-50 hover:text-red-800 rounded-lg transition-all border-2 border-transparent hover:border-red-200"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto p-8 bg-gradient-to-br from-blue-50/30 via-green-50/30 to-red-50/30">
        {renderContent()}
      </main>
    </div>
  );
}