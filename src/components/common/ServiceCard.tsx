import { Link } from 'react-router-dom';
import { ArrowRight, Clock } from 'lucide-react';
import { getServiceIcon } from '@/utils/serviceIcons';
import type { Service } from '@/types';

interface ServiceCardProps {
  service: Service;
}

export default function ServiceCard({ service }: ServiceCardProps) {
  const Icon = getServiceIcon(service.icon);

  return (
    <div className="card-surface group flex flex-col p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-card-hover">
      <div className="flex items-start justify-between">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-50 text-navy-700 transition-colors group-hover:bg-sky-accent/10 group-hover:text-sky-700">
          <Icon className="h-6 w-6" strokeWidth={1.8} />
        </span>
        {service.status === 'coming-soon' && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700 ring-1 ring-amber-200">
            <Clock className="h-3 w-3" />
            Coming soon
          </span>
        )}
      </div>

      <h3 className="mt-4 text-lg font-bold text-navy-900">{service.title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{service.description}</p>

      <Link
        to={service.path}
        className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 transition-colors hover:text-navy-800"
        aria-label={`View details for ${service.title}`}
      >
        View Details
        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}
