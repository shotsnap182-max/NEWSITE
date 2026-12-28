import { Globe, ShieldCheck, Database, Save } from 'lucide-react';
import PageHeader from './PageHeader';
import AdminPlaceholder from './AdminPlaceholder';
import { usePageTitle } from '@/hooks/usePageTitle';

export default function AdminSettingsPage() {
  usePageTitle('Website Settings');
  return (
    <div>
      <PageHeader
        title="Website Settings"
        description="Global site configuration. Fields below show the planned settings surface and are read-only in this design preview."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card-surface p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
              <Globe className="h-4 w-4" />
            </span>
            <h2 className="text-base font-bold text-navy-900">Website identity</h2>
          </div>
          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="site-name" className="mb-1.5 block text-xs font-semibold text-navy-900">
                Site name
              </label>
              <input id="site-name" className="input-field" defaultValue="Smart Print Studio" readOnly />
            </div>
            <div>
              <label htmlFor="site-tagline" className="mb-1.5 block text-xs font-semibold text-navy-900">
                Tagline
              </label>
              <input
                id="site-tagline"
                className="input-field"
                defaultValue="Your Future Photo & Document Printing Workspace"
                readOnly
              />
            </div>
            <div>
              <label htmlFor="site-email" className="mb-1.5 block text-xs font-semibold text-navy-900">
                Support email
              </label>
              <input id="site-email" className="input-field" defaultValue="support@smartprintstudio.example" readOnly />
            </div>
          </div>
        </section>

        <section className="card-surface p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <h2 className="text-base font-bold text-navy-900">Privacy settings</h2>
          </div>
          <ul className="mt-5 space-y-4 text-sm">
            <li className="flex flex-col gap-2 rounded-lg bg-slate-50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-slate-700">
                Planned file processing approach — Local browser processing wherever technically
                possible.
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 self-start rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200 sm:self-auto">
                Planned
              </span>
            </li>
            <li className="flex items-center justify-between gap-4 rounded-lg bg-slate-50 p-3.5">
              <span className="text-slate-700">Allow public user registration</span>
              <span className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 ring-1 ring-red-200">
                Disabled by design
              </span>
            </li>
            <li className="flex items-center justify-between gap-4 rounded-lg bg-slate-50 p-3.5">
              <span className="text-slate-700">Upload documents to server</span>
              <span className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 ring-1 ring-red-200">
                Disabled by design
              </span>
            </li>
          </ul>
          <div className="mt-5 flex items-start gap-2 rounded-lg bg-navy-50 p-3.5 text-xs leading-relaxed text-navy-700">
            <Database className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              No document-processing engine is currently active, so no files are received or stored
              today. These entries describe architectural direction, not toggles: public user
              registration stays disabled by design, and personal document files are not to be
              stored in Firebase in any phase.
            </span>
          </div>
        </section>
      </div>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button type="button" disabled className="btn-primary opacity-60">
          <Save className="h-4 w-4" />
          Save Settings (available after cloud sync)
        </button>
      </div>

      <div className="mt-6">
        <AdminPlaceholder
          title="Saving pending"
          message="Persisting settings requires the configuration database (Firestore), planned for a later phase. Inputs are read-only in this preview."
        />
      </div>
    </div>
  );
}
