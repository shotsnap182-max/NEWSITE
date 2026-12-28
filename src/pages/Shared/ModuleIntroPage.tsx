import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { getServiceIcon } from '@/utils/serviceIcons';
import PageLayout from '@/components/common/PageLayout';
import ComingSoon from '@/components/common/ComingSoon';
import { usePageTitle } from '@/hooks/usePageTitle';
import { services } from '@/utils/services';

interface ModulePageProps {
  serviceId: string;
}

export default function ModuleIntroPage({ serviceId }: ModulePageProps) {
  const service = services.find((s) => s.id === serviceId);
  usePageTitle(service ? `${service.title} (Preview)` : 'Not Found');
  if (!service) return null;

  const Icon = getServiceIcon(service.icon);

  return (
    <PageLayout title={service.title} description={service.longDescription}>
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="card-surface p-7">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
              <Icon className="h-6 w-6" strokeWidth={1.8} />
            </span>
            <div>
              <h2 className="text-lg font-bold text-navy-900">Planned capabilities</h2>
              <p className="text-sm text-slate-500">What this studio will do</p>
            </div>
          </div>
          <ul className="mt-6 space-y-3.5">
            {service.features.map((feature) => (
              <li key={feature} className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" strokeWidth={1.8} />
                <span className="text-sm leading-relaxed text-slate-700">{feature}</span>
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link to="/services" className="btn-secondary">
              All Services
            </Link>
            <Link to="/contact" className="btn-primary">
              Ask a Question
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="flex items-center">
          <div className="w-full">
            <ComingSoon
              title={service.title}
              message="The interactive workspace for this studio is being built for a future phase. This page will become fully functional once its editing engine is released."
            />
          </div>
        </div>
      </div>
    </PageLayout>
  );
}
