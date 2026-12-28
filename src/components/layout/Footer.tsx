import { Link } from 'react-router-dom';
import { Logo } from './Header';
import type { NavItem } from '@/types';

const footerNav: NavItem[] = [
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/contact' },
  { label: 'Privacy Policy', path: '/privacy' },
  { label: 'Terms & Conditions', path: '/terms' },
];

const servicesNav: NavItem[] = [
  { label: 'PVC Card Studio', path: '/pvc-studio' },
  { label: 'Passport Photo Studio', path: '/passport-photo' },
  { label: 'Document Scanner', path: '/document-scanner' },
  { label: 'Photo Editing Studio', path: '/photo-editor' },
  { label: 'PDF Tools', path: '/pdf-tools' },
  { label: 'Print Layout Studio', path: '/print-layout' },
];

export default function Footer() {
  return (
    <footer className="border-t border-navy-900/10 bg-navy-950 text-navy-100">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <Logo inverted />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-navy-200">
              Smart Print Studio is being developed as a browser-based workspace for future photo,
              PVC card, document and PDF preparation tools. All six studios are currently under
              development.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-sky-accent">Services</h3>
            <ul className="mt-4 space-y-2.5">
              {servicesNav.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className="text-sm text-navy-100 transition-colors hover:text-white hover:underline"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-sky-accent">Company</h3>
            <ul className="mt-4 space-y-2.5">
              {footerNav.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className="text-sm text-navy-100 transition-colors hover:text-white hover:underline"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6">
          <p className="text-center text-xs text-navy-300">
            © {new Date().getFullYear()} Smart Print Studio. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
