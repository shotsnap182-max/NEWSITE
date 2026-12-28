import {
  CreditCard,
  UserSquare,
  ScanLine,
  ImagePlus,
  FileText,
  LayoutGrid,
  type LucideIcon,
} from 'lucide-react';

const serviceIcons: Record<string, LucideIcon> = {
  CreditCard,
  UserSquare,
  ScanLine,
  ImagePlus,
  FileText,
  LayoutGrid,
};

export function getServiceIcon(name: string): LucideIcon {
  return serviceIcons[name] ?? FileText;
}
