import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Sparkles, Clock, Download, Camera, X } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { StatusBadge, PriorityBadge } from '../components/Badges.jsx';

const MAX_IMAGES = 3;
const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // must match backend/src/middleware/uploadMiddleware.js

export default function AssetDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [asset, setAsset] = useState(null);
  const [history, setHistory] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [issue, setIssue] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [images, setImages] = useState([]); // File[]
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/assets/${id}`);
      setAsset(data.data.asset);
      setHistory(data.data.history);
      setReports(data.data.reports);
    } catch (err) {
      toast.error('Asset not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleImagePick = (e) => {
    const picked = Array.from(e.target.files || []);
    const oversized = picked.find((f) => f.size > MAX_IMAGE_SIZE);
    if (oversized) {
      toast.error(`"${oversized.name}" is over 2MB - please pick a smaller photo`);
      return;
    }
    setImages((prev) => [...prev, ...picked].slice(0, MAX_IMAGES));
    e.target.value = ''; // allow re-selecting the same file later
  };

  const removeImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const submitReport = async (e) => {
    e.preventDefault();
    if (!issue.trim()) return;
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('assetId', id);
      formData.append('issueDescription', issue);
      if (reporterName) formData.append('reporterName', reporterName);
      images.forEach((file) => formData.append('images', file));

      await api.post('/reports', formData);
      toast.success('Report submitted! AI diagnosis is being generated.');
      setIssue('');
      setReporterName('');
      setImages([]);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p className="text-slate-400 text-sm">Loading asset...</p>;
  if (!asset) return <p className="text-slate-400 text-sm">Asset not found.</p>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        <div className="card">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl font-semibold">{asset.name}</h1>
              <p className="text-sm text-slate-500">{asset.assetId} &middot; {asset.location}</p>
            </div>
            <StatusBadge status={asset.status} />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 text-sm">
            <div><p className="text-slate-400">Category</p><p>{asset.category}</p></div>
            <div><p className="text-slate-400">Manufacturer</p><p>{asset.manufacturer || '—'}</p></div>
            <div><p className="text-slate-400">Model</p><p>{asset.model || '—'}</p></div>
            <div><p className="text-slate-400">Health Score</p><p>{asset.healthScore}/100</p></div>
          </div>
        </div>

        <div className="card">
          <h2 className="font-semibold mb-3">Report an Issue</h2>
          <form onSubmit={submitReport} className="space-y-3">
            {!user && (
              <input
                className="input"
                placeholder="Your name (optional)"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
              />
            )}
            <textarea
              required
              rows={3}
              className="input"
              placeholder="Describe the issue you noticed (e.g. 'Unit is making a loud grinding noise and not cooling')"
              value={issue}
              onChange={(e) => setIssue(e.target.value)}
            />
            <div>
              <label className="btn-secondary cursor-pointer inline-flex w-auto">
                <Camera size={16} /> Attach photos ({images.length}/{MAX_IMAGES})
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  multiple
                  className="hidden"
                  disabled={images.length >= MAX_IMAGES}
                  onChange={handleImagePick}
                />
              </label>
              {images.length > 0 && (
                <div className="flex gap-2 mt-2 flex-wrap">
                  {images.map((file, i) => (
                    <div key={`${file.name}-${i}`} className="relative">
                      <img
                        src={URL.createObjectURL(file)}
                        alt={file.name}
                        className="w-16 h-16 object-cover rounded-lg border border-slate-200"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(i)}
                        className="absolute -top-1.5 -right-1.5 bg-white border border-slate-200 rounded-full p-0.5 shadow-sm"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button type="submit" disabled={submitting} className="btn-primary">
              <Sparkles size={16} /> {submitting ? 'Submitting...' : 'Submit & Get AI Diagnosis'}
            </button>
          </form>
        </div>

        <div className="card">
          <h2 className="font-semibold mb-3">Maintenance Reports</h2>
          <div className="space-y-4">
            {reports.length === 0 && <p className="text-sm text-slate-400">No reports filed for this asset yet.</p>}
            {reports.map((r) => (
              <div key={r._id} className="border border-slate-100 rounded-lg p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">{r.issueDescription}</p>
                  <div className="flex gap-2 shrink-0">
                    <PriorityBadge priority={r.priority} />
                    <StatusBadge status={r.status} />
                  </div>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Reported by {r.reporterName || 'Registered user'} &middot; {new Date(r.createdAt).toLocaleString()}
                </p>
                {r.images?.length > 0 && (
                  <div className="flex gap-2 mt-2 flex-wrap">
                    {r.images.map((src, i) => (
                      <a href={src} target="_blank" rel="noreferrer" key={i}>
                        <img src={src} alt={`Attachment ${i + 1}`} className="w-16 h-16 object-cover rounded-lg border border-slate-200" />
                      </a>
                    ))}
                  </div>
                )}
                {r.aiDiagnosis?.summary && (
                  <div className="mt-3 bg-brand-50 border border-brand-100 rounded-lg p-3 text-sm">
                    <p className="flex items-center gap-1 font-medium text-brand-700 mb-1">
                      <Sparkles size={14} /> AI Diagnosis
                    </p>
                    <p><span className="text-slate-500">Summary:</span> {r.aiDiagnosis.summary}</p>
                    <p><span className="text-slate-500">Probable cause:</span> {r.aiDiagnosis.probableCause}</p>
                    <p><span className="text-slate-500">Recommended action:</span> {r.aiDiagnosis.recommendedAction}</p>
                    {r.aiDiagnosis.estimatedDowntimeHours > 0 && (
                      <p><span className="text-slate-500">Est. downtime:</span> {r.aiDiagnosis.estimatedDowntimeHours}h</p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {asset.qrCodeUrl && (
          <div className="card text-center">
            <h2 className="font-semibold mb-3">Asset QR Code</h2>
            <img src={asset.qrCodeUrl} alt="Asset QR Code" className="mx-auto w-40 h-40" />
            <a
              href={asset.qrCodeUrl}
              download={`${asset.assetId}-qr.png`}
              className="btn-secondary mt-3 w-full"
            >
              <Download size={16} /> Download QR
            </a>
          </div>
        )}

        <div className="card">
          <h2 className="font-semibold mb-3 flex items-center gap-1"><Clock size={16} /> Asset Timeline</h2>
          <ul className="space-y-3">
            {history.length === 0 && <p className="text-sm text-slate-400">No history yet.</p>}
            {history.map((h) => (
              <li key={h._id} className="text-sm border-l-2 border-brand-200 pl-3">
                <p>{h.description}</p>
                <p className="text-xs text-slate-400">{new Date(h.createdAt).toLocaleString()}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
