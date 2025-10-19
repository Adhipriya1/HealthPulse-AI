import { useEffect, useState } from 'react';
import { Package, Search, AlertTriangle, Plus, Edit, Trash2, Eye, X, RotateCcw } from 'lucide-react';
import { supabase, Supply } from '../lib/supabase';

export default function SuppliesTab() {
  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showRestockModal, setShowRestockModal] = useState(false);
  const [selectedSupply, setSelectedSupply] = useState<Supply | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    category: 'medication' as 'medication' | 'equipment' | 'ppe' | 'consumable',
    current_stock: '',
    minimum_threshold: '',
    unit: '',
    location: '',
    expiry_date: '',
    supplier: ''
  });
  const [restockAmount, setRestockAmount] = useState('');

  useEffect(() => {
    fetchSupplies();
  }, []);

  const fetchSupplies = async () => {
    try {
      const { data, error } = await supabase
        .from('supplies')
        .select('*')
        .order('name');

      if (error) throw error;
      setSupplies(data || []);
    } catch (error) {
      console.error('Error fetching supplies:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddSupply = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { error } = await supabase
        .from('supplies')
        .insert([{
          ...formData,
          current_stock: parseInt(formData.current_stock),
          minimum_threshold: parseInt(formData.minimum_threshold),
          location: formData.location || null,
          expiry_date: formData.expiry_date || null,
          supplier: formData.supplier || null,
          last_restocked: new Date().toISOString(),
          status: 'adequate'
        }]);

      if (error) throw error;
      
      await fetchSupplies();
      setShowAddModal(false);
      resetForm();
    } catch (error) {
      console.error('Error adding supply:', error);
    }
  };

  const handleEditSupply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupply) return;

    try {
      const { error } = await supabase
        .from('supplies')
        .update({
          ...formData,
          current_stock: parseInt(formData.current_stock),
          minimum_threshold: parseInt(formData.minimum_threshold),
          location: formData.location || null,
          expiry_date: formData.expiry_date || null,
          supplier: formData.supplier || null,
        })
        .eq('id', selectedSupply.id);

      if (error) throw error;
      
      await fetchSupplies();
      setShowEditModal(false);
      setSelectedSupply(null);
      resetForm();
    } catch (error) {
      console.error('Error updating supply:', error);
    }
  };

  const handleDeleteSupply = async (supplyId: string) => {
    if (!confirm('Are you sure you want to delete this supply item?')) return;

    try {
      const { error } = await supabase
        .from('supplies')
        .delete()
        .eq('id', supplyId);

      if (error) throw error;
      
      await fetchSupplies();
    } catch (error) {
      console.error('Error deleting supply:', error);
    }
  };

  const handleRestock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupply) return;

    try {
      const newStock = selectedSupply.current_stock + parseInt(restockAmount);
      const { error } = await supabase
        .from('supplies')
        .update({
          current_stock: newStock,
          last_restocked: new Date().toISOString(),
          status: newStock >= selectedSupply.minimum_threshold ? 'adequate' : 'low'
        })
        .eq('id', selectedSupply.id);

      if (error) throw error;
      
      await fetchSupplies();
      setShowRestockModal(false);
      setSelectedSupply(null);
      setRestockAmount('');
    } catch (error) {
      console.error('Error restocking supply:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      category: 'medication',
      current_stock: '',
      minimum_threshold: '',
      unit: '',
      location: '',
      expiry_date: '',
      supplier: ''
    });
  };

  const openEditModal = (supply: Supply) => {
    setSelectedSupply(supply);
    setFormData({
      name: supply.name,
      category: supply.category,
      current_stock: supply.current_stock.toString(),
      minimum_threshold: supply.minimum_threshold.toString(),
      unit: supply.unit,
      location: supply.location || '',
      expiry_date: supply.expiry_date || '',
      supplier: supply.supplier || ''
    });
    setShowEditModal(true);
  };

  const openViewModal = (supply: Supply) => {
    setSelectedSupply(supply);
    setShowViewModal(true);
  };

  const openRestockModal = (supply: Supply) => {
    setSelectedSupply(supply);
    setShowRestockModal(true);
  };

  const filteredSupplies = supplies.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = filterCategory === 'all' || s.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const getStatusColor = (status: string) => {
    const colors = {
      adequate: 'bg-green-100 text-green-800',
      low: 'bg-yellow-100 text-yellow-800',
      critical: 'bg-red-100 text-red-800',
      expired: 'bg-gray-100 text-gray-800',
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getStockPercentage = (current: number, min: number) => {
    return (current / (min * 2)) * 100;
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

  const SupplyForm = ({ onSubmit, submitText }: {
    onSubmit: (e: React.FormEvent) => void;
    submitText: string;
  }) => (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
            Supply Name *
          </label>
          <input
            type="text"
            id="name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>

        <div>
          <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">
            Category *
          </label>
          <select
            id="category"
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value as 'medication' | 'equipment' | 'ppe' | 'consumable' })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          >
            <option value="medication">Medication</option>
            <option value="equipment">Equipment</option>
            <option value="ppe">PPE</option>
            <option value="consumable">Consumable</option>
          </select>
        </div>

        <div>
          <label htmlFor="current_stock" className="block text-sm font-medium text-gray-700 mb-1">
            Current Stock *
          </label>
          <input
            type="number"
            id="current_stock"
            value={formData.current_stock}
            onChange={(e) => setFormData({ ...formData, current_stock: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            min="0"
            required
          />
        </div>

        <div>
          <label htmlFor="minimum_threshold" className="block text-sm font-medium text-gray-700 mb-1">
            Minimum Threshold *
          </label>
          <input
            type="number"
            id="minimum_threshold"
            value={formData.minimum_threshold}
            onChange={(e) => setFormData({ ...formData, minimum_threshold: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            min="0"
            required
          />
        </div>

        <div>
          <label htmlFor="unit" className="block text-sm font-medium text-gray-700 mb-1">
            Unit *
          </label>
          <input
            type="text"
            id="unit"
            value={formData.unit}
            onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="e.g., boxes, units, liters"
            required
          />
        </div>

        <div>
          <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1">
            Location
          </label>
          <input
            type="text"
            id="location"
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Storage location"
          />
        </div>

        <div>
          <label htmlFor="expiry_date" className="block text-sm font-medium text-gray-700 mb-1">
            Expiry Date
          </label>
          <input
            type="date"
            id="expiry_date"
            value={formData.expiry_date}
            onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label htmlFor="supplier" className="block text-sm font-medium text-gray-700 mb-1">
            Supplier
          </label>
          <input
            type="text"
            id="supplier"
            value={formData.supplier}
            onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Supplier name"
          />
        </div>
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
      <div className="flex items-center justify-center h-64" role="status" aria-label="Loading supplies">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Supply Management</h2>
          <p className="text-gray-600">Monitor inventory levels and track supply status</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          aria-label="Add new supply"
        >
          <Plus className="w-5 h-5" />
          Add Supply
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-4">
        <div className="flex flex-col md:flex-row gap-4 mb-4">
          <div className="flex items-center gap-3 flex-1">
            <Search className="w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search supplies..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              aria-label="Search supplies"
            />
          </div>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            <option value="medication">Medication</option>
            <option value="equipment">Equipment</option>
            <option value="ppe">PPE</option>
            <option value="consumable">Consumable</option>
          </select>
        </div>

        {filteredSupplies.length === 0 ? (
          <div className="text-center py-12">
            <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No supplies found.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSupplies.map((supply) => (
              <div key={supply.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 mb-1">{supply.name}</h3>
                    <p className="text-xs text-gray-500 capitalize">{supply.category}</p>
                  </div>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(supply.status)}`}>
                    {supply.status}
                  </span>
                </div>

                <div className="space-y-2 mb-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Current Stock:</span>
                    <span className="font-medium text-gray-900">{supply.current_stock} {supply.unit}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Min Threshold:</span>
                    <span className="font-medium text-gray-900">{supply.minimum_threshold} {supply.unit}</span>
                  </div>
                  {supply.location && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Location:</span>
                      <span className="font-medium text-gray-900">{supply.location}</span>
                    </div>
                  )}
                </div>

                <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
                  <div
                    className={`h-2 rounded-full ${
                      supply.status === 'critical' ? 'bg-red-600' :
                      supply.status === 'low' ? 'bg-yellow-600' :
                      'bg-green-600'
                    }`}
                    style={{ width: `${Math.min(getStockPercentage(supply.current_stock, supply.minimum_threshold), 100)}%` }}
                  />
                </div>

                {supply.status === 'critical' || supply.status === 'low' ? (
                  <div className="mb-3 flex items-center gap-2 text-xs text-orange-600">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Restock required</span>
                  </div>
                ) : null}

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openViewModal(supply)}
                    className="p-1 text-blue-600 hover:text-blue-800 transition-colors"
                    aria-label={`View details for ${supply.name}`}
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => openEditModal(supply)}
                    className="p-1 text-green-600 hover:text-green-800 transition-colors"
                    aria-label={`Edit ${supply.name}`}
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => openRestockModal(supply)}
                    className="p-1 text-orange-600 hover:text-orange-800 transition-colors"
                    aria-label={`Restock ${supply.name}`}
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteSupply(supply.id)}
                    className="p-1 text-red-600 hover:text-red-800 transition-colors"
                    aria-label={`Delete ${supply.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Supply Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          resetForm();
        }}
        title="Add New Supply"
      >
        <SupplyForm onSubmit={handleAddSupply} submitText="Add Supply" />
      </Modal>

      {/* Edit Supply Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedSupply(null);
          resetForm();
        }}
        title="Edit Supply"
      >
        <SupplyForm onSubmit={handleEditSupply} submitText="Update Supply" />
      </Modal>

      {/* View Supply Modal */}
      <Modal
        isOpen={showViewModal}
        onClose={() => {
          setShowViewModal(false);
          setSelectedSupply(null);
        }}
        title="Supply Details"
      >
        {selectedSupply && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Name</label>
                <p className="text-sm text-gray-900">{selectedSupply.name}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Category</label>
                <p className="text-sm text-gray-900 capitalize">{selectedSupply.category}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Current Stock</label>
                <p className="text-sm text-gray-900">{selectedSupply.current_stock} {selectedSupply.unit}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Minimum Threshold</label>
                <p className="text-sm text-gray-900">{selectedSupply.minimum_threshold} {selectedSupply.unit}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Status</label>
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(selectedSupply.status)}`}>
                  {selectedSupply.status}
                </span>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Last Restocked</label>
                <p className="text-sm text-gray-900">{new Date(selectedSupply.last_restocked).toLocaleDateString()}</p>
              </div>
              {selectedSupply.location && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Location</label>
                  <p className="text-sm text-gray-900">{selectedSupply.location}</p>
                </div>
              )}
              {selectedSupply.expiry_date && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Expiry Date</label>
                  <p className="text-sm text-gray-900">{new Date(selectedSupply.expiry_date).toLocaleDateString()}</p>
                </div>
              )}
              {selectedSupply.supplier && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Supplier</label>
                  <p className="text-sm text-gray-900">{selectedSupply.supplier}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Restock Modal */}
      <Modal
        isOpen={showRestockModal}
        onClose={() => {
          setShowRestockModal(false);
          setSelectedSupply(null);
          setRestockAmount('');
        }}
        title="Restock Supply"
      >
        {selectedSupply && (
          <form onSubmit={handleRestock} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Restocking: {selectedSupply.name}
              </label>
              <div className="bg-gray-50 p-3 rounded-lg mb-4">
                <p className="text-sm text-gray-600">Current Stock: {selectedSupply.current_stock} {selectedSupply.unit}</p>
                <p className="text-sm text-gray-600">Minimum Threshold: {selectedSupply.minimum_threshold} {selectedSupply.unit}</p>
              </div>
            </div>
            <div>
              <label htmlFor="restock_amount" className="block text-sm font-medium text-gray-700 mb-1">
                Amount to Add *
              </label>
              <input
                type="number"
                id="restock_amount"
                value={restockAmount}
                onChange={(e) => setRestockAmount(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                min="1"
                required
              />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={() => {
                  setShowRestockModal(false);
                  setSelectedSupply(null);
                  setRestockAmount('');
                }}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Restock
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}