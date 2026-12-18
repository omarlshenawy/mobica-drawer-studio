export type ConstructionMethod = "independent" | "shared";
export interface DrawerSpec {
  id: string;
  frontHeight: number;
  frontWidth: number;
  boxHeight: number;
  boxDepth: number;
}
export interface CabinetSpec {
  width: number;
  height: number;
  depth: number;
  boardThickness: number;
  backThickness: number;
  frontGap: number;
  drawerCount: number;
  construction: ConstructionMethod;
  equalHeights: boolean;
  runnerClearance: number;
  drawerSideThickness: number;
  drawerBottomThickness: number;
  drawers: DrawerSpec[];
}
export interface PanelPart {
  id: string;
  name: string;
  width: number;
  height: number;
  depth: number;
  x: number;
  y: number;
  z: number;
  group: "carcass" | "front" | "drawer-box" | "partition";
}