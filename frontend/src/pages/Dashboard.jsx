import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Boxes, AlertTriangle, Wrench, CheckCircle2 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { StatusBadge, PriorityBadge } from '../components/Badges.jsx';

const STATUS_COLORS = { open: '#3b82f6', in_progress: '#f59e0b', resolved: '#10b981', closed: '#94a3b8' };
const PRIORITY_COLORS = { low: '#94a3b8', medium: '#3b82f6', high: '#f97316', critical: '#ef4444' };

export default function Dashboard() {
  const { user } = useAuth();
  const [assets, setAssets] = useState([]);
  const [reports, setReports] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [assetsRes, reportsRes, analyticsRes] = await Promise.all([
          api.get('/assets?limit=100'),
          api.get('/reports?limit=5'),
          api.get('/reports/analytics/summary'),
        ]);
        setAssets(assetsRes.data.data);
        setReports(reportsRes.data.data);
        setAnalytics(analyticsRes.data.data);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const statusPieData = analytics
    ? Object.entries(analytics.reportsByStatus).map(([status, count]) => ({ name: status.replace('_', ' '), status, count }))
    : [];
  const priorityPieData = analytics
    ? Object.entries(analytics.reportsByPriority).map(([priority, count]) => ({ name: priority, priority, count }))
    : [];
  const trendData = analytics
    ? analytics.trend.map((t) => ({ ...t, label: t.date.slice(5) }))
    : [];

  const counts = {
    total: assets.length,
    faulty: assets.filter((a) => a.status === 'faulty').length,
    maintenance: assets.filter((a) => a.status === 'under_maintenance').length,
    operational: assets.filter((a) => a.status === 'operational').length,
  };

  const stats = [
    { label: 'Total Assets', value: counts.total, icon: Boxes, color: 'text-brand-600 bg-brand-50' },
    { label: 'Operational', value: counts.operational, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Under Maintenance', value: counts.maintenance, icon: Wrench, color: 'text-amber-600 bg-amber-50' },
    { label: 'Faulty', value: counts.faulty, icon: AlertTriangle, color: 'text-red-600 bg-red-50' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Welcome, {user?.name?.split(' ')[0]}</h1>
        <p className="text-slate-500 text-sm">Here&apos;s what&apos;s happening across your assets today.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="card flex items-center gap-4">
            <div className={`p-3 rounded-lg ${s.color}`}>
              <s.icon size={22} />
            </div>
            <div>
              <p className="text-2xl font-semibold">{loading ? '-' : s.value}</p>
              <p className="text-xs text-slate-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="card lg:col-span-2">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-semibold">Reports filed &middot; last 14 days</h2>
              {analytics.avgResolutionHours !== null && (
                <span className="text-xs text-slate-400">
                  Avg. resolution: {analytics.avgResolutionHours}h ({analytics.resolvedCount} resolved)
                </span>
              )}
            </div>
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" width={24} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#2547e9" strokeWidth={2} dot={false} name="Reports" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <h2 className="font-semibold mb-2">Reports by Status</h2>
            {statusPieData.length === 0 ? (
              <p className="text-sm text-slate-400">No reports yet.</p>
            ) : (
              <div style={{ width: '100%', height: 180 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={statusPieData} dataKey="count" nameKey="name" innerRadius={35} outerRadius={65} paddingAngle={2}>
                      {statusPieData.map((entry) => (
                        <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || '#94a3b8'} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="flex flex-wrap gap-2 mt-2">
              {statusPieData.map((entry) => (
                <span key={entry.status} className="text-xs text-slate-500 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full inline-block" style={{ background: STATUS_COLORS[entry.status] || '#94a3b8' }} />
                  {entry.name} ({entry.count})
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {analytics && priorityPieData.length > 0 && (
        <div className="card">
          <h2 className="font-semibold mb-2">Reports by Priority</h2>
          <div style={{ width: '100%', height: 140 }}>
            <ResponsiveContainer>
              <PieChart layout="vertical">
                <Pie data={priorityPieData} dataKey="count" nameKey="name" innerRadius={30} outerRadius={55} paddingAngle={2}>
                  {priorityPieData.map((entry) => (
                    <Cell key={entry.priority} fill={PRIORITY_COLORS[entry.priority] || '#94a3b8'} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            {priorityPieData.map((entry) => (
              <span key={entry.priority} className="text-xs text-slate-500 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full inline-block" style={{ background: PRIORITY_COLORS[entry.priority] || '#94a3b8' }} />
                {entry.name} ({entry.count})
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Recent Maintenance Reports</h2>
          <Link to="/reports" className="text-sm text-brand-600">View all</Link>
        </div>
        <div className="divide-y divide-slate-100">
          {reports.length === 0 && <p className="text-sm text-slate-400 py-4">No reports filed yet.</p>}
          {reports.map((r) => (
            <div key={r._id} className="py-3 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">{r.asset?.name}</p>
                <p className="text-xs text-slate-500 line-clamp-1">{r.issueDescription}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <PriorityBadge priority={r.priority} />
                <StatusBadge status={r.status} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
