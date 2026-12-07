/**
 * Invoices waiting at each source. "Sync now" on Admin › Invoice sources pulls the next one,
 * and the agents run the four checks on it live.
 */
import type { InvoiceSpec } from './invoices';
import { VESSELS } from './names';

type Incoming = Omit<InvoiceSpec, 'recv' | 'status'>;

export const INCOMING: Record<string, Incoming[]> = {
  edi: [
    { no: 'LGT-26-5540', sup: 'SUP-01', po: '4500012111', src: 'EDI', vessel: VESSELS.harborCrest, voyage: 'HC120W', port: 'Singapore',
      lines: [['Discharge / load (20ft)', 310, 'move', 82], ['Discharge / load (40ft)', 205, 'move', 118]] },
    { no: 'STS-2612-0511', sup: 'SUP-H1', po: '4500012871', src: 'EDI', vessel: VESSELS.pacificMeridian, voyage: '0143E', port: 'Singapore',
      lines: [["20' container handling", 380, 'move', 92], ["40' container handling", 455, 'move', 138]] },
  ],
  email: [
    { no: 'GCS-26-0921', sup: 'SUP-03', po: '4500012113', src: 'Email', vessel: VESSELS.coralStrait, voyage: 'CS035W', port: 'Jebel Ali',
      lines: [['Agency fee per call', 1, 'call', 1525], ['Documentation', 1, 'call', 160]],
      checks: { 'k-rates': ['fail', 'Agency fee billed at USD 1,525.00; the contract rate is USD 1,450.00 and no temporary approval is active.', undefined, { pct: (75 / 1450) * 100, amount: 75, base: 1450 }] },
      suggest: { action: 'send_back', rationale: 'Ask Gulf Crescent to reissue at the contract rate of USD 1,450.00.' } },
    { no: 'KPS-26-0341', sup: 'SUP-08', po: '4500012118', src: 'Email', vessel: VESSELS.equatorDawn, voyage: 'ED014E', port: 'Mombasa',
      lines: [['Agency fee per call', 1, 'call', 1250], ['Customs documentation', 1, 'call', 210]] },
  ],
  sharepoint: [
    { no: 'SMF-26-7760', sup: 'SUP-04', po: '4500012120', src: 'SharePoint', vessel: VESSELS.jadeHorizon, voyage: 'JH092E', port: 'Singapore',
      lines: [['MGO (Platts + premium)', 55, 'MT', 784], ['Barge delivery', 1, 'delivery', 950]] },
  ],
};
