import { create } from 'zustand';

/** UI-only store (not persisted) for a short confirmation message. */
export const useToast = create<{ message: string | null; seq: number; show: (m: string) => void; hide: () => void }>((set) => ({
  message: null,
  seq: 0,
  show: (message) => set((s) => ({ message, seq: s.seq + 1 })),
  hide: () => set({ message: null }),
}));
