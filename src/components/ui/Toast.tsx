import { CheckCircle2, X } from 'lucide-react';
import { useEffect } from 'react';
import { useToast } from '../../store/useToast';

/** Bottom-right confirmation. Closes itself after about 4 seconds. Mounted once in AppShell. */
export function Toast() {
  const { message, seq, hide } = useToast();
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(hide, 4000);
    return () => clearTimeout(t);
  }, [message, seq, hide]);
  if (!message) return null;
  return (
    <div role="status" className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-card border border-ta-grey-150 border-l-4 border-l-ta-orange bg-white px-4 py-3 text-base shadow-float">
      <CheckCircle2 size={18} className="text-ta-orange" />
      {message}
      <button type="button" onClick={hide} aria-label="Close" className="rounded-bar p-0.5 text-ta-grey-600 hover:bg-ta-grey-100"><X size={14} /></button>
    </div>
  );
}
