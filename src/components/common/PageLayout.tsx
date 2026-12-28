import type { ReactNode } from 'react';

interface PageLayoutProps {
  title: string;
  description?: string;
  children: ReactNode;
  headerActions?: ReactNode;
}

export default function PageLayout({ title, description, children, headerActions }: PageLayoutProps) {
  return (
    <div className="animate-fade-up">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 sm:py-14">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h1 className="text-3xl font-extrabold text-navy-900 sm:text-4xl">{title}</h1>
              {description && <p className="mt-3 text-base leading-relaxed text-slate-600">{description}</p>}
            </div>
            {headerActions && <div className="flex shrink-0 gap-3">{headerActions}</div>}
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">{children}</div>
    </div>
  );
}
