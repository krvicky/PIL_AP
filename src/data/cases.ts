import type { Case } from '../types';

export const backgroundCases: Case[] = [
  {
    id: 'CASE-301', invoiceId: 'inv-gcs-26-0912', category: 'Rate variance',
    headline: 'Agency fee billed at expired temporary rate (USD 1,600 vs 1,450)',
    escalatedBy: 'Priya Nair (AP Analyst)', escalatedAt: '2026-12-02T16:05:00', priority: 'normal',
    thread: [{
      id: 'MSG-301-1', at: '2026-12-02T16:05:00', by: 'Priya Nair', role: 'analyst',
      text: 'Usual case for this supplier: Gulf Crescent billed the expired peak rate again. Please review the rate variance and confirm we reject and ask for USD 1,450.00.',
    }],
    narrative: [
      'Gulf Crescent billed the Jebel Ali call for MV Jade Horizon (JH091W) at USD 1,600.',
      'The contract rate is USD 1,450. A temporary USD 1,600 rate was approved by email for Aug–Oct 2026 only.',
      'No extension was found in email, SharePoint or the contract system. Overbilling: USD 150.',
    ],
    similarCases: [
      { id: 'SC-1', scope: 'same', supplierName: 'Gulf Crescent Shipping Agency', invoiceNo: 'GCS-26-0611', summary: 'Billed peak fee 2 weeks before approval started.', resolution: 'Credit note received for USD 150.', resolvedOn: '2026-08-12' },
      { id: 'SC-2', scope: 'other', supplierName: 'Kilindini Port Services', invoiceNo: 'KPS-26-0201', summary: 'Congestion fee billed after the approval window.', resolution: 'Rejected; supplier re-invoiced at contract rate.', resolvedOn: '2026-06-03' },
    ],
    recommendation: { action: 'reject', rationale: 'The approval window has closed and no extension exists. Ask for a revised invoice at USD 1,450.' },
  },
  {
    id: 'CASE-302', invoiceId: 'inv-smf-26-7745', category: 'PO exhausted',
    headline: 'Bunker invoice exceeds remaining PO balance by USD 31,750',
    escalatedBy: 'Matching agent', escalatedAt: '2026-12-03T17:10:00', priority: 'normal', thread: [],
    narrative: [
      '900 MT VLSFO delivered to MV Orient Lumen (OL208W) in Singapore; the bunker delivery note confirms the quantity.',
      'Rates match the contract. The invoice is USD 551,750, but only USD 520,000 is left on 4500012114.',
      'At current burn the H2 bunker PO was forecast to run out in mid-December.',
    ],
    similarCases: [
      { id: 'SC-3', scope: 'same', supplierName: 'Straits Marine Fuels Pte Ltd', invoiceNo: 'SMF-26-4410', summary: 'H1 bunker PO exceeded by USD 18,200.', resolution: 'Approved after PO top-up by procurement.', resolvedOn: '2026-06-24' },
      { id: 'SC-4', scope: 'other', supplierName: 'Klang Bay Terminals Sdn Bhd', invoiceNo: 'KBT-26-2207', summary: 'Terminal PO exhausted in peak month.', resolution: 'Approved; PO extended by 10%.', resolvedOn: '2026-09-30' },
    ],
    recommendation: { action: 'approve', rationale: 'Delivery is confirmed and rates are correct. Approve and raise a PO top-up of at least USD 32k.' },
  },
  {
    id: 'CASE-303', invoiceId: 'inv-ysd-26-2210', category: 'Possible duplicate',
    headline: 'Same amount, PO and voyage as an invoice paid on 18 Nov',
    escalatedBy: 'Pattern agent', escalatedAt: '2026-12-01T03:00:00', priority: 'normal', thread: [],
    narrative: [
      'Yellow Sea Container Depot sent YSD-26-2210 for voyage OL207E: 240 lifts and 60 washes, USD 7,800.',
      'YSD-26-2201 for the same voyage, quantities and amount was paid on 18 Nov.',
      'Only the invoice number differs. The depot gate log shows one set of moves.',
    ],
    similarCases: [
      { id: 'SC-5', scope: 'same', supplierName: 'Yellow Sea Container Depot', invoiceNo: 'YSD-26-1022', summary: 'Re-sent invoice with new number after system migration.', resolution: 'Rejected as duplicate.', resolvedOn: '2026-04-09' },
      { id: 'SC-6', scope: 'other', supplierName: 'Coastline Haulage Ltd', invoiceNo: 'CHL-26-0190', summary: 'Same trips billed twice via email and EDI.', resolution: 'Rejected; one copy paid.', resolvedOn: '2026-05-17' },
    ],
    recommendation: { action: 'reject', rationale: 'Matches a paid invoice line for line. Reject as duplicate and notify the depot.' },
  },
];
