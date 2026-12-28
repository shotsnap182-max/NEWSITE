import { services } from '@/utils/services';
import ServiceCard from '@/components/common/ServiceCard';
import PageLayout from '@/components/common/PageLayout';
import { usePageTitle } from '@/hooks/usePageTitle';

export default function ServicesPage() {
  usePageTitle('All Services');
  return (
    <PageLayout
      title="All Services"
      description="Explore the six planned studios of Smart Print Studio. Each upcoming studio is being designed for a specific photo, document or print preparation task."
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((service) => (
          <ServiceCard key={service.id} service={service} />
        ))}
      </div>
    </PageLayout>
  );
}
