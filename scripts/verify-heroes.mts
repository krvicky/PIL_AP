import { stageOutcome, CHECK_STAGES } from '../src/data/checks';
import { heroFirst, poBalance } from '../src/store/selectors';
import { useStore, STAGE_MS } from '../src/store/useStore';
import { discountWatch, monthStats, poForecast } from '../src/store/insights';
import { agentVerdict } from '../src/data/verdicts';
import { invoiceTrail, trailCsv, trailSummary } from '../src/store/trail';
import { DEFAULT_ENGINE, responseFor, simulatePlacement } from '../src/data/engine';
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
eq('H1 status/cleared', [inv('STS-2611-0482').status, inv('STS-2611-0482').clearedBy], ['payables_queue', 'agents']);
eq('H1 receipt type', grn('STS-2611-0482').docType, 'Terminal Departure Report');

eq('H2 total', inv('KMA-11-2290').amount, 8500);
eq('H2 outcomes', outcomes('KMA-11-2290'), ['fail', 'not_run', 'not_run', 'not_run']);
eq('H2 failing field', inv('KMA-11-2290').checks.completeness.filter((c) => c.result === 'fail').map((c) => c.label), ['Voyage number']);

eq('H3 total', inv('GIH-26-7715').amount, 37200);
eq('H3 invoice date', inv('GIH-26-7715').invoiceDate, '2026-11-24');
eq('H3 outcomes', outcomes('GIH-26-7715'), ['pass', 'review', 'pass', 'pass']);
eq('H3 evidence', inv('GIH-26-7715').checks.contract.find((c) => c.id === 'k-approvals')!.evidence, [{ kind: 'approval_email', id: 'TRA-GIH-01', label: 'Approval email' }]);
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
eq('H6 invoice/received', [inv('SOA-QD-0917').invoiceDate, inv('SOA-QD-0917').receivedAt.slice(0, 10)], ['2026-12-09', '2026-12-09']);
eq('Contract refs', ['STS-2611-0482','KMA-11-2290','GIH-26-7715','BBF-2026-1184','EAC-MR-3391','SOA-QD-0917','LCM-BK-5528'].map((n) => inv(n).contractId), ['CT-STS-2025-01','CT-KMA-2026-03','CT-GIH-2026-02','CT-BBF-2025-04','CT-EAC-2026-01','CT-SOA-2026-05','CT-LCM-2026-02']);
eq('Invoice dates', ['STS-2611-0482','KMA-11-2290','GIH-26-7715','BBF-2026-1184','EAC-MR-3391','LCM-BK-5528'].map((n) => inv(n).invoiceDate), ['2026-11-18','2026-11-20','2026-11-24','2026-11-26','2026-11-27','2026-11-30']);
eq('H6 same-supplier similar', s().cases.find((c) => c.id === 'CASE-502')!.similarCases.filter((x) => x.scope === 'same').length, 0);

const h7 = inv('LCM-BK-5528');
eq('H7 total', h7.amount, 765000);
eq('H7 outcomes', outcomes('LCM-BK-5528'), ['pass', 'pass', 'fail', 'pass']);
eq('H7 BDN qty / value', [grn('LCM-BK-5528').lines[0].qty, grn('LCM-BK-5528').lines[0].qty * 612], [1214, 742968]);
eq('H7 overbilled', h7.overbilledAmount, 22032);
eq('H7 receipt type', grn('LCM-BK-5528').docType, 'Bunker Delivery Note');

eq('Overbilling on current invoices (H4 + H7)', s().invoices.filter((i) => !i.historical).reduce((a, i) => a + (i.overbilledAmount ?? 0), 0), 28152);
const top = (st: string) => s().invoices.filter((i) => i.status === st).sort(heroFirst).slice(0, 4).map((i) => i.invoiceNo);
eq('Needs action pinned', top('needs_action'), ['KMA-11-2290', 'GIH-26-7715', 'BBF-2026-1184', 'LCM-BK-5528']);
eq('Escalated pinned', top('escalated').slice(0, 2), ['EAC-MR-3391', 'SOA-QD-0917']);
eq('Payables pinned', top('payables_queue')[0], 'STS-2611-0482');
eq('Current (non-history) invoices', s().invoices.filter((i) => !i.historical).length, 32);

// ---------- Validation engine drives the checks (mandatory-field matrix example)
const withField = (type: string, field: string, on: boolean) => {
  const cfg = structuredClone(s().engine);
  (cfg.mandatory as any)[type][field] = on;
  return s().applyEngineConfig(cfg);
};
const heroNos = ['STS-2611-0482', 'KMA-11-2290', 'GIH-26-7715', 'BBF-2026-1184', 'EAC-MR-3391', 'SOA-QD-0917', 'LCM-BK-5528'];
eq('Heroes complete by default except H2', heroNos.map((n) => outcomes(n)[0]), ['pass', 'fail', 'pass', 'pass', 'pass', 'pass', 'pass']);
eq('H2 hero verdict by default', agentVerdict(inv('KMA-11-2290')).short, 'Voyage number missing');
const openAll = s().invoices.filter((i) => ['needs_action', 'on_hold', 'escalated'].includes(i.status) && !i.historical).length;
const n1 = withField('port-agent', 'voyage', false);
eq('Untick voyage: N = open invoices re-checked', n1, openAll);
eq('Untick voyage: H2 completeness passes, status unchanged', [outcomes('KMA-11-2290')[0], inv('KMA-11-2290').status], ['pass', 'needs_action']);
await new Promise((r) => setTimeout(r, STAGE_MS * 3 + 200));
eq('Untick voyage: remaining checks ran and passed', outcomes('KMA-11-2290'), ['pass', 'pass', 'pass', 'pass']);
eq('Untick voyage: verdict derived', agentVerdict(inv('KMA-11-2290')).short, 'All checks passed');
withField('port-agent', 'voyage', true);
eq('Re-tick voyage: H2 fails again, stages paused', outcomes('KMA-11-2290'), ['fail', 'not_run', 'not_run', 'not_run']);
eq('Re-tick voyage: hero verdict back', agentVerdict(inv('KMA-11-2290')).short, 'Voyage number missing');
eq('Engine changed by admin', s().engineChangedBy, 'Sam Lee');
withField('terminal', 'bankDetails', false);
s().resetEngine();
eq('Reset restores defaults', [s().engine.mandatory.terminal.bankDetails, s().engine.mandatory.depot.voyage, s().engine.mandatory['port-agent'].voyage], [true, false, true]);

// H2: enter voyage 0098E and override; stages 2-4 run and pass.
s().overrideAndContinue('inv-kma-11-2290', '', { voyage: '0098E' });
eq('H2 override w/o comment blocked', inv('KMA-11-2290').status, 'needs_action');
s().overrideAndContinue('inv-kma-11-2290', 'Voyage confirmed from Statement of Facts', { voyage: '0098E' });
eq('H2 processing + voyage', [inv('KMA-11-2290').status, inv('KMA-11-2290').voyage, outcomes('KMA-11-2290')[0]], ['processing', '0098E', 'pass']);
await new Promise((r) => setTimeout(r, STAGE_MS * 3 + 200));
eq('H2 after re-run', [inv('KMA-11-2290').status, inv('KMA-11-2290').clearedBy, outcomes('KMA-11-2290')], ['payables_queue', 'analyst', ['pass', 'pass', 'pass', 'pass']]);

// ---------- Agent verdicts
eq('H3 verdict', agentVerdict(inv('GIH-26-7715')).headline, 'Rate is 25.00 above contract, but covered by an approved temporary rate until 31 Dec 2026');
eq('H1 cleared by', [inv('STS-2611-0482').clearedByName, !!inv('STS-2611-0482').clearedAt], ['Agents', true]);

// ---------- Insights (November vs October)
const input = s();
const nov = monthStats(input, '2026-11');
const oct = monthStats(input, '2026-10');
eq('Nov overbilling = H4 + H7', nov.overbilling, 28152);
eq('Nov duplicates blocked', nov.duplicates, 1);
eq('Oct duplicates blocked', oct.duplicates, 2);
eq('MoM figures finite', [nov.processed, nov.value, nov.touchlessRate, nov.firstPassRate, nov.cycleDays, oct.processed, oct.value].every(Number.isFinite) && oct.processed > 0, true);
const soa = s().invoices.filter((i) => i.supplierId === 'SUP-H6' && i.historical);
eq('Shandong history in last week', soa.every((i) => Number(i.invoiceDate.slice(8)) >= 24), true);
eq('Shandong average ~9,200', Math.abs(soa.reduce((a, i) => a + i.amount, 0) / soa.length - 9200) < 800, true);
eq('PO 4500011540 exceeded', poForecast(input).find((f) => f.po.id === '4500011540')!.exceeded, true);
eq('BBF tier reached', discountWatch(input).some((t) => t.c.id === 'CT-BBF-2025-04' && !t.next), true);
eq('Every invoice has an audit trail', s().invoices.every((i) => s().auditEvents.some((e) => e.invoiceId === i.id)), true);
console.log('   (info) Nov vs Oct:', JSON.stringify({ nov: { n: nov.processed, v: Math.round(nov.value), touchless: nov.touchlessRate.toFixed(2), fp: nov.firstPassRate.toFixed(2), cycle: nov.cycleDays.toFixed(2), open: nov.openExceptions }, oct: { n: oct.processed, v: Math.round(oct.value), touchless: oct.touchlessRate.toFixed(2), fp: oct.firstPassRate.toFixed(2), cycle: oct.cycleDays.toFixed(2), open: oct.openExceptions } }));

// ---------- Manager approve records who cleared it
s().managerDecide('CASE-501', 'approve', 'PO uplift approved');
eq('Manager approve', [inv('EAC-MR-3391').status, inv('EAC-MR-3391').clearedByName], ['payables_queue', 'Daniel Ong']);

// ---------- Source sync runs the four checks live
const ediId = s().syncSource('edi')!;
const mailId = s().syncSource('email')!;
await new Promise((r) => setTimeout(r, STAGE_MS * 4 + 300));
const byId = (id: string) => s().invoices.find((i) => i.id === id)!;
eq('EDI sync -> payables by agents', [byId(ediId).status, byId(ediId).clearedBy, byId(ediId).intakeStep], ['payables_queue', 'agents', 4]);
eq('Email rate variance -> analyst queue', byId(mailId).status, 'needs_action');
eq('Sync trail: received, extracted, 4 stages, routed', (() => {
  const t = invoiceTrail(s().auditEvents, ediId);
  return [t[0].action, t.some((e) => e.action === 'Extracted invoice fields'), t.filter((e) => e.action.endsWith('finished')).length, t[t.length - 1].toQueue];
})(), ['Received via EDI', true, 4, 'Payables queue']);

// ---------- Audit trails (fresh seed)
s().resetData();
const all = s().invoices;
eq('Every invoice trail starts with arrival and has queue moves', all.every((i) => {
  const t = invoiceTrail(s().auditEvents, i.id);
  return t[0]?.action.startsWith('Received via') && t.some((e) => e.toQueue);
}), true);
const heroTrail = invoiceTrail(s().auditEvents, inv('BBF-2026-1184').id);
eq('Hero trail: started + finished for every stage', ['Completeness check', 'Contract check', '3-way match', 'Pattern watch']
  .every((st) => heroTrail.some((e) => e.action === `${st} started`) && heroTrail.some((e) => e.action === `${st} finished`)), true);
eq('Hero trail: contract stage consulted Addendum 2', heroTrail.find((e) => e.action === 'Contract check finished')!.docs!.map((d) => d.id), ['CT-BBF-2025-04', 'AM-BBF-02']);
eq('Agent actors named by role', [...new Set(heroTrail.filter((e) => e.actorType === 'agent').map((e) => e.actor))].sort(),
  ['Completeness agent', 'Contract agent', 'Intake agent', 'Matching agent', 'Pattern agent']);
const csv = trailCsv(heroTrail).split('\n');
eq('CSV: header + one row per event', [csv[0].startsWith('"Timestamp"'), csv.length], [true, heroTrail.length + 1]);

// ---------- On hold
const held = all.filter((i) => i.status === 'on_hold');
eq('Seeded holds (two by Priya, duplicate by agent)', held.map((i) => `${i.invoiceNo}:${i.placedBy}`).sort(), ['LGT-26-5520:person', 'MFL-26-1187:person', 'YSD-26-2210:agents']);
eq('MFL hold comment + follow-up past due', [inv('MFL-26-1187').hold!.comment, inv('MFL-26-1187').hold!.followUp! < '2026-12-10'],
  ['Reached out to supplier on 3 Dec, awaiting revised invoice', true]);
eq('Hero needs-action order unchanged', all.filter((i) => i.status === 'needs_action').sort(heroFirst).slice(0, 4).map((i) => i.invoiceNo),
  ['KMA-11-2290', 'GIH-26-7715', 'BBF-2026-1184', 'LCM-BK-5528']);
const heldId = inv('LCM-BK-5528').id;
s().putOnHold(heldId, 'Awaiting supplier response', '   ');
eq('Hold without comment does nothing', inv('LCM-BK-5528').status, 'needs_action');
const c0 = inv('LCM-BK-5528').comments.length;
s().putOnHold(heldId, 'Awaiting supplier response', 'Asked supplier for the signed BDN', '2026-12-15');
eq('Hold: status, reason, comment count', [inv('LCM-BK-5528').status, inv('LCM-BK-5528').hold!.reason, inv('LCM-BK-5528').comments.length], ['on_hold', 'Awaiting supplier response', c0 + 1]);
s().releaseHold(heldId, 'Supplier confirmed, reviewing now');
const h7Trail = invoiceTrail(s().auditEvents, heldId);
eq('Release: back to Needs action, moves recorded', [inv('LCM-BK-5528').status, h7Trail.filter((e) => e.fromQueue === 'On hold' || e.toQueue === 'On hold').length], ['needs_action', 2]);
eq('Hold/release are human events with comments', h7Trail.filter((e) => e.actorType === 'human').map((e) => [e.action, !!e.comment]), [['Put on hold', true], ['Released hold', true]]);

// ---------- Escalation thread
s().escalate(heldId, '');
eq('Escalate without message does nothing', inv('LCM-BK-5528').status, 'needs_action');
s().escalate(heldId, 'Please review the rate variance.', 'high');
const k = s().cases.find((c) => c.invoiceId === heldId)!;
eq('Escalate creates case with thread + priority', [inv('LCM-BK-5528').status, k.thread.length, k.priority], ['escalated', 1, 'high']);
s().managerDecide(k.id, 'reject', '');
eq('Reject without note does nothing', inv('LCM-BK-5528').status, 'escalated');
s().managerDecide(k.id, 'request_info', 'Is the BDN signed by the chief engineer?');
eq('Request info -> Needs action with reply', [inv('LCM-BK-5528').status, s().cases.find((c) => c.id === k.id)!.thread.at(-1)!.text], ['needs_action', 'Is the BDN signed by the chief engineer?']);
s().escalate(heldId, 'Yes, signed copy attached to the audit trail.');
const k2 = s().cases.find((c) => c.id === k.id)!;
eq('Re-escalate reuses the case, thread continues', [s().cases.filter((c) => c.invoiceId === heldId).length, k2.thread.length, k2.decision], [1, 3, undefined]);

// ---------- Comments + summary
s().addComment(heldId, 'Called the bunker desk.');
eq('Comment recorded on trail', invoiceTrail(s().auditEvents, heldId).at(-1)!.comment, 'Called the bunker desk.');
const sum = trailSummary(inv('LCM-BK-5528'), invoiceTrail(s().auditEvents, heldId), '2026-12-10T12:00:00.000Z');
eq('Summary: agent time > 0, people time > 0, human touches', [sum.agentMs > 0, sum.peopleMs > 0, sum.humanTouches >= 6], [true, true, true]);

// ---------- Validation engine (fresh seed)
s().resetData();
const cfg = () => structuredClone(s().engine);
const statusOf = (no: string) => inv(no).status;
eq('Defaults: hero placements', heroNos.map(statusOf),
  ['payables_queue', 'needs_action', 'needs_action', 'needs_action', 'escalated', 'escalated', 'needs_action']);
eq('Defaults: hero suggested actions', heroNos.map((n) => inv(n).suggestedAction.action),
  ['approve', 'send_back', 'approve', 'send_back', 'escalate', 'escalate', 'send_back']);
eq('Defaults: H7 configured response', responseFor(inv('LCM-BK-5528').checks.threeWay.find((c) => c.id === 'm-qty')!, 765000, s().engine), 'draft_email');

// Impact preview equals what Save applies
const holdQty = cfg(); holdQty.checks['m-qty'].onFail = 'hold';
const predicted = simulatePlacement(s(), holdQty).sort();
const before = Object.fromEntries(s().invoices.map((i) => [i.id, i.status]));
const nSaved = s().applyEngineConfig(holdQty);
const actuallyMoved = s().invoices.filter((i) => before[i.id] !== i.status).map((i) => i.id).sort();
eq('Impact preview matches Save', predicted, actuallyMoved);
eq('Save returns open invoices re-checked', nSaved > 0, true);
eq('Qty response = hold: H7 on agent hold', [statusOf('LCM-BK-5528'), inv('LCM-BK-5528').placedBy, inv('LCM-BK-5528').hold?.by], ['on_hold', 'agents', 'Matching agent']);
const escHigh = cfg(); escHigh.checks['m-qty'] = { enabled: true, onFail: 'escalate', escalateAbove: 1_000_000 };
s().applyEngineConfig(escHigh);
eq('Escalate only above 1,000,000: H7 back in Needs action', statusOf('LCM-BK-5528'), 'needs_action');
const bunkerTol = cfg(); bunkerTol.thresholds['qtyTol.bunker'] = 3;
s().applyEngineConfig(bunkerTol);
eq('Bunker qty tolerance 3%: H7 quantity passes', inv('LCM-BK-5528').checks.threeWay.find((c) => c.id === 'm-qty')!.result, 'pass');
s().resetEngine();
eq('Default bunker tolerance 0.5%: H7 fails again', inv('LCM-BK-5528').checks.threeWay.find((c) => c.id === 'm-qty')!.result, 'fail');

// Turning a stage off
const noPattern = cfg(); noPattern.stages.pattern = false;
s().applyEngineConfig(noPattern);
eq('Pattern off: H6 pattern stage na, leaves Escalated', [outcomes('SOA-QD-0917')[3], statusOf('SOA-QD-0917')], ['na', 'needs_action']);
eq('Pattern off: people-placed MFL stays on hold', statusOf('MFL-26-1187'), 'on_hold');
s().resetEngine();
eq('Reset: H6 back to Escalated', [outcomes('SOA-QD-0917')[3], statusOf('SOA-QD-0917')], ['fail', 'escalated']);
eq('Reset restores the default config', JSON.stringify(s().engine) === JSON.stringify(DEFAULT_ENGINE), true);

// Rate tolerance: lower of % and absolute applies
const gcs = s().syncSource('email')!;
await new Promise((r) => setTimeout(r, STAGE_MS * 4 + 300));
const gcsRate = () => s().invoices.find((i) => i.id === gcs)!.checks.contract.find((c) => c.id === 'k-rates')!.result;
eq('GCS-26-0921 fails at 0 tolerance', [gcsRate(), s().invoices.find((i) => i.id === gcs)!.status], ['fail', 'needs_action']);
const tol = cfg(); tol.thresholds.rateTolPct = 6; tol.thresholds.rateTolAbs = 100;
s().applyEngineConfig(tol);
eq('6% and USD 100: 75 over passes (allowed 87)', gcsRate(), 'pass');
tol.thresholds.rateTolAbs = 50;
s().applyEngineConfig(tol);
eq('6% and USD 50: lower limit applies, fails', gcsRate(), 'fail');
s().resetEngine();

// Approval limits
const lowTouchless = cfg(); lowTouchless.thresholds.touchlessLimit = 40_000;
s().applyEngineConfig(lowTouchless);
const lgt = s().syncSource('edi')!;
await new Promise((r) => setTimeout(r, STAGE_MS * 4 + 300));
eq('Touchless limit 40,000: clean 49,610 invoice stops in Invoice queue', s().invoices.find((i) => i.id === lgt)!.status, 'needs_action');
s().resetEngine();
s().approveToPayables(inv('LCM-BK-5528').id);
eq('Manager approval limit: analyst cannot approve H7 (765,000)', statusOf('LCM-BK-5528'), 'needs_action');

console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
process.exit(fails ? 1 : 0);
