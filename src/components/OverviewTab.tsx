import { useEffect, useState } from 'react';
import { Activity, Users, Package, AlertTriangle, TrendingUp, Calendar } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function OverviewTab() {
  const [stats, setStats] = useState({
    totalPatients: 0,
    criticalPatients: 0,
    lowSupplies: 0,
    activeAlerts: 0,
    staffOnDuty: 0,
    upcomingEvents: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [patients, critical, supplies, alerts, staff, events] = await Promise.all([
        supabase.from('patients').select('id', { count: 'exact', head: true }),
        supabase.from('patients').select('id', { count: 'exact', head: true }).eq('status', 'critical'),
        supabase.from('supplies').select('id', { count: 'exact', head: true }).in('status', ['low', 'critical']),
        supabase.from('alerts').select('id', { count: 'exact', head: true }).eq('status', 'active'),
        supabase.from('staff_availability').select('id', { count: 'exact', head: true }).eq('status', 'on-duty'),
        supabase.from('surge_events').select('id', { count: 'exact', head: true }).eq('status', 'upcoming'),
      ]);

      setStats({
        totalPatients: patients.count || 0,
        criticalPatients: critical.count || 0,
        lowSupplies: supplies.count || 0,
        activeAlerts: alerts.count || 0,
        staffOnDuty: staff.count || 0,
        upcomingEvents: events.count || 0,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { 
      label: 'Total Patients', 
      value: stats.totalPatients, 
      icon: Users, 
      gradient: 'from-blue-500 to-blue-600',
      bgGradient: 'from-blue-50 to-blue-100',
      textColor: 'text-blue-800'
    },
    { 
      label: 'Critical Patients', 
      value: stats.criticalPatients, 
      icon: AlertTriangle, 
      gradient: 'from-red-500 to-red-600',
      bgGradient: 'from-red-50 to-red-100',
      textColor: 'text-red-800'
    },
    { 
      label: 'Low Supplies', 
      value: stats.lowSupplies, 
      icon: Package, 
      gradient: 'from-orange-500 to-red-500',
      bgGradient: 'from-orange-50 to-red-50',
      textColor: 'text-orange-800'
    },
    { 
      label: 'Active Alerts', 
      value: stats.activeAlerts, 
      icon: Activity, 
      gradient: 'from-yellow-500 to-orange-500',
      bgGradient: 'from-yellow-50 to-orange-50',
      textColor: 'text-yellow-800'
    },
    { 
      label: 'Staff On Duty', 
      value: stats.staffOnDuty, 
      icon: Users, 
      gradient: 'from-green-500 to-green-600',
      bgGradient: 'from-green-50 to-green-100',
      textColor: 'text-green-800'
    },
    { 
      label: 'Upcoming Events', 
      value: stats.upcomingEvents, 
      icon: Calendar, 
      gradient: 'from-indigo-500 to-blue-500',
      bgGradient: 'from-indigo-50 to-blue-50',
      textColor: 'text-indigo-800'
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 via-green-600 to-red-600 bg-clip-text text-transparent mb-2">Dashboard</h2>
        <p className="text-gray-600">The Heartbeat of Intelligent Healthcare</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((stat) => (
          <div key={stat.label} className={`bg-gradient-to-br ${stat.bgGradient} rounded-xl shadow-lg p-6 border-2 border-white hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1`}>
            <div className="flex items-center justify-between mb-4">
              <div className={`w-12 h-12 bg-gradient-to-br ${stat.gradient} rounded-lg flex items-center justify-center shadow-md`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
              <TrendingUp className={`w-5 h-5 ${stat.textColor} opacity-60`} />
            </div>
            <p className={`text-sm ${stat.textColor} mb-1 font-medium`}>{stat.label}</p>
            <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-gradient-to-r from-blue-600 via-green-600 to-red-600 rounded-xl shadow-xl p-8 text-white transform hover:scale-105 transition-all duration-300">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
            <Activity className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-2xl font-bold mb-2">AI-Powered Health Management</h3>
            <p className="text-blue-100">
              The system continuously analyzes patient data, supply levels, and historical patterns to predict surges and generate recommendations.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}