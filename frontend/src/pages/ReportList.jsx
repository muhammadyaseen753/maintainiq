import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { StatusBadge, PriorityBadge } from '../components/Badges.jsx';

const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

export default function ReportList() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const canManage = user?.role === 'admin' || user?.role === 'technician';

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/reports', { params: { status: filter || undefined, limit: 50 } });
      setReports(data.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const updateStatus = async (id, status) => {
    try {
      await api.put(`/reports/${id}`, { status });
      toast.success('Report updated');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-semibold">Maintenance Reports</h1>
        <select className="input w-48" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-400 border-b border-slate-100">
              <th className="pb-2">Asset</th>
              <th className="pb-2">Issue</th>
              <th className="pb-2">Priority</th>
              <th className="pb-2">Status</th>
              <th className="pb-2">Reported</th>
              {canManage && <th className="pb-2">Action</th>}
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="py-4 text-slate-400">Loading...</td></tr>}
            {!loading && reports.length === 0 && <tr><td colSpan={6} className="py-4 text-slate-400">No reports found.</td></tr>}
            {reports.map((r) => (
              <tr key={r._id} className="border-b border-slate-50 last:border-0">
                <td className="py-3">{r.asset?.name}</td>
                <td className="py-3 max-w-xs truncate">{r.issueDescription}</td>
                <td className="py-3"><PriorityBadge priority={r.priority} /></td>
                <td className="py-3"><StatusBadge status={r.status} /></td>
                <td className="py-3 text-slate-400">{new Date(r.createdAt).toLocaleDateString()}</td>
                {canManage && (
                  <td className="py-3">
                    <select
                      className="input text-xs py-1"
                      value={r.status}
                      onChange={(e) => updateStatus(r._id, e.target.value)}
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
