import { create } from "zustand";
import { persist } from "zustand/middleware";

interface SidebarState {
  isCollapsed: boolean;
  expandedGroup: string | null;
  isMobileSheetOpen: boolean;
  isSheetFullscreen: boolean;
  toggleCollapsed: () => void;
  setCollapsed: (value: boolean) => void;
  toggleGroup: (label: string) => void;
  setMobileSheetOpen: (open: boolean) => void;
  toggleSheetFullscreen: () => void;
}

export const useSidebarStore = create<SidebarState>()(
  persist(
    (set) => ({
      isCollapsed: false,
      expandedGroup: null,
      isMobileSheetOpen: false,
      isSheetFullscreen: false,
      toggleCollapsed: () =>
        set((state) => ({
          isCollapsed: !state.isCollapsed,
          expandedGroup: !state.isCollapsed ? null : state.expandedGroup,
        })),
      setCollapsed: (value) => set({ isCollapsed: value, expandedGroup: null }),
      toggleGroup: (label) =>
        set((state) => ({
          expandedGroup: state.expandedGroup === label ? null : label,
        })),
      setMobileSheetOpen: (open) => set({ isMobileSheetOpen: open, isSheetFullscreen: false }),
      toggleSheetFullscreen: () =>
        set((state) => ({ isSheetFullscreen: !state.isSheetFullscreen })),
    }),
    {
      name: "wareflow-sidebar",
      partialize: (state) => ({ isCollapsed: state.isCollapsed }),
    },
  ),
);
