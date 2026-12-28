import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import { usePageTitle } from '@/hooks/usePageTitle';

export default function NotFoundPage() {
  usePageTitle('Page Not Found');
  return (
    <div className="flex flex-col items-center justify-center px-4 py-24 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-navy-50 text-navy-700">
        <FileQuestion className="h-8 w-8" strokeWidth={1.6} />
      </span>
      <h1 className="mt-6 text-3xl font-extrabold text-navy-900">Page not found</h1>
      <p className="mt-3 max-w-sm text-sm text-slate-600">
        The page you are looking for does not exist or may have moved.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link to="/" className="btn-primary">
          Back to Home
        </Link>
        <Link to="/services" className="btn-secondary">
          Browse Services
        </Link>
      </div>
    </div>
  );
}
