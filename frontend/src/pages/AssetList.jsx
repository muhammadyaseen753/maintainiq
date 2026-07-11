import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, QrCode } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { StatusBadge } from '../components/Badges.jsx';

const CATEGORIES = ['HVAC', 'Electrical', 'Plumbing', 'IT Equipment', 'Machinery', 'Vehicle', 'Furniture', 'Other'];

export default function AssetList() {
  const { user } = useAuth();
  const [assets, setAssets] = useState([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', category: 'Other', location: '', manufacturer: '', model: '' });
  const [loading, setLoading] = useState(true);

  const canManage = user?.role === 'admin' || user?.role === 'technician';

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/assets', { params: { search: search || undefined, limit: 100 } });
      setAssets(data.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const createAsset = async (e) => {
    e.preventDefault();
    try {
      await api.post('/assets', form);
      toast.success('Asset created with QR code');
      setShowForm(false);
      setForm({ name: '', category: 'Other', location: '', manufacturer: '', model: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create asset');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-2xl font-semibold">Assets</h1>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9 w-64"
              placeholder="Search assets..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {canManage && (
            <button className="btn-primary" onClick={() => setShowForm(true)}>
              <Plus size={16} /> New Asset
            </button>
          )}
        </div>
      </div>

      {showForm && (
        <div className="card">
          <h2 className="font-semibold mb-3">Register New Asset</h2>
          <form onSubmit={createAsset} className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input required placeholder="Asset name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input required placeholder="Location" className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            <input placeholder="Manufacturer" className="input" value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} />
            <input placeholder="Model" className="input" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
            <div className="flex gap-2 md:col-span-2">
              <button type="submit" className="btn-primary">Create &amp; Generate QR</button>
              <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && <p className="text-slate-400 text-sm">Loading assets...</p>}
        {!loading && assets.length === 0 && <p className="text-slate-400 text-sm">No assets found.</p>}
        {assets.map((a) => (
          <Link to={`/assets/${a.assetId}`} key={a._id} className="card hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium">{a.name}</p>
                <p className="text-xs text-slate-500">{a.assetId}</p>
              </div>
              <QrCode size={18} className="text-slate-300" />
            </div>
            <p className="text-sm text-slate-500 mt-2">{a.location}</p>
            <div className="flex items-center justify-between mt-3">
              <span className="text-xs text-slate-400">{a.category}</span>
              <StatusBadge status={a.status} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
