import type { Connector } from '../types';

export const invoiceConnectors: Connector[] = [
  { id: 'edi', name: 'EDI', kind: 'invoice', status: 'connected', lastSync: '2026-12-07T09:42:00', received: 12, description: 'EDIFACT INVOIC from terminals and depots' },
  { id: 'email', name: 'Email inbox', kind: 'invoice', status: 'connected', lastSync: '2026-12-07T09:38:00', received: 9, description: 'ap-invoices@ shared mailbox' },
  { id: 'sharepoint', name: 'SharePoint', kind: 'invoice', status: 'syncing', lastSync: '2026-12-07T09:15:00', received: 3, description: 'Bunker & agency document library' },
  { id: 'manual', name: 'Manual upload', kind: 'invoice', status: 'manual', lastSync: '2026-12-05T11:00:00', received: 1, description: 'Exception route; reason and proof required' },
];

export const contractConnectors: Connector[] = [
  { id: 'c-email', name: 'Email', kind: 'contract', status: 'connected', lastSync: '2026-12-07T08:00:00', received: 2, description: 'Rate approvals and side letters' },
  { id: 'c-sharepoint', name: 'SharePoint', kind: 'contract', status: 'connected', lastSync: '2026-12-07T07:30:00', received: 2, description: 'Legal contract library' },
  { id: 'c-ariba', name: 'SAP Ariba', kind: 'contract', status: 'connected', lastSync: '2026-12-07T06:00:00', received: 2, description: 'Sourcing contracts' },
  { id: 'c-oracle', name: 'Oracle', kind: 'contract', status: 'error', lastSync: '2026-12-06T22:10:00', received: 2, description: 'Procurement contracts (token expired)' },
  { id: 'c-icertis', name: 'Icertis', kind: 'contract', status: 'connected', lastSync: '2026-12-07T05:45:00', received: 2, description: 'Contract lifecycle management' },
];
