import type { Supplier } from '../types';
import { SUPPLIER_NAMES } from './names';

// Background suppliers. Hero suppliers are in heroes.ts.
export const backgroundSuppliers: Supplier[] = [
  { id: 'SUP-01', name: SUPPLIER_NAMES['SUP-01'], type: 'terminal', country: 'Singapore', port: 'Singapore', taxId: 'SG-GST-201734512K', bankAccount: 'DBS ••••9264', history12m: { count: 70, avgAmount: 82000 }, emailDomain: 'liongate-ct.example', phone: '+65 6100 2001', address: '2 Pasir Panjang Road, Singapore' },
  { id: 'SUP-02', name: SUPPLIER_NAMES['SUP-02'], type: 'terminal', country: 'Malaysia', port: 'Port Klang', taxId: 'MY-SST-B16-1808-32000114', bankAccount: 'Maybank ••••9265', history12m: { count: 66, avgAmount: 58000 }, emailDomain: 'klangbay.example', phone: '+60 3 3100 2002', address: 'North Port, Port Klang, Selangor' },
  { id: 'SUP-03', name: SUPPLIER_NAMES['SUP-03'], type: 'port-agent', country: 'UAE', port: 'Jebel Ali', taxId: 'AE-TRN-100245678900003', bankAccount: 'Emirates NBD ••••9266', history12m: { count: 28, avgAmount: 1700 }, emailDomain: 'gulfcrescent.example', phone: '+971 4 800 2003', address: 'Jebel Ali Free Zone, Dubai' },
  { id: 'SUP-04', name: SUPPLIER_NAMES['SUP-04'], type: 'bunker', country: 'Singapore', port: 'Singapore', taxId: 'SG-GST-199902211M', bankAccount: 'DBS ••••9267', history12m: { count: 20, avgAmount: 420000 }, emailDomain: 'straitsfuels.example', phone: '+65 6100 2004', address: '30 Jurong Port Road, Singapore' },
  { id: 'SUP-05', name: SUPPLIER_NAMES['SUP-05'], type: 'haulier', country: 'Kenya', port: 'Mombasa', taxId: 'KE-PIN-P051234567Q', bankAccount: 'KCB ••••9268', history12m: { count: 44, avgAmount: 26000 }, emailDomain: 'coastlinehaulage.example', phone: '+254 41 200 2005', address: 'Changamwe, Mombasa' },
  { id: 'SUP-06', name: SUPPLIER_NAMES['SUP-06'], type: 'depot', country: 'China', port: 'Qingdao', taxId: 'CN-USCC-91370200MA3C1234X', bankAccount: 'Bank of China ••••9269', history12m: { count: 33, avgAmount: 7400 }, emailDomain: 'yellowseadepot.example', phone: '+86 532 8000 2006', address: 'Huangdao District, Qingdao' },
  { id: 'SUP-07', name: SUPPLIER_NAMES['SUP-07'], type: 'feeder', country: 'Malaysia', port: 'Port Klang', taxId: 'MY-SST-B16-1902-32000987', bankAccount: 'Maybank ••••9270', history12m: { count: 30, avgAmount: 41000 }, emailDomain: 'malaccafeeder.example', phone: '+60 3 3100 2007', address: 'Westport, Port Klang, Selangor' },
  { id: 'SUP-08', name: SUPPLIER_NAMES['SUP-08'], type: 'port-agent', country: 'Kenya', port: 'Mombasa', taxId: 'KE-PIN-P051987654R', bankAccount: 'KCB ••••9271', history12m: { count: 26, avgAmount: 1500 }, emailDomain: 'kilindini-ps.example', phone: '+254 41 200 2008', address: 'Kilindini Road, Mombasa' },
];

export const supplierTypeLabel: Record<Supplier['type'], string> = {
  terminal: 'Terminal operator',
  'port-agent': 'Port agent',
  bunker: 'Bunker supplier',
  haulier: 'Haulier',
  depot: 'Container depot',
  feeder: 'Feeder operator',
};
