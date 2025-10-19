import { useEffect, useState } from 'react';
import { Lightbulb, TrendingUp, CheckCircle, XCircle, Plus, X, Brain, RefreshCw, AlertTriangle, Users, Package, Calendar } from 'lucide-react';
import { supabase, Recommendation, Patient, Supply, Alert, SurgeEvent } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface AIInsights {
  patientLoad: {
    total: number;
    critical: number;
    trend: 'increasing' | 'decreasing' | 'stable';
    capacityUtilization: number;
  };
  supplyStatus: {
    lowStockItems: number;
    criticalItems: number;
    expiringSoon: number;
  };
  alerts: {
    active: number;
    critical: number;
    recent: number;
  };
  surgeEvents: {
    upcoming: number;
    active: number;
    predictedImpact: number;
  };
}

export default function RecommendationsTab() {
  const { profile } = useAuth();
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [aiInsights, setAiInsights] = useState<AIInsights | null>(null);
  const [formData, setFormData] = useState({
    recommendation_type: 'advisory' as 'staffing' | 'supply' | 'advisory' | 'capacity',
    priority: 'medium' as 'low' | 'medium' | 'high' | 'urgent',
    title: '',
    description: '',
    action_items: '',
    target_date: ''
  });

  useEffect(() => {
    fetchRecommendations();
    generateAIInsights();
  }, []);

  const fetchRecommendations = async () => {
    try {
      const { data, error } = await supabase
        .from('recommendations')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRecommendations(data || []);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateAIInsights = async () => {
    try {
      // Fetch comprehensive data for AI analysis
      const [patients, supplies, alerts, surgeEvents] = await Promise.all([
        supabase.from('patients').select('*'),
        supabase.from('supplies').select('*'),
        supabase.from('alerts').select('*'),
        supabase.from('surge_events').select('*')
      ]);

      const patientData = patients.data || [];
      const supplyData = supplies.data || [];
      const alertData = alerts.data || [];
      const eventData = surgeEvents.data || [];

      // Calculate patient load trends
      const totalPatients = patientData.length;
      const criticalPatients = patientData.filter(p => p.status === 'critical').length;
      const recentPatients = patientData.filter(p => 
        new Date(p.admission_date) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      ).length;
      
      // Calculate supply status
      const lowStockItems = supplyData.filter(s => s.status === 'low').length;
      const criticalItems = supplyData.filter(s => s.status === 'critical').length;
      const expiringSoon = supplyData.filter(s => {
        if (!s.expiry_date) return false;
        const expiryDate = new Date(s.expiry_date);
        const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        return expiryDate <= thirtyDaysFromNow;
      }).length;

      // Calculate alert metrics
      const activeAlerts = alertData.filter(a => a.status === 'active').length;
      const criticalAlerts = alertData.filter(a => a.severity === 'critical').length;
      const recentAlerts = alertData.filter(a => 
        new Date(a.created_at) > new Date(Date.now() - 24 * 60 * 60 * 1000)
      ).length;

      // Calculate surge event impact
      const upcomingEvents = eventData.filter(e => e.status === 'upcoming').length;
      const activeEvents = eventData.filter(e => e.status === 'active').length;
      const predictedImpact = eventData
        .filter(e => e.predicted_surge !== null)
        .reduce((sum, e) => sum + (e.predicted_surge || 0), 0);

      const insights: AIInsights = {
        patientLoad: {
          total: totalPatients,
          critical: criticalPatients,
          trend: recentPatients > totalPatients * 0.1 ? 'increasing' : 'stable',
          capacityUtilization: Math.min((totalPatients / 100) * 100, 100) // Assuming 100 is max capacity
        },
        supplyStatus: {
          lowStockItems,
          criticalItems,
          expiringSoon
        },
        alerts: {
          active: activeAlerts,
          critical: criticalAlerts,
          recent: recentAlerts
        },
        surgeEvents: {
          upcoming: upcomingEvents,
          active: activeEvents,
          predictedImpact
        }
      };

      setAiInsights(insights);
    } catch (error) {
      console.error('Error generating AI insights:', error);
    }
  };

  const generateAIRecommendations = async () => {
    setGeneratingAI(true);
    try {
      if (!aiInsights) {
        await generateAIInsights();
        return;
      }

      const newRecommendations = [];

      // Patient Load Recommendations
      if (aiInsights.patientLoad.capacityUtilization > 80) {
        newRecommendations.push({
          recommendation_type: 'capacity',
          priority: 'high',
          title: 'Hospital Capacity Near Maximum',
          description: `Current patient load is at ${Math.round(aiInsights.patientLoad.capacityUtilization)}% capacity. Consider activating surge protocols and preparing additional beds.`,
          action_items: [
            'Activate surge capacity protocols',
            'Prepare additional bed spaces',
            'Coordinate with nearby hospitals for transfers',
            'Increase staff coverage for high patient volume'
          ],
          target_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          status: 'pending',
          created_by_system: true,
          implemented_by: null,
          implemented_at: null
        });
      }

      if (aiInsights.patientLoad.critical > 5) {
        newRecommendations.push({
          recommendation_type: 'staffing',
          priority: 'urgent',
          title: 'High Number of Critical Patients',
          description: `There are ${aiInsights.patientLoad.critical} critical patients requiring immediate attention. Ensure adequate critical care staffing.`,
          action_items: [
            'Increase critical care nursing staff',
            'Ensure ICU bed availability',
            'Coordinate with specialists for critical cases',
            'Implement rapid response team protocols'
          ],
          target_date: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString().split('T')[0],
          status: 'pending',
          created_by_system: true,
          implemented_by: null,
          implemented_at: null
        });
      }

      // Supply Recommendations
      if (aiInsights.supplyStatus.criticalItems > 0) {
        newRecommendations.push({
          recommendation_type: 'supply',
          priority: 'urgent',
          title: 'Critical Supply Shortage',
          description: `${aiInsights.supplyStatus.criticalItems} supply items are at critical levels and require immediate restocking.`,
          action_items: [
            'Contact suppliers for emergency restocking',
            'Implement supply conservation measures',
            'Check alternative suppliers',
            'Notify all departments of supply limitations'
          ],
          target_date: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString().split('T')[0],
          status: 'pending',
          created_by_system: true,
          implemented_by: null,
          implemented_at: null
        });
      }

      if (aiInsights.supplyStatus.expiringSoon > 0) {
        newRecommendations.push({
          recommendation_type: 'supply',
          priority: 'medium',
          title: 'Supplies Expiring Soon',
          description: `${aiInsights.supplyStatus.expiringSoon} supply items will expire within 30 days. Plan for rotation and replacement.`,
          action_items: [
            'Audit expiring supplies and prioritize usage',
            'Order replacement supplies',
            'Implement FIFO (First In, First Out) rotation',
            'Update inventory management procedures'
          ],
          target_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          status: 'pending',
          created_by_system: true,
          implemented_by: null,
          implemented_at: null
        });
      }

      // Alert Recommendations
      if (aiInsights.alerts.critical > 0) {
        newRecommendations.push({
          recommendation_type: 'advisory',
          priority: 'urgent',
          title: 'Critical System Alerts',
          description: `${aiInsights.alerts.critical} critical alerts require immediate attention. Review and address all critical system issues.`,
          action_items: [
            'Review all critical alerts immediately',
            'Assign priority to alert resolution',
            'Implement emergency response protocols',
            'Communicate status to all stakeholders'
          ],
          target_date: new Date(Date.now() + 1 * 60 * 60 * 1000).toISOString().split('T')[0],
          status: 'pending',
          created_by_system: true,
          implemented_by: null,
          implemented_at: null
        });
      }

      // Surge Event Recommendations
      if (aiInsights.surgeEvents.upcoming > 0 && aiInsights.surgeEvents.predictedImpact > 0) {
        newRecommendations.push({
          recommendation_type: 'capacity',
          priority: 'high',
          title: 'Upcoming Surge Event Preparation',
          description: `${aiInsights.surgeEvents.upcoming} upcoming events may cause a patient surge of +${aiInsights.surgeEvents.predictedImpact} patients. Prepare surge capacity.`,
          action_items: [
            'Activate surge capacity protocols',
            'Prepare additional staff for increased patient load',
            'Stock up on essential supplies',
            'Coordinate with emergency services'
          ],
          target_date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          status: 'pending',
          created_by_system: true,
          implemented_by: null,
          implemented_at: null
        });
      }

      // Staffing Recommendations based on patient load
      if (aiInsights.patientLoad.trend === 'increasing') {
        newRecommendations.push({
          recommendation_type: 'staffing',
          priority: 'high',
          title: 'Increasing Patient Load Trend',
          description: 'Patient admissions are trending upward. Consider increasing staff coverage to maintain quality care.',
          action_items: [
            'Schedule additional nursing staff',
            'Prepare on-call physician coverage',
            'Review staffing ratios and adjust as needed',
            'Implement flexible scheduling for peak times'
          ],
          target_date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          status: 'pending',
          created_by_system: true,
          implemented_by: null,
          implemented_at: null
        });
      }

      // Insert new AI-generated recommendations
      if (newRecommendations.length > 0) {
        const { error } = await supabase
          .from('recommendations')
          .insert(newRecommendations);

        if (error) throw error;
        
        await fetchRecommendations();
      }

    } catch (error) {
      console.error('Error generating AI recommendations:', error);
    } finally {
      setGeneratingAI(false);
    }
  };

  const handleStatusUpdate = async (recommendationId: string, newStatus: 'pending' | 'in-progress' | 'implemented' | 'dismissed') => {
    try {
      const updateData: any = { status: newStatus };
      
      if (newStatus === 'implemented') {
        updateData.implemented_by = profile?.id || null;
        updateData.implemented_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from('recommendations')
        .update(updateData)
        .eq('id', recommendationId);

      if (error) throw error;
      
      await fetchRecommendations();
    } catch (error) {
      console.error('Error updating recommendation status:', error);
    }
  };

  const handleAddRecommendation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const actionItems = formData.action_items
        .split('\n')
        .filter(item => item.trim())
        .map(item => ({ description: item.trim() }));

      const { error } = await supabase
        .from('recommendations')
        .insert([{
          ...formData,
          action_items: actionItems,
          target_date: formData.target_date || null,
          status: 'pending',
          created_by_system: false,
          implemented_by: null,
          implemented_at: null
        }]);

      if (error) throw error;
      
      await fetchRecommendations();
      setShowAddModal(false);
      resetForm();
    } catch (error) {
      console.error('Error adding recommendation:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      recommendation_type: 'advisory',
      priority: 'medium',
      title: '',
      description: '',
      action_items: '',
      target_date: ''
    });
  };

  const getPriorityColor = (priority: string) => {
    const colors = {
      low: 'bg-green-100 text-green-800',
      medium: 'bg-yellow-100 text-yellow-800',
      high: 'bg-orange-100 text-orange-800',
      urgent: 'bg-red-100 text-red-800',
    };
    return colors[priority as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getStatusColor = (status: string) => {
    const colors = {
      pending: 'bg-gray-100 text-gray-800',
      'in-progress': 'bg-blue-100 text-blue-800',
      implemented: 'bg-green-100 text-green-800',
      dismissed: 'bg-red-100 text-red-800',
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getTypeIcon = (type: string) => {
    return type === 'staffing' ? '👥' : type === 'supply' ? '📦' : type === 'advisory' ? '💡' : '🏥';
  };

  const Modal = ({ isOpen, onClose, title, children }: {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
  }) => {
    if (!isOpen) return null;

    return (
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <h2 id="modal-title" className="text-xl font-semibold text-gray-900">
              {title}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="Close modal"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          <div className="p-6">
            {children}
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64" role="status" aria-label="Loading recommendations">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">AI Recommendations</h2>
          <p className="text-gray-600">System-generated insights and action items</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={generateAIRecommendations}
            disabled={generatingAI}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Generate AI recommendations"
          >
            {generatingAI ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
              <Brain className="w-5 h-5" />
            )}
            {generatingAI ? 'Generating...' : 'Generate AI Insights'}
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            aria-label="Create new recommendation"
          >
            <Plus className="w-5 h-5" />
            Add Recommendation
          </button>
        </div>
      </div>

      {/* AI Insights Dashboard */}
      {aiInsights && (
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
              <Brain className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold">AI System Analysis</h3>
              <p className="text-purple-100">Real-time insights from hospital data</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white/10 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Users className="w-5 h-5" />
                <span className="text-sm font-medium">Patient Load</span>
              </div>
              <div className="text-2xl font-bold">{aiInsights.patientLoad.total}</div>
              <div className="text-xs text-purple-100">
                {aiInsights.patientLoad.critical} critical • {Math.round(aiInsights.patientLoad.capacityUtilization)}% capacity
              </div>
            </div>
            
            <div className="bg-white/10 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Package className="w-5 h-5" />
                <span className="text-sm font-medium">Supply Status</span>
              </div>
              <div className="text-2xl font-bold text-red-200">{aiInsights.supplyStatus.criticalItems}</div>
              <div className="text-xs text-purple-100">
                {aiInsights.supplyStatus.lowStockItems} low • {aiInsights.supplyStatus.expiringSoon} expiring
              </div>
            </div>
            
            <div className="bg-white/10 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-5 h-5" />
                <span className="text-sm font-medium">Active Alerts</span>
              </div>
              <div className="text-2xl font-bold text-yellow-200">{aiInsights.alerts.active}</div>
              <div className="text-xs text-purple-100">
                {aiInsights.alerts.critical} critical • {aiInsights.alerts.recent} recent
              </div>
            </div>
            
            <div className="bg-white/10 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="w-5 h-5" />
                <span className="text-sm font-medium">Surge Events</span>
              </div>
              <div className="text-2xl font-bold text-green-200">{aiInsights.surgeEvents.upcoming}</div>
              <div className="text-xs text-purple-100">
                +{aiInsights.surgeEvents.predictedImpact} predicted impact
              </div>
            </div>
          </div>
        </div>
      )}

      {recommendations.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <Lightbulb className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 mb-4">No recommendations available. Generate AI insights to get started.</p>
          <button
            onClick={generateAIRecommendations}
            disabled={generatingAI}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors mx-auto"
          >
            {generatingAI ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
              <Brain className="w-5 h-5" />
            )}
            {generatingAI ? 'Generating...' : 'Generate AI Insights'}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {recommendations.map((rec) => (
            <div key={rec.id} className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-4">
                  <div className="text-3xl">{getTypeIcon(rec.recommendation_type)}</div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">{rec.title}</h3>
                    <p className="text-sm text-gray-600 capitalize">{rec.recommendation_type}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <span className={`px-3 py-1 text-xs font-medium rounded-full ${getPriorityColor(rec.priority)}`}>
                    {rec.priority}
                  </span>
                  <span className={`px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(rec.status)}`}>
                    {rec.status}
                  </span>
                </div>
              </div>

              <p className="text-sm text-gray-700 mb-4">{rec.description}</p>

              {rec.action_items && Array.isArray(rec.action_items) && rec.action_items.length > 0 && (
                <div className="mb-4">
                  <p className="text-sm font-medium text-gray-900 mb-2">Action Items:</p>
                  <ul className="space-y-1">
                    {rec.action_items.map((item: any, idx: number) => (
                      <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
                        <span className="text-blue-600 mt-1">•</span>
                        <span>{typeof item === 'string' ? item : item.description || JSON.stringify(item)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 text-xs text-gray-500">
                  {rec.created_by_system && (
                    <>
                      <span className="flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        AI Generated
                      </span>
                      <span>•</span>
                    </>
                  )}
                  <span>Created {new Date(rec.created_at).toLocaleDateString()}</span>
                  {rec.target_date && (
                    <>
                      <span>•</span>
                      <span>Target: {new Date(rec.target_date).toLocaleDateString()}</span>
                    </>
                  )}
                </div>

                {rec.status === 'pending' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleStatusUpdate(rec.id, 'in-progress')}
                      className="flex items-center gap-1 px-3 py-1 text-xs bg-blue-100 text-blue-800 rounded hover:bg-blue-200 transition-colors"
                      aria-label={`Mark ${rec.title} as in progress`}
                    >
                      <CheckCircle className="w-3 h-3" />
                      Start
                    </button>
                    <button
                      onClick={() => handleStatusUpdate(rec.id, 'implemented')}
                      className="flex items-center gap-1 px-3 py-1 text-xs bg-green-100 text-green-800 rounded hover:bg-green-200 transition-colors"
                      aria-label={`Mark ${rec.title} as implemented`}
                    >
                      <CheckCircle className="w-3 h-3" />
                      Complete
                    </button>
                    <button
                      onClick={() => handleStatusUpdate(rec.id, 'dismissed')}
                      className="flex items-center gap-1 px-3 py-1 text-xs bg-red-100 text-red-800 rounded hover:bg-red-200 transition-colors"
                      aria-label={`Dismiss ${rec.title}`}
                    >
                      <XCircle className="w-3 h-3" />
                      Dismiss
                    </button>
                  </div>
                )}

                {rec.status === 'in-progress' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleStatusUpdate(rec.id, 'implemented')}
                      className="flex items-center gap-1 px-3 py-1 text-xs bg-green-100 text-green-800 rounded hover:bg-green-200 transition-colors"
                      aria-label={`Mark ${rec.title} as implemented`}
                    >
                      <CheckCircle className="w-3 h-3" />
                      Complete
                    </button>
                    <button
                      onClick={() => handleStatusUpdate(rec.id, 'dismissed')}
                      className="flex items-center gap-1 px-3 py-1 text-xs bg-red-100 text-red-800 rounded hover:bg-red-200 transition-colors"
                      aria-label={`Dismiss ${rec.title}`}
                    >
                      <XCircle className="w-3 h-3" />
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Recommendation Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          resetForm();
        }}
        title="Create New Recommendation"
      >
        <form onSubmit={handleAddRecommendation} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="recommendation_type" className="block text-sm font-medium text-gray-700 mb-1">
                Recommendation Type *
              </label>
              <select
                id="recommendation_type"
                value={formData.recommendation_type}
                onChange={(e) => setFormData({ ...formData, recommendation_type: e.target.value as 'staffing' | 'supply' | 'advisory' | 'capacity' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="staffing">Staffing</option>
                <option value="supply">Supply</option>
                <option value="advisory">Advisory</option>
                <option value="capacity">Capacity</option>
              </select>
            </div>

            <div>
              <label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-1">
                Priority *
              </label>
              <select
                id="priority"
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value as 'low' | 'medium' | 'high' | 'urgent' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
              Title *
            </label>
            <input
              type="text"
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Description *
            </label>
            <textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label htmlFor="action_items" className="block text-sm font-medium text-gray-700 mb-1">
              Action Items
            </label>
            <textarea
              id="action_items"
              value={formData.action_items}
              onChange={(e) => setFormData({ ...formData, action_items: e.target.value })}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter each action item on a new line..."
            />
          </div>

          <div>
            <label htmlFor="target_date" className="block text-sm font-medium text-gray-700 mb-1">
              Target Date
            </label>
            <input
              type="date"
              id="target_date"
              value={formData.target_date}
              onChange={(e) => setFormData({ ...formData, target_date: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setShowAddModal(false);
                resetForm();
              }}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Create Recommendation
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}