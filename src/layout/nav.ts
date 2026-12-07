import { FileStack, FileText, Inbox, LayoutDashboard, ListChecks, Package, ShieldAlert, Wallet, type LucideIcon } from 'lucide-react';
import type { Persona } from '../types';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export const PERSONAS: Record<Persona, { label: string; home: string; blurb: string; nav: NavItem[] }> = {
  analyst: {
    label: 'AP Analyst',
    home: '/analyst/queue?tab=needs_action',
    blurb: 'Clear the invoices the agents flag, with their findings and drafts ready.',
    nav: [
      { to: '/analyst/queue', label: 'Invoice queue', icon: Inbox },
    ],
  },
  manager: {
    label: 'AP Manager',
    home: '/manager/exceptions',
    blurb: 'Decide escalated cases and track spend, contracts and POs.',
    nav: [
      { to: '/manager/exceptions', label: 'Exceptions', icon: ShieldAlert },
      { to: '/manager/payables', label: 'Payables queue', icon: Wallet },
      { to: '/manager/insights', label: 'Insights', icon: LayoutDashboard },
    ],
  },
  admin: {
    label: 'Admin',
    home: '/admin/sources',
    blurb: 'Connect invoice and contract sources, set check rules, and manage POs and receipts.',
    nav: [
      { to: '/admin/sources', label: 'Invoice sources', icon: FileStack },
      { to: '/admin/contracts', label: 'Contracts', icon: FileText },
      { to: '/admin/po-grn', label: 'POs & receipts', icon: Package },
      { to: '/admin/rules', label: 'Check rules', icon: ListChecks },
    ],
  },
};

export const personaFromPath = (path: string): Persona =>
  path.startsWith('/manager') ? 'manager' : path.startsWith('/admin') ? 'admin' : 'analyst';
