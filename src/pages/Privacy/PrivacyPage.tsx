import PageLayout from '@/components/common/PageLayout';
import { usePageTitle } from '@/hooks/usePageTitle';

const sections = [
  {
    heading: 'How the platform works today',
    body: 'Smart Print Studio is in its first phase: an informational website with module previews and an administrative interface. No editing engines, file processing or uploads are active yet. This policy describes what actually happens today and what is planned for future phases — the two are kept separate on purpose.',
  },
  {
    heading: 'No registration, no user accounts',
    body: 'There is no public registration, no login and no user profile on this platform. We do not ask for your name or email to browse the site, and we do not build user profiles or usage histories tied to individuals. This is a permanent architectural decision, not a temporary state.',
  },
  {
    heading: 'No analytics are running',
    body: 'No analytics or tracking software is currently implemented. If anonymous, aggregated usage statistics are ever added, this policy will be updated first to describe exactly what is collected.',
  },
  {
    heading: 'The contact form is a demonstration',
    body: 'The form on the Contact page is not connected to a backend. Nothing you type into it is transmitted or stored — it exists to show the design of a future contact feature. Do not include personal information in it at this time.',
  },
  {
    heading: 'Planned: local processing of your files',
    body: 'In future phases, the document and photo tools are intended to process files — photos, identity documents, scans — locally in your browser, wherever technically possible, without uploading them to a server. Until those tools are released, there is nothing to upload. We will never claim local processing unless it is genuinely how a tool works.',
  },
  {
    heading: 'No compliance claims',
    body: 'We make no certification or regulatory compliance claims (such as GDPR, HIPAA or PCI) on this page. As the platform gains data-handling features, we will document practices accurately and evaluate obligations based on what is actually implemented.',
  },
  {
    heading: 'Changes to this policy',
    body: 'This policy is accurate as of today and will be updated as functionality changes. The latest version will always be published on this page.',
  },
];

export default function PrivacyPage() {
  usePageTitle('Privacy Policy');
  return (
    <PageLayout
      title="Privacy Policy"
      description="What this platform does and does not do with your information — stated plainly, for the current phase."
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
