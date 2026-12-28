export interface Service {
  id: string;
  title: string;
  description: string;
  longDescription: string;
  icon: string;
  path: string;
  status: 'available' | 'coming-soon';
  features: string[];
}

export interface NavItem {
  label: string;
  path: string;
}

export interface PresetRecord {
  id: string;
  name: string;
  status: 'active' | 'draft' | 'disabled';
  updatedAt: string;
}

export interface ModuleRecord {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
}
