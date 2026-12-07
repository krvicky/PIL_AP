import type { AgentVerdict, Invoice } from '../types';
import { firstFinding, LATER_STAGES, missingFields, outcomesKey, stageLabel } from './checks';

const firstSentence = (s: string) => s.split(/(?<=\.)\s/)[0];

/** The agents' plain-English verdict for an invoice, used by the banner and the queue column. */
export function agentVerdict(inv: Invoice): AgentVerdict {
  if (inv.status === 'processing') {
    return { headline: 'Agents are checking this invoice', short: 'Checks in progress', narration: ['Results appear here as each check finishes.'] };
  }
  if (inv.verdict && (!inv.verdict.forOutcomes || inv.verdict.forOutcomes === outcomesKey(inv.checks))) return inv.verdict;

  const lastComment = inv.comments[inv.comments.length - 1];
  if (inv.status === 'payables_queue' && inv.clearedBy && inv.clearedBy !== 'agents') {
    return {
      headline: `Approved by ${inv.clearedByName ?? 'a reviewer'} and sent to the Payables queue`,
      short: `Approved by ${inv.clearedByName ?? 'reviewer'}`,
      narration: lastComment ? [`Note: ${lastComment.text}`] : ['The agents’ findings were reviewed and accepted.'],
    };
  }
  if (inv.status === 'sent_back') {
    return { headline: 'Sent back to the supplier', short: 'Sent back to supplier', narration: lastComment ? [lastComment.text.split('\n')[0]] : [] };
  }
  if (inv.status === 'rejected') {
    return { headline: 'Rejected', short: 'Rejected', narration: lastComment ? [lastComment.text] : [] };
  }

  const paused = LATER_STAGES.every((st) => inv.checks[st].every((c) => c.result === 'not_run'));
  if (paused) {
    const missing = missingFields(inv.checks.completeness).map((m) => m.label.toLowerCase());
    const what = missing.length ? missing.join(', ') : 'a mandatory field';
    return {
      headline: `Missing ${what}: other checks paused`,
      short: `Missing ${what}`,
      narration: ['The contract, 3-way match and pattern checks run once the missing information is resolved.'],
    };
  }

  const f = firstFinding(inv.checks);
  if (!f) {
    return {
      headline: inv.status === 'payables_queue' ? 'All four checks passed: cleared with no human touch' : 'All four checks passed',
      short: 'All checks passed',
      narration: ['Mandatory fields, contract rates, 3-way match and pattern watch are all clean.'],
    };
  }
  return {
    headline: `${stageLabel[f.stage]}: ${f.check.label.toLowerCase()} ${f.check.result === 'fail' ? 'failed' : 'needs review'}`,
    short: firstSentence(f.check.reason).replace(/\.$/, ''),
    narration: [f.check.reason],
    evidence: f.check.evidence?.[0],
  };
}
