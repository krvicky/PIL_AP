import { useState } from 'react';
import { fmtDateTime } from '../../format';
import { USERS, useStore } from '../../store/useStore';
import type { Invoice } from '../../types';
import { Button, TextArea } from '../ui';

/** Every comment on the invoice (including analyst ↔ manager messages), newest last, with a box to add one. */
export function CommentsPanel({ invoice, role = 'analyst', readOnly }: { invoice: Invoice; role?: 'analyst' | 'manager'; readOnly?: boolean }) {
  const addComment = useStore((s) => s.addComment);
  const [text, setText] = useState('');
  const post = () => {
    if (!text.trim()) return;
    addComment(invoice.id, text, role);
    setText('');
  };
  return (
    <div>
      <ul className="space-y-2">
        {invoice.comments.map((c, i) => (
          <li key={i} className={`rounded-card border px-3 py-2 ${c.by === USERS.manager.name ? 'border-ta-grey-150 bg-ta-grey-50' : 'border-ta-grey-150 bg-white'}`}>
            <div className="text-caption text-ta-grey-700">
              <span className="font-medium text-black">{c.by}</span>{c.by === USERS.manager.name ? ' (manager)' : ''} · {fmtDateTime(c.at)}
            </div>
            <div className="whitespace-pre-line text-sm">{c.text}</div>
          </li>
        ))}
        {invoice.comments.length === 0 && <li className="text-sm text-ta-grey-700">No comments yet.</li>}
      </ul>
      {!readOnly && <div className="mt-3">
        <TextArea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a comment. It is saved to the audit trail." />
        <div className="mt-2 flex justify-end">
          <Button size="sm" onClick={post} disabled={!text.trim()}>Add comment</Button>
        </div>
      </div>}
    </div>
  );
}
