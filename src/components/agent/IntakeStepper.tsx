import clsx from 'clsx';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import { useInvoiceViewer } from '../../store/useInvoiceViewer';
import { CHECK_STAGES, stageLabel, stageOutcome } from '../../data/checks';
import { useStore } from '../../store/useStore';
import { OUTCOME_DOT, OUTCOME_LABEL, Dot } from '../ui';
import { AgentBanner } from './Agent';

/** Shows an invoice passing through the four agent checks as they complete (reads `intakeStep`). */
export function IntakeStepper({ invoiceId }: { invoiceId: string }) {
  const inv = useStore((s) => s.invoices.find((i) => i.id === invoiceId));
  const openFull = useInvoiceViewer((s) => s.open);
  const supplier = useStore((s) => s.suppliers.find((x) => x.id === inv?.supplierId));
  if (!inv) return null;
  const step = inv.intakeStep ?? CHECK_STAGES.length;
  const done = inv.status !== 'processing';
  const toPayables = inv.status === 'payables_queue';

  return (
    <AgentBanner headline={`${inv.invoiceNo} · ${supplier?.name ?? ''}`} narration={[done ? 'All four checks finished.' : 'The agents are checking this invoice now.']}>
      <ol className="mt-3 grid grid-cols-5 gap-2">
        {CHECK_STAGES.map((st, i) => {
          const finished = i < step;
          const running = i === step && !done;
          const outcome = stageOutcome(inv.checks[st]);
          return (
            <li key={st} className={clsx('rounded-bar border bg-white px-2 py-2 text-sm', running ? 'border-ta-orange' : 'border-ta-grey-200')}>
              <div className="font-semibold">{i + 1}. {stageLabel[st]}</div>
              <div className="mt-1 flex items-center gap-1.5 text-ta-grey-700">
                {finished ? <><Dot className={OUTCOME_DOT[outcome]} /> {OUTCOME_LABEL[outcome]}</>
                  : running ? <><Loader2 size={13} className="animate-spin text-ta-orange" /> Checking…</>
                  : 'Waiting'}
              </div>
            </li>
          );
        })}
        <li className={clsx('rounded-bar border px-2 py-2 text-sm', done ? 'border-ta-orange bg-white' : 'border-dashed border-ta-grey-300 bg-white/60')}>
          {done ? (
            <>
              <div className="flex items-center gap-1 font-semibold"><Check size={14} className="text-ta-orange" /> {toPayables ? 'Sent to payables queue' : 'Sent to analyst queue'}</div>
              <button type="button" onClick={() => openFull(inv.id)} className="mt-1 inline-flex items-center gap-1 font-semibold text-ta-orange hover:underline">
                View full analysis <ArrowRight size={13} />
              </button>
            </>
          ) : <span className="text-ta-grey-600">Routing…</span>}
        </li>
      </ol>
    </AgentBanner>
  );
}
