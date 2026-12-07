import { create } from 'zustand';
import type { DocRef } from '../types';

/** UI-only store (not persisted): which generated document is open in the viewer. */
export const useDocViewer = create<{ doc: DocRef | null; open: (d: DocRef) => void; close: () => void }>((set) => ({
  doc: null,
  open: (doc) => set({ doc }),
  close: () => set({ doc: null }),
}));
