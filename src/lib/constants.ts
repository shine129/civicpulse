import {
  Car,
  Construction,
  Droplets,
  Landmark,
  Lightbulb,
  Sparkles,
  Trash2,
  Trees,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import type { IssueCategory, IssueStatus, Role } from './types';

export const SITE = {
  name: 'CivicPulse',
  tagline: 'Your Voice. Your City. Your Change.',
  email: 'hello@civicpulse.app',
  city: 'Municipal Corporation',
};

export interface CategoryMeta {
  value: IssueCategory;
  label: string;
  short: string;
  description: string;
  icon: LucideIcon;
  tint: string;
  ring: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    value: 'roads',
    label: 'Roads & Potholes',
    short: 'Roads',
    description: 'Potholes, broken footpaths, damaged roads',
    icon: Construction,
    tint: 'bg-amber-50 text-amber-700',
    ring: 'ring-amber-100',
  },
  {
    value: 'garbage',
    label: 'Garbage Collection',
    short: 'Garbage',
    description: 'Uncollected waste, overflowing bins, dumping',
    icon: Trash2,
    tint: 'bg-emerald-50 text-emerald-700',
    ring: 'ring-emerald-100',
  },
  {
    value: 'water',
    label: 'Water Supply',
    short: 'Water',
    description: 'No supply, leaks, contaminated water',
    icon: Droplets,
    tint: 'bg-sky-50 text-sky-700',
    ring: 'ring-sky-100',
  },
  {
    value: 'streetlights',
    label: 'Streetlights',
    short: 'Streetlights',
    description: 'Dark streets, broken or flickering lamps',
    icon: Lightbulb,
    tint: 'bg-yellow-50 text-yellow-700',
    ring: 'ring-yellow-100',
  },
  {
    value: 'drainage',
    label: 'Drainage & Sewage',
    short: 'Drainage',
    description: 'Blocked drains, overflow, sewage leaks',
    icon: Waves,
    tint: 'bg-cyan-50 text-cyan-700',
    ring: 'ring-cyan-100',
  },
  {
    value: 'sanitation',
    label: 'Public Sanitation',
    short: 'Sanitation',
    description: 'Public toilets, cleaning, hygiene hazards',
    icon: Sparkles,
    tint: 'bg-teal-50 text-teal-700',
    ring: 'ring-teal-100',
  },
  {
    value: 'traffic',
    label: 'Traffic Infrastructure',
    short: 'Traffic',
    description: 'Signals, signage, unsafe junctions',
    icon: Car,
    tint: 'bg-violet-50 text-violet-700',
    ring: 'ring-violet-100',
  },
  {
    value: 'parks',
    label: 'Parks & Facilities',
    short: 'Parks',
    description: 'Playgrounds, gardens, community facilities',
    icon: Trees,
    tint: 'bg-lime-50 text-lime-700',
    ring: 'ring-lime-100',
  },
];

const FALLBACK_CATEGORY: CategoryMeta = {
  value: 'roads',
  label: 'General Civic Issue',
  short: 'General',
  description: 'Other civic infrastructure problems',
  icon: Landmark,
  tint: 'bg-slate-100 text-slate-700',
  ring: 'ring-slate-200',
};

export function getCategory(value: string | null | undefined): CategoryMeta {
  return CATEGORIES.find((category) => category.value === value) ?? FALLBACK_CATEGORY;
}

export const STATUS_FLOW: IssueStatus[] = [
  'reported',
  'under_review',
  'verified',
  'assigned',
  'in_progress',
  'resolved',
];

export interface StatusMeta {
  label: string;
  badge: string;
  dot: string;
  description: string;
}

export const STATUS_META: Record<IssueStatus, StatusMeta> = {
  reported: {
    label: 'Reported',
    badge: 'bg-slate-100 text-slate-700 ring-slate-200',
    dot: 'bg-slate-400',
    description: 'Waiting for a municipal officer to review the report.',
  },
  under_review: {
    label: 'Under Review',
    badge: 'bg-amber-50 text-amber-700 ring-amber-200',
    dot: 'bg-amber-500',
    description: 'An officer is checking the complaint details.',
  },
  verified: {
    label: 'Verified',
    badge: 'bg-sky-50 text-sky-700 ring-sky-200',
    dot: 'bg-sky-500',
    description: 'The problem was confirmed at the reported location.',
  },
  assigned: {
    label: 'Assigned',
    badge: 'bg-violet-50 text-violet-700 ring-violet-200',
    dot: 'bg-violet-500',
    description: 'Handed over to the responsible department.',
  },
  in_progress: {
    label: 'In Progress',
    badge: 'bg-brand-50 text-brand-700 ring-brand-200',
    dot: 'bg-brand-600',
    description: 'Department staff are working on a fix.',
  },
  resolved: {
    label: 'Resolved',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    dot: 'bg-emerald-500',
    description: 'The issue has been fixed and closed.',
  },
};

export const ROLE_LABEL: Record<Role, string> = {
  citizen: 'Citizen',
  staff: 'Department Staff',
  admin: 'Administrator',
  super_admin: 'Super Admin',
};

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'updated', label: 'Recently updated' },
] as const;

export type SortValue = (typeof SORT_OPTIONS)[number]['value'];

export const DEMO_ACCOUNT_HINT =
  'Demo accounts and seeded reports are clearly labelled. Never use a real government email for the demo administrator.';
