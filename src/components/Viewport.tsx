import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import type { PanelPart } from "../models/types";

const palette: Record<string, number> = { carcass: 0x9a704b, front: 0xb98a5c, "drawer-box": 0xd0b18d, partition: 0x806044 };
type Props = {
  parts: PanelPart[];
  openDrawers: Record<string, boolean>;
  hiddenPartIds: string[];
  selectedPartId: string | null;
  onSelectPart: (id: string | null) => void;
};
export default function Viewport({ parts, openDrawers, hiddenPartIds, selectedPartId, onSelectPart }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  useEffect(() => {
    if (!host.current) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#171a20");
    scene.fog = new THREE.Fog("#171a20", 2500, 6000);
    const camera = new THREE.PerspectiveCamera(42, host.current.clientWidth / host.current.clientHeight, 1, 10000);
    camera.position.set(1450, 1150, 1650);
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(host.current.clientWidth, host.current.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.current.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x554433, 2.0));
    const key = new THREE.DirectionalLight(0xffffff, 3.0);
    key.position.set(900, 1600, 1200); key.castShadow = true; scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 1.2); fill.position.set(-1000, 600, -800); scene.add(fill);
    const grid = new THREE.GridHelper(3000, 30, 0x59616c, 0x303640); grid.position.y = -2; scene.add(grid);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshStandardMaterial({ color: 0x22262d, roughness: 0.9 }));
    floor.rotation.x = -Math.PI/2; floor.position.y = -3; floor.receiveShadow = true; scene.add(floor);
    const group = new THREE.Group(); scene.add(group);
    const controls = new OrbitControls(camera, renderer.domElement); controls.target.set(0, 450, 0); controls.enableDamping = true;
    sceneRef.current = scene; groupRef.current = group; rendererRef.current = renderer; controlsRef.current = controls;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(group.children, false).filter(h => h.object.visible);
      onSelectPart(hits.length ? hits[0].object.name : null);
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    let frame = 0;
    const animate = () => { frame = requestAnimationFrame(animate); controls.update(); group.children.forEach(object => { const mesh = object as THREE.Mesh; const target = Number(mesh.userData.targetZ ?? mesh.userData.baseZ ?? mesh.position.z); const delta = target - mesh.position.z; if (Math.abs(delta) > 0.15) mesh.position.z += delta * 0.16; else mesh.position.z = target; }); renderer.render(scene, camera); };
    animate();
    const resize = () => { if (!host.current) return; camera.aspect = host.current.clientWidth / host.current.clientHeight; camera.updateProjectionMatrix(); renderer.setSize(host.current.clientWidth, host.current.clientHeight); };
    const observer = new ResizeObserver(resize); observer.observe(host.current);
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      group.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
      renderer.dispose(); host.current?.removeChild(renderer.domElement);
    };
  }, [onSelectPart]);

  useEffect(() => {
    const group = groupRef.current; if (!group) return;
    group.clear();
    for (const part of parts) {
      const geometry = new THREE.BoxGeometry(part.width, part.height, part.depth);
      const material = new THREE.MeshStandardMaterial({ color: palette[part.group], roughness: 0.58, metalness: 0.02 });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = part.id; mesh.position.set(part.x, part.y, part.z);
      mesh.userData.baseZ = part.z;
      mesh.userData.baseColor = palette[part.group];
      mesh.castShadow = true; mesh.receiveShadow = true;
      group.add(mesh);
    }
  }, [parts]);

  useEffect(() => {
    const group = groupRef.current; if (!group) return;
    group.children.forEach(object => {
      const mesh = object as THREE.Mesh;
      const drawerMatch = /^(drawer-\d+)(?:-|$)/.exec(mesh.name);
      const drawerId = drawerMatch?.[1];
      const open = drawerId ? !!openDrawers[drawerId] : false;
      const drawerDepth = parts.find(p => p.id.startsWith(`${drawerId}-`) && p.group === "drawer-box")?.depth ?? 400;
      const travel = open ? Math.max(100, drawerDepth * 0.78) : 0;
      mesh.userData.targetZ = Number(mesh.userData.baseZ) + travel;
      mesh.visible = !hiddenPartIds.includes(mesh.name);
      const material = mesh.material as THREE.MeshStandardMaterial;
      material.emissive.set(mesh.name === selectedPartId ? 0x6b421f : 0x000000);
      material.emissiveIntensity = mesh.name === selectedPartId ? 0.65 : 0;
    });
  }, [parts, openDrawers, hiddenPartIds, selectedPartId]);

  const exportGlb = async () => {
    if (!groupRef.current) return;
    const exporter = new GLTFExporter();
    exporter.parse(groupRef.current, (result) => {
      const blob = new Blob([result as ArrayBuffer], { type: "model/gltf-binary" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = "mobica-drawer-unit.glb"; a.click();
      URL.revokeObjectURL(url);
    }, (error) => console.error(error), { binary: true });
  };
  useEffect(() => {
    const handler = () => { void exportGlb(); };
    window.addEventListener("export-glb", handler);
    return () => window.removeEventListener("export-glb", handler);
  });
  return <div className="viewport-wrap"><div className="viewport-toolbar"><span>3D PREVIEW · CLICK A PART TO SELECT</span><button onClick={exportGlb}>Export GLB</button></div><div className="viewport" ref={host} /></div>;
}
