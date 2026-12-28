import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CloudUpload,
  SlidersHorizontal,
  Eye,
  Download,
  Smartphone,
  Ruler,
  Image as ImageIcon,
  ShieldCheck,
  FileCheck,
  Clock,
} from 'lucide-react';
import { services } from '@/utils/services';
import ServiceCard from '@/components/common/ServiceCard';
import { usePageTitle } from '@/hooks/usePageTitle';

const steps = [
  {
    icon: CloudUpload,
    title: 'Upload File',
    description:
      'Pick a photo, document or PDF from your device. File upload will be available when the studios launch.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Edit & Customize',
    description:
      'Planned editing capability: crop, resize, straighten and arrange with guided, print-accurate tools.',
  },
  {
    icon: Eye,
    title: 'Preview',
    description:
      'A planned feature: check the exact physical print size on a real-scale preview before you commit.',
  },
  {
    icon: Download,
    title: 'Download & Print',
    description:
      'Planned print-ready export: download a high-resolution file and print at home or a shop.',
  },
];

const features = [
  {
    icon: Smartphone,
    title: 'Mobile Friendly',
    description:
      'The website is designed to be responsive across phones, tablets and desktops. Individual studio interfaces will be tested as they are developed.',
    planned: false,
  },
  {
    icon: Ruler,
    title: 'Print Size Accuracy',
    description: 'Millimetre-precise dimensions so your prints come out at exactly the right size.',
    planned: true,
  },
  {
    icon: ImageIcon,
    title: 'High Resolution Export',
    description: 'Export at 300 DPI or higher for crisp, professional-quality printing.',
    planned: true,
  },
  {
    icon: ShieldCheck,
    title: 'Privacy Focused',
    description:
      'Future tools are designed to process personal documents locally in the browser wherever technically possible.',
    planned: true,
  },
  {
    icon: FileCheck,
    title: 'Easy Document Processing',
    description: 'Scan, clean up and combine documents into ready-to-print PDFs in minutes.',
    planned: true,
  },
];

export default function HomePage() {
  usePageTitle('Everything You Need to Print');
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-950">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgb(255 255 255) 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
          <div className="max-w-3xl animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-sky-accent">
              Your future photo and document printing workspace
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.15] text-white sm:text-5xl lg:text-6xl">
              Everything You Need to Print.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-navy-100 sm:text-lg">
              Smart Print Studio is being developed as an all-in-one workspace for preparing PVC
              cards, passport photos, documents and print-ready layouts. The studios are currently
              under development.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/services" className="btn-accent !px-6 !py-3 !text-base">
                Explore Planned Studios
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/services"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/25 bg-white/5 px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-white/10"
              >
                Explore Services
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Service categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold text-navy-900 sm:text-3xl">Main Service Categories</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Six focused studios covering every part of print preparation — from ID cards to full
            print sheets.
          </p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <ServiceCard key={service.id} service={service} />
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold text-navy-900 sm:text-3xl">How It Works</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              A planned four-step workflow that future studios will support, from file selection
              to print-ready output.
            </p>
          </div>
          <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <li key={step.title} className="relative flex flex-col items-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-50 text-navy-700">
                  <step.icon className="h-6 w-6" strokeWidth={1.8} />
                </div>
                <span className="mt-4 text-xs font-bold uppercase tracking-widest text-sky-700">
                  Step {i + 1}
                </span>
                <h3 className="mt-1 text-base font-bold text-navy-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.description}</p>
                <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700 ring-1 ring-amber-200">
                  <Clock className="h-3 w-3" />
                  Coming Soon
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold text-navy-900 sm:text-3xl">Why Smart Print Studio</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Built for people who need their prints to come out right the first time. Tools marked
            “planned” arrive with upcoming phases.
          </p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {features.map((f) => (
            <div key={f.title} className="card-surface p-5 text-center transition-shadow hover:shadow-card-hover">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-sky-accent/10 text-sky-700">
                <f.icon className="h-5 w-5" strokeWidth={1.9} />
              </span>
              <h3 className="mt-4 text-sm font-bold text-navy-900">{f.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{f.description}</p>
              {f.planned && (
                <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700 ring-1 ring-amber-200">
                  <Clock className="h-3 w-3" />
                  Planned
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-navy-800">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center gap-6 text-center">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">
              Explore What's Coming to Smart Print Studio
            </h2>
            <p className="max-w-xl text-sm text-navy-100 sm:text-base">
              Explore the upcoming studios. No public account or sign-up will be required to use
              the future tools.
            </p>
            <Link to="/services" className="btn-accent !px-6 !py-3">
              Explore Services
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
