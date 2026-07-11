import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="text-center py-24">
      <h1 className="text-3xl font-bold text-slate-300">404</h1>
      <p className="text-slate-500 mt-2">Page not found.</p>
      <Link to="/" className="text-brand-600 mt-4 inline-block">Go home</Link>
    </div>
  );
}
