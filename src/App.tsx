import { useMemo } from "react";
import { Box, Layers3, Ruler, Download, Rotate3D, Settings2, Eye, EyeOff, PanelTopOpen, PanelTopClose, ChevronDown, ChevronUp } from "lucide-react";
import Viewport from "./components/Viewport";
import { useDesignStore } from "./store/designStore";
import { calculateCabinet } from "./engine/cabinetCalculator";

function NumberField({ label, value, onChange, min = 1 }: { label: string; value: number; onChange: (v:number)=>void; min?: number }) {
  return <label className="field"><span>{label}</span><div className="input-unit"><input type="number" min={min} value={Number.isFinite(value) ? Math.round(value*10)/10 : 0} onChange={e=>onChange(Number(e.target.value))}/><small>mm</small></div></label>;
}
export default function App() {
  const store = useDesignStore();
  const { spec } = store;
  const result = useMemo(() => calculateCabinet(spec), [spec]);
  const hidden = new Set(store.hiddenPartIds);
  return <main className="app-shell">
    <header className="topbar"><div className="brand"><div className="brand-mark"><Layers3 size={20}/></div><div><strong>MOBICA</strong><span>DRAWER STUDIO</span></div></div><div className="top-meta"><span className="live-dot"/> PARAMETRIC ENGINE <span className="version">PHASE 02 · INTERACTIVE</span></div><button className="export-top" onClick={()=>window.dispatchEvent(new Event("export-glb"))}><Download size={15}/> EXPORT</button></header>
    <div className="workspace">
      <aside className="sidebar">
        <div className="panel-heading"><div><span className="eyebrow">DESIGN PARAMETERS</span><h2>Cabinet setup</h2></div><Settings2 size={18}/></div>
        <section className="control-section"><h3><Box size={15}/> Overall dimensions</h3>
          <div className="field-grid">
            <NumberField label="Width" value={spec.width} onChange={v=>store.update({width:v})}/>
            <NumberField label="Height" value={spec.height} onChange={v=>store.update({height:v})}/>
            <NumberField label="Depth" value={spec.depth} onChange={v=>store.update({depth:v})}/>
          </div>
        </section>
        <section className="control-section"><h3><Ruler size={15}/> Construction</h3>
          <div className="field-grid">
            <NumberField label="Board thickness" value={spec.boardThickness} onChange={v=>store.update({boardThickness:v})}/>
            <NumberField label="Back thickness" value={spec.backThickness} onChange={v=>store.update({backThickness:v})}/>
            <NumberField label="Front gap" value={spec.frontGap} onChange={v=>store.update({frontGap:v})}/>
          </div>
        </section>
        <section className="control-section"><h3><Settings2 size={15}/> Advanced construction</h3>
          <div className="field-grid">
            <NumberField label="Runner clearance / side" value={spec.runnerClearance} min={0} onChange={v=>store.update({runnerClearance:v})}/>
            <NumberField label="Drawer side thickness" value={spec.drawerSideThickness} onChange={v=>store.update({drawerSideThickness:v})}/>
            <NumberField label="Drawer bottom thickness" value={spec.drawerBottomThickness} onChange={v=>store.update({drawerBottomThickness:v})}/>
          </div>
          <label className="field"><span>Construction method</span><select value={spec.construction} onChange={e=>store.update({construction:e.target.value as "independent"|"shared"})}><option value="independent">Independent drawer boxes</option><option value="shared">Shared horizontal partitions</option></select></label>
          <p className="advanced-help">These values drive the generated drawer geometry. Runner clearance is applied on both sides of each drawer box.</p>
        </section>
        <section className="control-section"><h3><Layers3 size={15}/> Drawer configuration</h3>
          <label className="field"><span>Number of drawers</span><select value={spec.drawerCount} onChange={e=>store.setDrawerCount(Number(e.target.value))}>{Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>{i+1} drawers</option>)}</select></label>
          <label className="toggle-row"><span>Distribute heights equally</span><input type="checkbox" checked={spec.equalHeights} onChange={e=>store.update({equalHeights:e.target.checked})}/></label>
          <div className="drawer-list">{result.drawers.map((d,i)=><div className="drawer-config-card" key={d.id}>
            <div className="drawer-row drawer-row-phase2">
              <div className="drawer-number">{String(i+1).padStart(2,"0")}</div>
              <div className="drawer-info"><strong>Drawer {i+1}</strong><span>{store.openDrawers[d.id] ? "Open" : "Closed"}</span></div>
              <div className="drawer-height"><input aria-label={`Drawer ${i+1} front height`} type="number" min="1" value={Math.round(d.frontHeight)} disabled={spec.equalHeights} onChange={e=>store.setDrawer(d.id,{frontHeight:Number(e.target.value)})}/><small>mm</small></div>
              <button className="icon-button" title={store.openDrawers[d.id] ? "Close drawer" : "Open drawer"} onClick={()=>store.toggleDrawer(d.id)}>{store.openDrawers[d.id] ? <PanelTopClose size={15}/> : <PanelTopOpen size={15}/>}</button>
            </div>
            <div className="drawer-extra-fields">
              <label><span>Box height</span><input type="number" min="20" value={Math.round(d.boxHeight)} onChange={e=>store.setDrawer(d.id,{boxHeight:Number(e.target.value)})}/><small>mm</small></label>
              <label><span>Box depth</span><input type="number" min="20" value={Math.round(d.boxDepth)} onChange={e=>store.setDrawer(d.id,{boxDepth:Number(e.target.value)})}/><small>mm</small></label>
            </div>
          </div>)}</div>
          <div className="button-pair"><button onClick={()=>store.setAllDrawers(true)}><ChevronDown size={13}/> Open all</button><button onClick={()=>store.setAllDrawers(false)}><ChevronUp size={13}/> Close all</button></div>
        </section>
        <div className="sidebar-foot"><span className="status-dot"/> Changes update the 3D model automatically</div>
      </aside>
      <section className="main-view"><div className="view-title"><div><span className="eyebrow">WORKSPACE / DRAWER UNIT 001</span><h1>Untitled cabinet</h1></div><div className="view-actions"><span><Rotate3D size={14}/> Orbit · Pan · Zoom</span></div></div>
        <div className="global-visibility">
          <span><Eye size={14}/> VISIBILITY CONTROLS</span>
          <div><button onClick={()=>store.setAllPartsVisible(false,result.parts.map(p=>p.id))}><EyeOff size={14}/> Hide all parts</button><button onClick={()=>store.setAllPartsVisible(true,result.parts.map(p=>p.id))}><Eye size={14}/> Show all parts</button></div>
        </div>
        <Viewport parts={result.parts} openDrawers={store.openDrawers} hiddenPartIds={store.hiddenPartIds} selectedPartId={store.selectedPartId} onSelectPart={store.setSelectedPart}/>
        <div className="bottom-stats"><div><span>GENERATED COMPONENTS</span><strong>{result.parts.length}</strong></div><div><span>DRAWER COUNT</span><strong>{result.drawers.length}</strong></div><div><span>VISIBLE PARTS</span><strong>{result.parts.filter(p=>!hidden.has(p.id)).length}</strong></div><div><span>ENGINE STATUS</span><strong className={result.errors.length ? "error-text" : "ok-text"}>{result.errors.length ? "CHECK INPUT" : "VALID"}</strong></div></div>
        {result.errors.length > 0 && <div className="error-panel">{result.errors.map(e=><p key={e}>{e}</p>)}</div>}
      </section>
      <aside className="inspector"><span className="eyebrow">MODEL INSPECTOR</span><h2>Generated parts</h2><p className="muted">Select a part in the 3D view or manage it here.</p>
        <div className="part-list">{result.parts.map(p=><div className={`part-item ${store.selectedPartId===p.id ? "selected-part" : ""}`} key={p.id}>
          <button className="part-select" onClick={()=>store.setSelectedPart(p.id)}><span className={`part-swatch ${p.group}`}/><div><strong>{p.name}</strong><small>{Math.round(p.width)} × {Math.round(p.height)} × {Math.round(p.depth)} mm</small></div></button>
          <button className="visibility-button" title={hidden.has(p.id) ? "Show part" : "Hide part"} onClick={()=>store.togglePart(p.id)}>{hidden.has(p.id) ? <EyeOff size={14}/> : <Eye size={14}/>}</button>
        </div>)}</div>
        <div className="inspector-note"><strong>Phase 2 controls</strong><p>Drawer movement is animated in the 3D preview. Hiding a part only changes its visibility; it does not remove it from the parametric design.</p></div>
      </aside>
    </div>
  </main>;
}
