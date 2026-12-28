import { useState } from 'react';
import type { FormEvent } from 'react';
import { Mail, MapPin, Send, Info, Clock } from 'lucide-react';
import PageLayout from '@/components/common/PageLayout';
import { usePageTitle } from '@/hooks/usePageTitle';

export default function ContactPage() {
  usePageTitle('Contact Us');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <PageLayout
      title="Contact Us"
      description="Questions, feedback or feature requests — we would love to hear from you."
    >
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-5">
          <div className="card-surface flex items-start gap-4 p-6">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
              <Mail className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-navy-900">Email</h2>
              <p className="mt-1 text-sm text-slate-600">support@smartprintstudio.example</p>
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500">
                <Info className="h-3 w-3" />
                Placeholder — not yet in service
              </p>
            </div>
          </div>
          <div className="card-surface flex items-start gap-4 p-6">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
              <MapPin className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-navy-900">Support hours</h2>
              <p className="mt-1 text-sm text-slate-600">Monday to Saturday, 9:00 – 18:00 (IST)</p>
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500">
                <Info className="h-3 w-3" />
                Placeholder — to be confirmed
              </p>
            </div>
          </div>
        </div>

        <div className="card-surface p-7">
          <div className="mb-6 flex items-start gap-2.5 rounded-lg bg-sky-50 p-3.5 text-xs leading-relaxed text-navy-700 ring-1 ring-sky-100">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
            <span>
              This is a demonstration form. Nothing is sent or stored — contact submission will be
              enabled in a later phase.
            </span>
          </div>
          {submitted ? (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center">
              <Clock className="h-12 w-12 text-navy-400" strokeWidth={1.6} />
              <h2 className="mt-4 text-lg font-bold text-navy-900">Submission preview</h2>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-600">
                This form is not connected to a delivery service yet, so no message was sent and
                nothing you typed was stored. Contact submission will be enabled in a later phase.
              </p>
              <button type="button" className="btn-secondary mt-6" onClick={() => setSubmitted(false)}>
                Back to the form
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-navy-900">
                  Name
                </label>
                <input id="name" name="name" type="text" required className="input-field" placeholder="Your name" />
              </div>
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-navy-900">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  className="input-field"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label htmlFor="message" className="mb-1.5 block text-sm font-medium text-navy-900">
                  Message
                </label>
                <textarea
                  id="message"
                  name="message"
                  required
                  rows={5}
                  className="input-field resize-y"
                  placeholder="How can we help?"
                />
              </div>
              <button type="submit" className="btn-primary w-full sm:w-auto">
                <Send className="h-4 w-4" />
                Send Message (preview only)
              </button>
            </form>
          )}
        </div>
      </div>
    </PageLayout>
  );
}
