import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Search, ShieldCheck, UserX, UserCheck } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const ROLES = ['admin', 'technician', 'viewer'];

export default function Users() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users', { params: { search: search || undefined, limit: 100 } });
      setUsers(data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const changeRole = async (id, role) => {
    try {
      const { data } = await api.put(`/users/${id}`, { role });
      setUsers((prev) => prev.map((u) => (u._id === id ? data.data : u)));
      toast.success('Role updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update role');
      load();
    }
  };

  const toggleActive = async (u) => {
    try {
      const { data } = await api.put(`/users/${u._id}`, { isActive: !u.isActive });
      setUsers((prev) => prev.map((x) => (x._id === u._id ? data.data : x)));
      toast.success(data.data.isActive ? 'User reactivated' : 'User deactivated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold">User Management</h1>
          <p className="text-sm text-slate-500">Promote, demote, or deactivate accounts.</p>
        </div>
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-9 w-64"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-400 border-b border-slate-100">
              <th className="pb-2">Name</th>
              <th className="pb-2">Email</th>
              <th className="pb-2">Department</th>
              <th className="pb-2">Role</th>
              <th className="pb-2">Status</th>
              <th className="pb-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="py-4 text-slate-400">Loading...</td></tr>}
            {!loading && users.length === 0 && <tr><td colSpan={6} className="py-4 text-slate-400">No users found.</td></tr>}
            {users.map((u) => {
              const isSelf = u._id === me._id;
              return (
                <tr key={u._id} className="border-b border-slate-50 last:border-0">
                  <td className="py-3 font-medium">
                    {u.name} {isSelf && <span className="text-xs text-slate-400">(you)</span>}
                  </td>
                  <td className="py-3 text-slate-500">{u.email}</td>
                  <td className="py-3 text-slate-500">{u.department}</td>
                  <td className="py-3">
                    <select
                      className="input text-xs py-1"
                      value={u.role}
                      disabled={isSelf}
                      onChange={(e) => changeRole(u._id, e.target.value)}
                    >
                      {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </td>
                  <td className="py-3">
                    <span className={`badge ${u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                      {u.isActive ? 'active' : 'deactivated'}
                    </span>
                  </td>
                  <td className="py-3">
                    <button
                      type="button"
                      disabled={isSelf}
                      onClick={() => toggleActive(u)}
                      className="btn-secondary text-xs py-1 px-2 disabled:opacity-40"
                      title={isSelf ? "You can't deactivate your own account" : undefined}
                    >
                      {u.isActive ? <><UserX size={14} /> Deactivate</> : <><UserCheck size={14} /> Reactivate</>}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-slate-400 flex items-center gap-1">
        <ShieldCheck size={12} /> You can&apos;t change your own role or deactivate yourself, to prevent locking out the last admin.
      </p>
    </div>
  );
}
