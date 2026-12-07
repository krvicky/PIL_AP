import { create } from 'zustand';

/** UI-only store (not persisted): which invoice is open in the read-only full view. */
export const useInvoiceViewer = create<{ id: string | null; open: (id: string) => void; close: () => void }>((set) => ({
  id: null,
  open: (id) => set({ id }),
  close: () => set({ id: null }),
}));
