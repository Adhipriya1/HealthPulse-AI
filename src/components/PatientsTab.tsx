import { useEffect, useState } from 'react';
import { Plus, Search, AlertCircle, Edit, Trash2, Eye, X } from 'lucide-react';
import { supabase, Patient } from '../lib/supabase';

export default function PatientsTab() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [formData, setFormData] = useState({
    patient_id: '',
    full_name: '',
    age: '',
    gender: 'male' as 'male' | 'female' | 'other',
    contact_number: '',
    address: '',
    condition: '',
    severity: 'low' as 'low' | 'medium' | 'high' | 'critical',
    status: 'admitted' as 'admitted' | 'discharged' | 'critical' | 'stable',
    notes: ''
  });

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      const { data, error } = await supabase
        .from('patients')
        .select('*')
        .order('admission_date', { ascending: false });

      if (error) throw error;
      setPatients(data || []);
    } catch (error) {
      console.error('Error fetching patients:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { error } = await supabase
        .from('patients')
        .insert([{
          ...formData,
          age: parseInt(formData.age),
          admission_date: new Date().toISOString(),
          contact_number: formData.contact_number || null,
          address: formData.address || null,
          notes: formData.notes || null,
          assigned_doctor_id: null,
          discharge_date: null
        }]);

      if (error) throw error;
      
      await fetchPatients();
      setShowAddModal(false);
      resetForm();
    } catch (error) {
      console.error('Error adding patient:', error);
    }
  };

  const handleEditPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;

    try {
      const { error } = await supabase
        .from('patients')
        .update({
          ...formData,
          age: parseInt(formData.age),
          contact_number: formData.contact_number || null,
          address: formData.address || null,
          notes: formData.notes || null,
        })
        .eq('id', selectedPatient.id);

      if (error) throw error;
      
      await fetchPatients();
      setShowEditModal(false);
      setSelectedPatient(null);
      resetForm();
    } catch (error) {
      console.error('Error updating patient:', error);
    }
  };

  const handleDeletePatient = async (patientId: string) => {
    if (!confirm('Are you sure you want to delete this patient?')) return;

    try {
      const { error } = await supabase
        .from('patients')
        .delete()
        .eq('id', patientId);

      if (error) throw error;
      
      await fetchPatients();
    } catch (error) {
      console.error('Error deleting patient:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      patient_id: '',
      full_name: '',
      age: '',
      gender: 'male',
      contact_number: '',
      address: '',
      condition: '',
      severity: 'low',
      status: 'admitted',
      notes: ''
    });
  };

  const openEditModal = (patient: Patient) => {
    setSelectedPatient(patient);
    setFormData({
      patient_id: patient.patient_id,
      full_name: patient.full_name,
      age: patient.age.toString(),
      gender: patient.gender,
      contact_number: patient.contact_number || '',
      address: patient.address || '',
      condition: patient.condition,
      severity: patient.severity,
      status: patient.status,
      notes: patient.notes || ''
    });
    setShowEditModal(true);
  };

  const openViewModal = (patient: Patient) => {
    setSelectedPatient(patient);
    setShowViewModal(true);
  };

  const filteredPatients = patients.filter(p =>
    p.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.patient_id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    const colors = {
      admitted: 'bg-gradient-to-r from-blue-100 to-blue-200 text-blue-800 border border-blue-300',
      stable: 'bg-gradient-to-r from-green-100 to-green-200 text-green-800 border border-green-300',
      critical: 'bg-gradient-to-r from-red-100 to-red-200 text-red-800 border border-red-300',
      discharged: 'bg-gradient-to-r from-gray-100 to-gray-200 text-gray-800 border border-gray-300',
    };
    return colors[status as keyof typeof colors] || 'bg-gradient-to-r from-gray-100 to-gray-200 text-gray-800 border border-gray-300';
  };

  const getSeverityColor = (severity: string) => {
    const colors = {
      low: 'bg-gradient-to-r from-green-100 to-green-200 text-green-800 border border-green-300',
      medium: 'bg-gradient-to-r from-yellow-100 to-orange-100 text-yellow-800 border border-yellow-300',
      high: 'bg-gradient-to-r from-orange-100 to-red-100 text-orange-800 border border-orange-300',
      critical: 'bg-gradient-to-r from-red-100 to-red-200 text-red-800 border border-red-300',
    };
    return colors[severity as keyof typeof colors] || 'bg-gradient-to-r from-gray-100 to-gray-200 text-gray-800 border border-gray-300';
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

  const PatientForm = ({ onSubmit, submitText }: {
    onSubmit: (e: React.FormEvent) => void;
    submitText: string;
  }) => (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="patient_id" className="block text-sm font-medium text-gray-700 mb-1">
            Patient ID *
          </label>
          <input
            type="text"
            id="patient_id"
            value={formData.patient_id}
            onChange={(e) => setFormData({ ...formData, patient_id: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
            aria-describedby="patient_id-help"
          />
          <p id="patient_id-help" className="text-xs text-gray-500 mt-1">
            Unique identifier for the patient
          </p>
        </div>

        <div>
          <label htmlFor="full_name" className="block text-sm font-medium text-gray-700 mb-1">
            Full Name *
          </label>
          <input
            type="text"
            id="full_name"
            value={formData.full_name}
            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>

        <div>
          <label htmlFor="age" className="block text-sm font-medium text-gray-700 mb-1">
            Age *
          </label>
          <input
            type="number"
            id="age"
            value={formData.age}
            onChange={(e) => setFormData({ ...formData, age: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            min="0"
            max="150"
            required
          />
        </div>

        <div>
          <label htmlFor="gender" className="block text-sm font-medium text-gray-700 mb-1">
            Gender *
          </label>
          <select
            id="gender"
            value={formData.gender}
            onChange={(e) => setFormData({ ...formData, gender: e.target.value as 'male' | 'female' | 'other' })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          >
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div>
          <label htmlFor="contact_number" className="block text-sm font-medium text-gray-700 mb-1">
            Contact Number
          </label>
          <input
            type="tel"
            id="contact_number"
            value={formData.contact_number}
            onChange={(e) => setFormData({ ...formData, contact_number: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label htmlFor="condition" className="block text-sm font-medium text-gray-700 mb-1">
            Medical Condition *
          </label>
          <input
            type="text"
            id="condition"
            value={formData.condition}
            onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>

        <div>
          <label htmlFor="severity" className="block text-sm font-medium text-gray-700 mb-1">
            Severity *
          </label>
          <select
            id="severity"
            value={formData.severity}
            onChange={(e) => setFormData({ ...formData, severity: e.target.value as 'low' | 'medium' | 'high' | 'critical' })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>

        <div>
          <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-1">
            Status *
          </label>
          <select
            id="status"
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value as 'admitted' | 'discharged' | 'critical' | 'stable' })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          >
            <option value="admitted">Admitted</option>
            <option value="stable">Stable</option>
            <option value="critical">Critical</option>
            <option value="discharged">Discharged</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">
          Address
        </label>
        <textarea
          id="address"
          value={formData.address}
          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          rows={2}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <div>
        <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-1">
          Notes
        </label>
        <textarea
          id="notes"
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="Additional medical notes or observations..."
        />
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <button
          type="button"
          onClick={() => {
            setShowAddModal(false);
            setShowEditModal(false);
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
          {submitText}
        </button>
      </div>
    </form>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64" role="status" aria-label="Loading patients">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 via-green-600 to-red-600 bg-clip-text text-transparent mb-2">Patient Management</h2>
          <p className="text-gray-600">Track and manage all admitted patients</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-green-600 text-white rounded-lg hover:from-blue-700 hover:to-green-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          aria-label="Add new patient"
        >
          <Plus className="w-5 h-5" />
          Add Patient
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-4 border-2 border-blue-100">
        <div className="flex items-center gap-3 mb-4">
          <Search className="w-5 h-5 text-blue-600" />
          <input
            type="text"
            placeholder="Search by name or patient ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-4 py-2 border-2 border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
            aria-label="Search patients"
          />
        </div>

        {filteredPatients.length === 0 ? (
          <div className="text-center py-12">
            <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No patients found. Add your first patient to get started.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full" role="table" aria-label="Patient list">
              <thead className="bg-gradient-to-r from-blue-50 to-green-50 border-b-2 border-blue-200">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Patient ID</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Name</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Age</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Condition</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Severity</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Admission Date</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-100">
                {filteredPatients.map((patient) => (
                  <tr key={patient.id} className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-green-50 transition-all duration-200">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{patient.patient_id}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{patient.full_name}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{patient.age}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{patient.condition}</td>
                    <td className="px-4 py-3">
                      <span className={`px-3 py-1 text-xs font-medium rounded-full ${getSeverityColor(patient.severity)}`}>
                        {patient.severity}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(patient.status)}`}>
                        {patient.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {new Date(patient.admission_date).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openViewModal(patient)}
                          className="p-1 text-blue-600 hover:text-blue-800 hover:bg-blue-100 rounded transition-all duration-200"
                          aria-label={`View details for ${patient.full_name}`}
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(patient)}
                          className="p-1 text-green-600 hover:text-green-800 hover:bg-green-100 rounded transition-all duration-200"
                          aria-label={`Edit ${patient.full_name}`}
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeletePatient(patient.id)}
                          className="p-1 text-red-600 hover:text-red-800 hover:bg-red-100 rounded transition-all duration-200"
                          aria-label={`Delete ${patient.full_name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals with updated colors */}
      {/* Add Patient Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          resetForm();
        }}
        title="Add New Patient"
      >
        <PatientForm onSubmit={handleAddPatient} submitText="Add Patient" />
      </Modal>

      {/* Edit Patient Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedPatient(null);
          resetForm();
        }}
        title="Edit Patient"
      >
        <PatientForm onSubmit={handleEditPatient} submitText="Update Patient" />
      </Modal>

      {/* View Patient Modal */}
      <Modal
        isOpen={showViewModal}
        onClose={() => {
          setShowViewModal(false);
          setSelectedPatient(null);
        }}
        title="Patient Details"
      >
        {selectedPatient && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Patient ID</label>
                <p className="text-sm text-gray-900">{selectedPatient.patient_id}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Full Name</label>
                <p className="text-sm text-gray-900">{selectedPatient.full_name}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Age</label>
                <p className="text-sm text-gray-900">{selectedPatient.age}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Gender</label>
                <p className="text-sm text-gray-900 capitalize">{selectedPatient.gender}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Contact Number</label>
                <p className="text-sm text-gray-900">{selectedPatient.contact_number || 'Not provided'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Medical Condition</label>
                <p className="text-sm text-gray-900">{selectedPatient.condition}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Severity</label>
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getSeverityColor(selectedPatient.severity)}`}>
                  {selectedPatient.severity}
                </span>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Status</label>
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(selectedPatient.status)}`}>
                  {selectedPatient.status}
                </span>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Admission Date</label>
                <p className="text-sm text-gray-900">{new Date(selectedPatient.admission_date).toLocaleDateString()}</p>
              </div>
              {selectedPatient.discharge_date && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Discharge Date</label>
                  <p className="text-sm text-gray-900">{new Date(selectedPatient.discharge_date).toLocaleDateString()}</p>
                </div>
              )}
            </div>
            {selectedPatient.address && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Address</label>
                <p className="text-sm text-gray-900">{selectedPatient.address}</p>
              </div>
            )}
            {selectedPatient.notes && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Notes</label>
                <p className="text-sm text-gray-900">{selectedPatient.notes}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}