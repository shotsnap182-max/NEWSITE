import PageLayout from '@/components/common/PageLayout';
import { usePageTitle } from '@/hooks/usePageTitle';

const sections = [
  {
    heading: 'Acceptance of terms',
    body: 'By using Smart Print Studio you agree to these terms. If you do not agree, please do not use the platform.',
  },
  {
    heading: 'Current status of the platform',
    body: 'Smart Print Studio is currently an informational preview. Interactive editing and document tools are not active yet and will be introduced in future phases. No files are uploaded, processed or stored at this time because no processing engines exist yet.',
  },
  {
    heading: 'Use of the tools',
    body: 'Once introduced, the tools are intended for preparing your own photos, identity documents and files for printing. You agree to use them only for lawful document preparation and not to produce counterfeit documents, forge identity papers, or violate any applicable law.',
  },
  {
    heading: 'Ownership of your content',
    body: 'When the tools become available, you will retain full ownership of every file you open in them. The intended approach is local browser processing wherever technically possible; the actual data handling of each tool will be documented when it is implemented.',
  },
  {
    heading: 'No warranty',
    body: 'The platform is provided "as is". When print-related tools become available, always review a preview before committing media or money to a print run. No specific outcome, dimension accuracy or output quality is guaranteed.',
  },
  {
    heading: 'Limitation of liability',
    body: 'To the maximum extent permitted by law, Smart Print Studio is not liable for losses arising from print errors, wasted materials or service interruptions.',
  },
  {
    heading: 'Changes to these terms',
    body: 'These terms may be updated as features are added. The latest version will always be published on this page.',
  },
];

export default function TermsPage() {
  usePageTitle('Terms & Conditions');
  return (
    <PageLayout
      title="Terms & Conditions"
      description="The rules for using Smart Print Studio, kept plain and simple."
    >
      <div className="max-w-3xl space-y-6">
        {sections.map((s) => (
          <div key={s.heading} className="card-surface p-6">
            <h2 className="text-base font-bold text-navy-900">{s.heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.body}</p>
          </div>
        ))}
        <p className="text-xs text-slate-500">Last updated: December 2026</p>
      </div>
    </PageLayout>
  );
}
