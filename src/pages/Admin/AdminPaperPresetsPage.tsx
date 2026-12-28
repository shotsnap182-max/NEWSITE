import { Plus, Pencil, Copy, Trash2, FileText, Clock } from 'lucide-react';
import PageHeader from './PageHeader';
import AdminPlaceholder from './AdminPlaceholder';
import { usePageTitle } from '@/hooks/usePageTitle';
import type { PresetRecord } from '@/types';

const deferredNotice = 'Available in a later phase — presets become editable once the configuration database is connected.';

const presets: PresetRecord[] = [
  { id: 'a4', name: 'A4 (210 × 297 mm)', status: 'active', updatedAt: '2026-12-18' },
  { id: 'letter', name: 'US Letter (8.5 × 11 in)', status: 'active', updatedAt: '2026-12-18' },
  { id: '4x6', name: '4 × 6 inch Photo Paper', status: 'active', updatedAt: '2026-12-15' },
  { id: 'a5', name: 'A5 (148 × 210 mm)', status: 'disabled', updatedAt: '2026-12-01' },
];

const statusStyle: Record<PresetRecord['status'], string> = {
  active: 'bg-green-50 text-green-700 ring-1 ring-green-200',
  draft: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
  disabled: 'bg-red-50 text-red-700 ring-1 ring-red-200',
};

export default function AdminPaperPresetsPage() {
  usePageTitle('Paper Presets');
  return (
    <div>
      <PageHeader
        title="Paper Presets"
        description="Sheet sizes and margin defaults used by the Print Layout Studio and sheet exports."
        badge="8 presets planned"
      />

      <div className="card-surface overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
              <FileText className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-bold text-navy-900">Configured paper sizes</h2>
          </div>
          <button
            type="button"
            disabled
            title={deferredNotice}
            aria-label="New Preset — available in a later phase"
            className="btn-primary !px-3.5 !py-2 !text-xs cursor-not-allowed"
          >
            <Plus className="h-3.5 w-3.5" />
            New Preset
          </button>
        </div>
        <ul className="divide-y divide-slate-100">
          {presets.map((p) => (
            <li key={p.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-navy-900">{p.name}</p>
                <p className="mt-0.5 text-xs text-slate-500">Updated {p.updatedAt}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusStyle[p.status]}`}>
                  {p.status}
                </span>
                <div className="flex items-center gap-1">
                  {[
                    { Icon: Pencil, label: 'Edit preset' },
                    { Icon: Copy, label: 'Copy preset' },
                    { Icon: Trash2, label: 'Delete preset' },
                  ].map(({ Icon, label }) => (
                    <button
                      key={label}
                      type="button"
                      disabled
                      title={deferredNotice}
                      aria-label={`${label} — available in a later phase`}
                      className="cursor-not-allowed rounded-md p-2 text-slate-300"
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 space-y-4">
        <p className="flex items-center gap-2 text-xs text-slate-500">
          <Clock className="h-3.5 w-3.5 shrink-0" />
          {deferredNotice}
        </p>
        <AdminPlaceholder
          title="Editing and saving pending"
          message="Creating, editing and deleting presets requires the configuration database (Firestore), planned for a later phase. The table above shows the planned starting data."
        />
      </div>
    </div>
  );
}
