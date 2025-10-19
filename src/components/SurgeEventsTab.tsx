import { useEffect, useState } from 'react';
import { Calendar, TrendingUp } from 'lucide-react';
import { supabase, SurgeEvent } from '../lib/supabase';

export default function SurgeEventsTab() {
  const [events, setEvents] = useState<SurgeEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const { data, error } = await supabase
        .from('surge_events')
        .select('*')
        .order('start_date', { ascending: false });

      if (error) throw error;
      setEvents(data || []);
    } catch (error) {
      console.error('Error fetching surge events:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors = {
      upcoming: 'bg-blue-100 text-blue-800',
      active: 'bg-green-100 text-green-800',
      completed: 'bg-gray-100 text-gray-800',
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getSeverityColor = (severity: string) => {
    const colors = {
      low: 'bg-green-100 text-green-800',
      medium: 'bg-yellow-100 text-yellow-800',
      high: 'bg-orange-100 text-orange-800',
      critical: 'bg-red-100 text-red-800',
    };
    return colors[severity as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getEventTypeIcon = (type: string) => {
    return type === 'festival' ? '🎉' : type === 'pollution' ? '🌫️' : type === 'epidemic' ? '🦠' : '📅';
  };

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
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Surge Events</h2>
        <p className="text-gray-600">Monitor festivals, pollution spikes, and epidemics affecting patient surges</p>
      </div>

      {events.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No surge events tracked yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {events.map((event) => (
            <div key={event.id} className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-4">
                  <div className="text-4xl">{getEventTypeIcon(event.event_type)}</div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">{event.event_name}</h3>
                    <p className="text-sm text-gray-600 capitalize">{event.event_type}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <span className={`px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(event.status)}`}>
                    {event.status}
                  </span>
                  <span className={`px-3 py-1 text-xs font-medium rounded-full ${getSeverityColor(event.severity_level)}`}>
                    {event.severity_level}
                  </span>
                </div>
              </div>

              {event.description && (
                <p className="text-sm text-gray-700 mb-4">{event.description}</p>
              )}

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Start Date</p>
                  <p className="text-sm font-medium text-gray-900">
                    {new Date(event.start_date).toLocaleDateString()}
                  </p>
                </div>
                {event.end_date && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">End Date</p>
                    <p className="text-sm font-medium text-gray-900">
                      {new Date(event.end_date).toLocaleDateString()}
                    </p>
                  </div>
                )}
                {event.predicted_surge !== null && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Predicted Surge</p>
                    <p className="text-sm font-medium text-blue-600 flex items-center gap-1">
                      <TrendingUp className="w-4 h-4" />
                      +{event.predicted_surge} patients
                    </p>
                  </div>
                )}
                {event.actual_surge !== null && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Actual Surge</p>
                    <p className="text-sm font-medium text-green-600 flex items-center gap-1">
                      <TrendingUp className="w-4 h-4" />
                      +{event.actual_surge} patients
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
