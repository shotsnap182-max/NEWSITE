import { Info } from 'lucide-react';

export default function AdminPlaceholder({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <div className="card-surface flex items-start gap-4 p-6">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-accent/10 text-sky-700">
        <Info className="h-5 w-5" />
      </span>
      <div>
        <h2 className="text-sm font-bold text-navy-900">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">{message}</p>
      </div>
    </div>
  );
}
