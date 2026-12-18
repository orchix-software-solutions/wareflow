import { create } from "zustand";

interface SeoState {
  /** Raw page title (without the template suffix), e.g. "Categories". */
  title: string | null;
  /** Page-specific meta description; falls back to the settings default when null. */
  description: string | null;
  setSeo: (title: string, description?: string) => void;
}

export const useSeoStore = create<SeoState>((set) => ({
  title: null,
  description: null,
  setSeo: (title, description) => set({ title, description: description ?? null }),
}));
