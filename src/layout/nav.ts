import { ArrowUpRight, FileStack, FileText, Inbox, LayoutDashboard, ListChecks, Package, PauseCircle, ShieldAlert, Wallet, type LucideIcon } from 'lucide-react';
import type { QueueTab } from '../store/selectors';
import type { Persona } from '../types';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Shows a live count badge for this queue. */
  count?: QueueTab;
}

export const PERSONAS: Record<Persona, { label: string; home: string; blurb: string; nav: NavItem[] }> = {
  analyst: {
    label: 'AP Analyst',
    home: '/analyst/queue',
    blurb: 'Clear the invoices the agents flag, with their findings and drafts ready.',
    nav: [
      { to: '/analyst/queue', label: 'Invoice queue', icon: Inbox, count: 'needs_action' },
      { to: '/analyst/on-hold', label: 'On hold', icon: PauseCircle, count: 'on_hold' },
      { to: '/analyst/payables', label: 'Payables queue', icon: Wallet, count: 'payables_queue' },
      { to: '/analyst/escalated', label: 'Escalated to manager', icon: ArrowUpRight, count: 'escalated' },
    ],
  },
  manager: {
    label: 'AP Manager',
    home: '/manager/exceptions',
    blurb: 'Decide escalated cases and track spend, contracts and POs.',
    nav: [
      { to: '/manager/exceptions', label: 'Exceptions', icon: ShieldAlert, count: 'escalated' },
      { to: '/manager/payables', label: 'Payables queue', icon: Wallet, count: 'payables_queue' },
      { to: '/manager/insights', label: 'Insights', icon: LayoutDashboard },
    ],
  },
  admin: {
    label: 'Admin',
    home: '/admin/sources',
    blurb: 'Connect invoice and contract sources, configure the validation engine, and manage POs and receipts.',
    nav: [
      { to: '/admin/sources', label: 'Invoice sources', icon: FileStack },
      { to: '/admin/contracts', label: 'Contracts', icon: FileText },
      { to: '/admin/po-grn', label: 'POs & receipts', icon: Package },
      { to: '/admin/validation-engine', label: 'Validation engine', icon: ListChecks },
    ],
  },
};

export const personaFromPath = (path: string): Persona =>
  path.startsWith('/manager') ? 'manager' : path.startsWith('/admin') ? 'admin' : 'analyst';
