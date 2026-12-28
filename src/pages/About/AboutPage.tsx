import { Target, HeartHandshake, ShieldCheck } from 'lucide-react';
import PageLayout from '@/components/common/PageLayout';
import { usePageTitle } from '@/hooks/usePageTitle';

const values = [
  {
    icon: Target,
    title: 'Precision first',
    description:
      'Future tools will be designed around accurate physical dimensions, print layouts and document preparation. These capabilities will be tested as each studio is implemented.',
  },
  {
    icon: ShieldCheck,
    title: 'Privacy by design',
    description:
      'Future tools are intended to process personal documents locally in your browser wherever technically possible.',
  },
  {
    icon: HeartHandshake,
    title: 'Accessible to everyone',
    description:
      'No public registration or user accounts will be required to use the future studios. The platform is being developed to make document and photo preparation accessible through a browser.',
  },
];

export default function AboutPage() {
  usePageTitle('About Us');
  return (
    <PageLayout
      title="About Smart Print Studio"
      description="Smart Print Studio is being developed to make common photo and document preparation tasks easier through a browser-based workspace."
    >
      <div className="grid gap-8 lg:grid-cols-3">
        {values.map((v) => (
          <div key={v.title} className="card-surface p-7">
            <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-sky-accent/10 text-sky-700">
              <v.icon className="h-5 w-5" strokeWidth={1.9} />
            </span>
            <h2 className="mt-4 text-lg font-bold text-navy-900">{v.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{v.description}</p>
          </div>
        ))}
      </div>

      <div className="card-surface mt-8 p-8">
        <h2 className="text-xl font-bold text-navy-900">Our mission</h2>
        <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-600 sm:text-base">
          <p>
            Smart Print Studio is being developed to make common photo and document preparation
            tasks easier through a browser-based workspace — aiming to bring useful parts of a
            print shop's workflow, from card layouts to document preparation, to the phone in your
            pocket.
          </p>
          <p>
            The platform is being built in phases. The foundation you see today will grow into a
            complete suite of studios for PVC cards, passport photos, document scanning, photo
            editing, PDF processing and print sheet layout.
          </p>
          <p>
            This Phase 1 website is an informational preview: the document-processing engines are
            not active yet, so there is nothing to upload. When the tools arrive, they are intended
            to prioritize local browser processing wherever technically possible, and the actual
            data handling of each tool will be documented here as it is implemented.
          </p>
        </div>
      </div>
    </PageLayout>
  );
}
