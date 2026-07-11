import { Link, useNavigate } from 'react-router-dom';
import { QrCode, LayoutDashboard, Boxes, ClipboardList, LogOut, Users as UsersIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="border-b border-slate-200 bg-white sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-semibold text-brand-700">
          <QrCode size={20} />
          MaintainIQ
        </Link>

        {user && (
          <nav className="flex items-center gap-1 text-sm">
            <Link to="/" className="flex items-center gap-1 px-3 py-1.5 rounded-md hover:bg-slate-100 text-slate-600">
              <LayoutDashboard size={16} /> Dashboard
            </Link>
            <Link to="/assets" className="flex items-center gap-1 px-3 py-1.5 rounded-md hover:bg-slate-100 text-slate-600">
              <Boxes size={16} /> Assets
            </Link>
            <Link to="/reports" className="flex items-center gap-1 px-3 py-1.5 rounded-md hover:bg-slate-100 text-slate-600">
              <ClipboardList size={16} /> Reports
            </Link>
            {user.role === 'admin' && (
              <Link to="/users" className="flex items-center gap-1 px-3 py-1.5 rounded-md hover:bg-slate-100 text-slate-600">
                <UsersIcon size={16} /> Users
              </Link>
            )}
            <div className="w-px h-5 bg-slate-200 mx-2" />
            <span className="text-slate-500 hidden sm:inline">{user.name} · {user.role}</span>
            <button onClick={handleLogout} className="flex items-center gap-1 px-3 py-1.5 rounded-md hover:bg-slate-100 text-slate-600">
              <LogOut size={16} />
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}
