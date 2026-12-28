import { Link } from 'react-router-dom';
import { Construction, Home } from 'lucide-react';

interface ComingSoonProps {
  title: string;
  message: string;
}

export default function ComingSoon({ title, message }: ComingSoonProps) {
  return (
    <div className="card-surface mx-auto max-w-xl p-8 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-amber-200">
        <Construction className="h-7 w-7" />
      </span>
      <h2 className="mt-5 text-xl font-bold text-navy-900">{title} is under construction</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{message}</p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <Link to="/services" className="btn-secondary">
          Browse Services
        </Link>
        <Link to="/" className="btn-primary">
          <Home className="h-4 w-4" />
          Back to Home
        </Link>
      </div>
    </div>
  );
}
