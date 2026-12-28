export default function PageHeader({
  title,
  description,
  badge,
}: {
  title: string;
  description?: string;
  badge?: string;
}) {
  return (
    <header className="mb-8">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold text-navy-900 sm:text-3xl">{title}</h1>
        {badge && (
          <span className="rounded-full bg-sky-accent/10 px-3 py-1 text-xs font-semibold text-sky-700">
            {badge}
          </span>
        )}
      </div>
      {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">{description}</p>}
    </header>
  );
}
