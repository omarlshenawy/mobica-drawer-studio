import type { CabinetSpec, DrawerSpec, PanelPart } from "../models/types";

export function createDefaultDrawers(count: number, width: number, depth: number): DrawerSpec[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `drawer-${i + 1}`,
    frontHeight: 180,
    frontWidth: width,
    boxHeight: 145,
    boxDepth: Math.max(100, depth - 80)
  }));
}

export function normalizeDrawerHeights(spec: CabinetSpec): DrawerSpec[] {
  const usable = spec.height - 2 * spec.boardThickness - (spec.drawerCount - 1) * spec.frontGap;
  if (usable <= 0) throw new Error("Cabinet is too short for the selected drawer count and gaps.");
  const each = usable / spec.drawerCount;
  return spec.drawers.slice(0, spec.drawerCount).map((d, i) => ({
    ...d,
    id: d.id || `drawer-${i + 1}`,
    frontHeight: spec.equalHeights ? each : d.frontHeight,
    frontWidth: spec.width - 2 * spec.boardThickness - 2 * spec.frontGap
  }));
}

export function calculateCabinet(spec: CabinetSpec): { parts: PanelPart[]; drawers: DrawerSpec[]; errors: string[] } {
  const errors: string[] = [];
  const min = 50;
  for (const [label, value] of [["Width", spec.width], ["Height", spec.height], ["Depth", spec.depth], ["Board thickness", spec.boardThickness]] as const) {
    if (!Number.isFinite(value) || value < min) errors.push(`${label} must be at least ${min} mm.`);
  }
  if (spec.runnerClearance < 0 || spec.drawerSideThickness < 1 || spec.drawerBottomThickness < 1) errors.push("Runner clearance cannot be negative; drawer board thicknesses must be positive.");
  if (spec.width - 2 * spec.boardThickness <= 2 * spec.runnerClearance) errors.push("Runner clearance is too large for the cabinet width.");
  if (spec.drawerCount < 1 || spec.drawerCount > 12) errors.push("Drawer count must be between 1 and 12.");
  if (spec.boardThickness * 2 >= spec.width || spec.boardThickness * 2 >= spec.height) errors.push("Board thickness leaves no usable cabinet opening.");
  if (errors.length) return { parts: [], drawers: [], errors };

  let drawers: DrawerSpec[];
  try { drawers = normalizeDrawerHeights(spec); }
  catch (e) { return { parts: [], drawers: [], errors: [e instanceof Error ? e.message : "Invalid dimensions."] }; }

  const t = spec.boardThickness;
  const innerW = spec.width - 2 * t;
  const innerH = spec.height - 2 * t;
  const frontW = spec.width - 2 * t - 2 * spec.frontGap;
  const parts: PanelPart[] = [];
  const add = (p: PanelPart) => parts.push(p);

  // Carcass panels. Coordinates are centered on X/Z; Y is vertical.
  add({ id: "side-left", name: "Left side", width: t, height: spec.height, depth: spec.depth, x: -spec.width/2 + t/2, y: spec.height/2, z: 0, group: "carcass" });
  add({ id: "side-right", name: "Right side", width: t, height: spec.height, depth: spec.depth, x: spec.width/2 - t/2, y: spec.height/2, z: 0, group: "carcass" });
  add({ id: "top", name: "Top", width: innerW, height: t, depth: spec.depth, x: 0, y: spec.height - t/2, z: 0, group: "carcass" });
  add({ id: "bottom", name: "Bottom", width: innerW, height: t, depth: spec.depth, x: 0, y: t/2, z: 0, group: "carcass" });
  add({ id: "back", name: "Back panel", width: spec.width, height: spec.height, depth: spec.backThickness, x: 0, y: spec.height/2, z: -spec.depth/2 + spec.backThickness/2, group: "carcass" });

  const totalFrontHeight = drawers.reduce((s, d) => s + d.frontHeight, 0) + (drawers.length - 1) * spec.frontGap;
  if (totalFrontHeight > innerH + 0.001) errors.push("Drawer fronts exceed the available opening. Reduce heights or gaps.");
  if (drawers.some(d => d.frontHeight <= 0 || d.boxHeight <= 0 || d.boxDepth <= 0)) errors.push("Drawer dimensions must be greater than zero.");
  if (errors.length) return { parts: [], drawers, errors };

  const boxW = Math.max(1, innerW - 2 * spec.runnerClearance);
  const frontDepth = 18;
  let yTop = spec.height - t;
  drawers.forEach((d, i) => {
    const frontY = yTop - d.frontHeight/2;
    const frontZ = spec.depth/2 + frontDepth/2;
    add({ id: `${d.id}-front`, name: `Drawer ${i+1} front`, width: frontW, height: d.frontHeight, depth: frontDepth, x: 0, y: frontY, z: frontZ, group: "front" });

    const boxBottom = yTop - d.frontHeight + 12;
    const boxH = Math.min(d.boxHeight, Math.max(20, d.frontHeight - 24));
    const boxY = boxBottom + boxH/2;
    const boxZ = spec.depth/2 - d.boxDepth/2 - frontDepth - 3;
    const sideT = spec.drawerSideThickness;
    add({ id: `${d.id}-left`, name: `Drawer ${i+1} left side`, width: sideT, height: boxH, depth: d.boxDepth, x: -boxW/2 + sideT/2, y: boxY, z: boxZ, group: "drawer-box" });
    add({ id: `${d.id}-right`, name: `Drawer ${i+1} right side`, width: sideT, height: boxH, depth: d.boxDepth, x: boxW/2 - sideT/2, y: boxY, z: boxZ, group: "drawer-box" });
    add({ id: `${d.id}-rear`, name: `Drawer ${i+1} back`, width: boxW - 2*sideT, height: boxH, depth: sideT, x: 0, y: boxY, z: boxZ - d.boxDepth/2 + sideT/2, group: "drawer-box" });
    add({ id: `${d.id}-bottom`, name: `Drawer ${i+1} bottom`, width: boxW - 2*sideT, height: spec.drawerBottomThickness, depth: Math.max(1, d.boxDepth - sideT), x: 0, y: boxBottom + spec.drawerBottomThickness/2, z: boxZ, group: "drawer-box" });

    yTop -= d.frontHeight + spec.frontGap;
    if (spec.construction === "shared" && i < drawers.length - 1) {
      const dividerY = yTop + spec.frontGap/2;
      add({ id: `shared-divider-${i+1}`, name: `Shared horizontal partition ${i+1}`, width: innerW, height: t, depth: spec.depth - spec.backThickness, x: 0, y: dividerY, z: spec.backThickness/2, group: "partition" });
    }
  });
  return { parts, drawers, errors };
}