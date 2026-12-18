import { create } from "zustand";
import type { CabinetSpec } from "../models/types";
import { createDefaultDrawers } from "../engine/cabinetCalculator";

interface DesignState {
  spec: CabinetSpec;
  openDrawers: Record<string, boolean>;
  hiddenPartIds: string[];
  selectedPartId: string | null;
  update: (patch: Partial<CabinetSpec>) => void;
  setDrawerCount: (count: number) => void;
  setDrawer: (id: string, patch: Partial<CabinetSpec["drawers"][number]>) => void;
  toggleDrawer: (id: string) => void;
  setAllDrawers: (open: boolean) => void;
  togglePart: (id: string) => void;
  setAllPartsVisible: (visible: boolean, ids: string[]) => void;
  setSelectedPart: (id: string | null) => void;
}
const initial: CabinetSpec = {
  width: 1200, height: 900, depth: 500, boardThickness: 18, backThickness: 9,
  frontGap: 3, drawerCount: 4, construction: "independent", equalHeights: true,\n  runnerClearance: 13, drawerSideThickness: 12, drawerBottomThickness: 6,
  drawers: createDefaultDrawers(4, 1200, 500)
};
export const useDesignStore = create<DesignState>((set) => ({
  spec: initial,
  openDrawers: {},
  hiddenPartIds: [],
  selectedPartId: null,
  update: (patch) => set((s) => ({ spec: { ...s.spec, ...patch } })),
  setDrawerCount: (count) => set((s) => {
    const drawers = createDefaultDrawers(count, s.spec.width, s.spec.depth);
    return { spec: { ...s.spec, drawerCount: count, drawers, equalHeights: true },
      openDrawers: {}, hiddenPartIds: [], selectedPartId: null };
  }),
  setDrawer: (id, patch) => set((s) => ({
    spec: { ...s.spec, equalHeights: false, drawers: s.spec.drawers.map(d => d.id === id ? { ...d, ...patch } : d) }
  })),
  toggleDrawer: (id) => set((s) => ({ openDrawers: { ...s.openDrawers, [id]: !s.openDrawers[id] } })),
  setAllDrawers: (open) => set((s) => ({ openDrawers: Object.fromEntries(s.spec.drawers.map(d => [d.id, open])) })),
  togglePart: (id) => set((s) => ({ hiddenPartIds: s.hiddenPartIds.includes(id) ? s.hiddenPartIds.filter(x => x !== id) : [...s.hiddenPartIds, id] })),
  setAllPartsVisible: (visible, ids) => set(() => ({ hiddenPartIds: visible ? [] : ids })),
  setSelectedPart: (id) => set(() => ({ selectedPartId: id }))
}));
