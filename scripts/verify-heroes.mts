import { stageOutcome, CHECK_STAGES } from '../src/data/checks';
import { heroFirst, poBalance } from '../src/store/selectors';
import { useStore, RERUN_STAGE_MS } from '../src/store/useStore';
const s = () => useStore.getState();
let fails = 0;
const eq = (label: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}: ${JSON.stringify(got)}${ok ? '' : ` (want ${JSON.stringify(want)})`}`);
};
const inv = (no: string) => s().invoices.find((i) => i.invoiceNo === no)!;
const outcomes = (no: string) => CHECK_STAGES.map((st) => stageOutcome(inv(no).checks[st]));
const grn = (no: string) => s().goodsReceipts.find((g) => g.id === inv(no).grnIds[0])!;

eq('H1 total', inv('STS-2611-0482').amount, 109020);
eq('H1 lines', inv('STS-2611-0482').lines.map((l) => l.amount), [38640, 70380]);
eq('H1 outcomes', outcomes('STS-2611-0482'), ['pass', 'pass', 'pass', 'pass']);
eq('H1 status/cleared', [inv('STS-2611-0482').status, inv('STS-2611-0482').clearedBy], ['payment_queue', 'agents']);
eq('H1 receipt type', grn('STS-2611-0482').docType, 'Terminal Departure Report');

eq('H2 total', inv('KMA-11-2290').amount, 8500);
eq('H2 outcomes', outcomes('KMA-11-2290'), ['fail', 'not_run', 'not_run', 'not_run']);
eq('H2 failing field', inv('KMA-11-2290').checks.completeness.filter((c) => c.result === 'fail').map((c) => c.label), ['Voyage number']);

eq('H3 total', inv('GIH-26-7715').amount, 37200);
eq('H3 invoice date', inv('GIH-26-7715').invoiceDate, '2026-11-24');
eq('H3 outcomes', outcomes('GIH-26-7715'), ['pass', 'review', 'pass', 'pass']);
eq('H3 evidence', inv('GIH-26-7715').checks.contract.find((c) => c.id === 'k-rates')!.evidence, [{ kind: 'approval_email', id: 'TRA-GIH-01', label: 'Approval email' }]);
eq('H3 expected/variance', [120 * 285, 37200 - 120 * 285], [34200, 3000]);

eq('H4 total', inv('BBF-2026-1184').amount, 58500);
eq('H4 outcomes', outcomes('BBF-2026-1184'), ['pass', 'fail', 'pass', 'pass']);
eq('H4 correct total', Math.round(300 * 180 * 0.97 * 100) / 100, 52380);
eq('H4 overbilled', inv('BBF-2026-1184').overbilledAmount, 58500 - 52380);
eq('H4 receipt type', grn('BBF-2026-1184').docType, 'Feeder Loading Report');

const h5 = inv('EAC-MR-3391');
const po5 = s().purchaseOrders.find((p) => p.id === h5.poId)!;
eq('H5 total', h5.amount, 31400);
eq('H5 outcomes', outcomes('EAC-MR-3391'), ['pass', 'pass', 'fail', 'pass']);
eq('H5 vessel/voyage na', h5.checks.completeness.filter((c) => c.result === 'na').map((c) => c.label), ['Vessel name', 'Voyage number']);
eq('H5 PO after invoice', po5.consumedValue + h5.amount, 509600);
eq('H5 over by', -poBalance(po5, h5).remainingAfter, 9600);
eq('H5 status + case', [h5.status, s().cases.find((c) => c.invoiceId === h5.id)?.id], ['escalated', 'CASE-501']);
eq('H5 receipt type', grn('EAC-MR-3391').docType, 'Depot Repair Completion');

eq('H6 total', inv('SOA-QD-0917').amount, 46800);
eq('H6 outcomes', outcomes('SOA-QD-0917'), ['pass', 'pass', 'pass', 'fail']);
eq('H6 flagged checks', inv('SOA-QD-0917').checks.pattern.filter((c) => c.result !== 'pass').map((c) => c.id), ['p-amount', 'p-sender', 'p-timing']);
eq('H6 received', inv('SOA-QD-0917').receivedAt.slice(0, 10), '2026-11-09');
eq('H6 same-supplier similar', s().cases.find((c) => c.id === 'CASE-502')!.similarCases.filter((x) => x.scope === 'same').length, 0);

const h7 = inv('LCM-BK-5528');
eq('H7 total', h7.amount, 765000);
eq('H7 outcomes', outcomes('LCM-BK-5528'), ['pass', 'pass', 'fail', 'pass']);
eq('H7 BDN qty / value', [grn('LCM-BK-5528').lines[0].qty, grn('LCM-BK-5528').lines[0].qty * 612], [1214, 742968]);
eq('H7 overbilled', h7.overbilledAmount, 22032);
eq('H7 receipt type', grn('LCM-BK-5528').docType, 'Bunker Delivery Note');

eq('Overbilling KPI', s().invoices.reduce((a, i) => a + (i.overbilledAmount ?? 0), 0), 28152);
const top = (st: string) => s().invoices.filter((i) => i.status === st).sort(heroFirst).slice(0, 4).map((i) => i.invoiceNo);
eq('Needs action pinned', top('needs_action'), ['KMA-11-2290', 'GIH-26-7715', 'BBF-2026-1184', 'LCM-BK-5528']);
eq('Escalated pinned', top('escalated').slice(0, 2), ['EAC-MR-3391', 'SOA-QD-0917']);
eq('Payment pinned', top('payment_queue')[0], 'STS-2611-0482');
eq('Total invoices', s().invoices.length, 32);

// H2: enter voyage 0098E and override; stages 2-4 run and pass.
s().overrideAndContinue('inv-kma-11-2290', '', { voyage: '0098E' });
eq('H2 override w/o comment blocked', inv('KMA-11-2290').status, 'needs_action');
s().overrideAndContinue('inv-kma-11-2290', 'Voyage confirmed from Statement of Facts', { voyage: '0098E' });
eq('H2 processing + voyage', [inv('KMA-11-2290').status, inv('KMA-11-2290').voyage, outcomes('KMA-11-2290')[0]], ['processing', '0098E', 'pass']);
await new Promise((r) => setTimeout(r, RERUN_STAGE_MS * 3 + 200));
eq('H2 after re-run', [inv('KMA-11-2290').status, inv('KMA-11-2290').clearedBy, outcomes('KMA-11-2290')], ['payment_queue', 'analyst', ['pass', 'pass', 'pass', 'pass']]);

console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
process.exit(fails ? 1 : 0);
