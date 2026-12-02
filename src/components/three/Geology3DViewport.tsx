import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import type { Borehole, ReserveBlockVoxel } from '../../types/mining';

interface Geology3DViewportProps {
  mineName: string;
  voxels: ReserveBlockVoxel[];
  boreholes: Borehole[];
  heightClass?: string;
}

const _color = new THREE.Color();

function gradeToHex(gradePct: number): number {
  if (gradePct >= 44) return 0xd97706; // High-grade amber/gold Mn
  if (gradePct >= 38) return 0x16a34a; // Mid-high emerald
  if (gradePct >= 32) return 0x0284c7; // Moderate mineral blue
  return 0x64748b; // Low-grade slate
}

export function Geology3DViewport({
  mineName,
  voxels,
  boreholes,
  heightClass = 'h-[500px]',
}: Geology3DViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [gradeCutoff, setGradeCutoff] = useState<number>(25);
  const [showOverburden, setShowOverburden] = useState<boolean>(true);
  const [showBoreholes, setShowBoreholes] = useState<boolean>(true);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [selectedInfo, setSelectedInfo] = useState<string | null>(null);
  const [webglError, setWebglError] = useState<boolean>(false);

  const controlsApiRef = useRef<{
    updateFilters: (cutoff: number, overburden: boolean, holes: boolean) => void;
    resetCamera: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL probe
    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1120);
    scene.fog = new THREE.FogExp2(0x0b1120, 0.018);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 200);
    camera.position.set(14, 11, 15);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 6;
    controls.maxDistance = 40;
    controls.maxPolarAngle = Math.PI * 0.49;

    // 3-point warm/cool lighting rig
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.75);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1e0, 1.55);
    keyLight.position.set(14, 22, 10);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rimLight.position.set(-14, 8, -12);
    scene.add(rimLight);

    // Ground / Datum Grid Plane
    const gridHelper = new THREE.GridHelper(24, 24, 0x334155, 0x1e293b);
    gridHelper.position.y = -3.8;
    scene.add(gridHelper);

    // Overburden Surface Cap
    const overburdenGroup = new THREE.Group();
    const surfaceGeo = new THREE.PlaneGeometry(16, 14, 12, 10);
    surfaceGeo.rotateX(-Math.PI / 2);
    const posAttr = surfaceGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const hill = Math.sin(x * 0.35) * 0.45 + Math.cos(z * 0.4) * 0.35;
      posAttr.setY(i, 3.2 + hill);
    }
    surfaceGeo.computeVertexNormals();
    const surfaceMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.85,
      metalness: 0.1,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const surfaceMesh = new THREE.Mesh(surfaceGeo, surfaceMat);
    const wireGeo = new THREE.WireframeGeometry(surfaceGeo);
    const wireMat = new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.35 });
    const wireMesh = new THREE.LineSegments(wireGeo, wireMat);
    overburdenGroup.add(surfaceMesh, wireMesh);
    scene.add(overburdenGroup);

    // Orebody Block Model Voxels
    const blockGroup = new THREE.Group();
    const voxelGeo = new THREE.BoxGeometry(1.55, 1.05, 1.55);
    const edgeGeo = new THREE.EdgesGeometry(voxelGeo);
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.45 });
    const clickableMeshes: THREE.Mesh[] = [];
    const voxelMaterials: THREE.Material[] = [];

    const effectiveVoxels: ReserveBlockVoxel[] =
      voxels.length > 0
        ? voxels
        : (() => {
            const fallback: ReserveBlockVoxel[] = [];
            for (let ix = -2; ix <= 2; ix++) {
              for (let iy = -1; iy <= 1; iy++) {
                for (let iz = -1; iz <= 2; iz++) {
                  const grade = 46 - Math.sqrt(ix * ix + iy * iy * 2 + iz * iz) * 4.5;
                  fallback.push({
                    x: ix,
                    y: iy,
                    z: iz,
                    mnGradePct: Math.round(grade * 10) / 10,
                    tonnes: 14500,
                    formation: 'Mansar Gondite',
                  });
                }
              }
            }
            return fallback;
          })();

    effectiveVoxels.forEach((v) => {
      const hex = gradeToHex(v.mnGradePct);
      const mat = new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.42,
        metalness: 0.28,
      });
      voxelMaterials.push(mat);
      const mesh = new THREE.Mesh(voxelGeo, mat);
      mesh.position.set(v.x * 1.72, v.y * 1.2 - 0.5, v.z * 1.72);
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = !isSoftwareGl;
      mesh.userData = {
        kind: 'block',
        grade: v.mnGradePct,
        tonnes: v.tonnes,
        formation: v.formation,
      };
      const lines = new THREE.LineSegments(edgeGeo, edgeMat);
      mesh.add(lines);
      blockGroup.add(mesh);
      clickableMeshes.push(mesh);
    });
    scene.add(blockGroup);

    // Composite Borehole Drill Strings
    const boreholeGroup = new THREE.Group();
    const bhGeos: THREE.BufferGeometry[] = [];
    const bhMats: THREE.Material[] = [];

    const bhList = boreholes.slice(0, 6);
    bhList.forEach((bh, idx) => {
      const rigGroup = new THREE.Group();
      const angle = (idx / Math.max(1, bhList.length)) * Math.PI * 2;
      const rx = Math.cos(angle) * 3.4;
      const rz = Math.sin(angle) * 2.8;

      // 1. Surface collar plinth
      const plinthGeo = new THREE.CylinderGeometry(0.32, 0.38, 0.25, 12);
      const plinthMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.8 });
      const plinth = new THREE.Mesh(plinthGeo, plinthMat);
      plinth.position.set(rx, 3.35, rz);

      // 2. Drill shaft stem
      const stemGeo = new THREE.CylinderGeometry(0.07, 0.07, 6.8, 12);
      const stemMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.85 });
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.position.set(rx, 0.0, rz);

      // 3. Highlighted ore intercept sleeve
      const oreSleeveGeo = new THREE.CylinderGeometry(0.16, 0.16, 1.6, 16);
      const oreSleeveMat = new THREE.MeshStandardMaterial({
        color: gradeToHex(bh.mnGradePct),
        emissive: new THREE.Color(gradeToHex(bh.mnGradePct)),
        emissiveIntensity: 0.25,
        roughness: 0.3,
        metalness: 0.5,
      });
      const oreSleeve = new THREE.Mesh(oreSleeveGeo, oreSleeveMat);
      oreSleeve.position.set(rx, -0.6, rz);
      oreSleeve.userData = {
        kind: 'borehole',
        code: bh.code,
        grade: bh.mnGradePct,
        depth: bh.totalDepthM,
        thickness: bh.oreThicknessM,
        formation: bh.formation,
      };
      clickableMeshes.push(oreSleeve);

      bhGeos.push(plinthGeo, stemGeo, oreSleeveGeo);
      bhMats.push(plinthMat, stemMat, oreSleeveMat);
      rigGroup.add(plinth, stem, oreSleeve);
      boreholeGroup.add(rigGroup);
    });
    scene.add(boreholeGroup);

    // Coalesced On-Demand Rendering Loop
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener('change', requestRender);

    // Raycast Click Selection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes.filter((m) => m.visible), false);
      if (hits.length > 0) {
        const d = hits[0].object.userData;
        if (d.kind === 'block') {
          setSelectedInfo(
            `Ore Block · ${d.formation} · Grade ${d.grade}% Mn · Est. ${Number(d.tonnes).toLocaleString()} t`
          );
        } else if (d.kind === 'borehole') {
          setSelectedInfo(
            `Borehole ${d.code} · Depth ${d.depth} m · Intercept ${d.thickness} m @ ${d.grade}% Mn`
          );
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    controlsApiRef.current = {
      updateFilters: (cutoff, overburden, holes) => {
        overburdenGroup.visible = overburden;
        boreholeGroup.visible = holes;
        blockGroup.children.forEach((child) => {
          const mesh = child as THREE.Mesh;
          const g = Number(mesh.userData.grade || 0);
          mesh.visible = g >= cutoff;
          if (mesh.material instanceof THREE.MeshStandardMaterial) {
            _color.setHex(gradeToHex(g));
            mesh.material.color.copy(_color);
          }
        });
        requestRender();
      },
      resetCamera: () => {
        camera.position.set(14, 11, 15);
        controls.target.set(0, 0, 0);
        requestRender();
      },
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      controls.dispose();
      surfaceGeo.dispose();
      surfaceMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      voxelGeo.dispose();
      edgeGeo.dispose();
      edgeMat.dispose();
      voxelMaterials.forEach((m) => m.dispose());
      bhGeos.forEach((g) => g.dispose());
      bhMats.forEach((m) => m.dispose());
      envTex.dispose();
      renderer.dispose();
    };
  }, [voxels, boreholes]);

  useEffect(() => {
    controlsApiRef.current?.updateFilters(gradeCutoff, showOverburden, showBoreholes);
  }, [gradeCutoff, showOverburden, showBoreholes]);

  if (webglError) {
    return (
      <div className={`${heightClass} rounded-lg bg-slate-900 border border-slate-800 flex flex-col items-center justify-center p-6 text-center`}>
        <p className="text-sm font-medium text-slate-200">3D WebGL context unavailable on this device</p>
        <p className="text-xs text-slate-400 mt-1">
          Showing {voxels.length} geological block voxels and {boreholes.length} borehole logs in tabular reserve view.
        </p>
      </div>
    );
  }

  return (
    <div className={`relative w-full ${heightClass} rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#0B1120]`}>
      <div ref={mountRef} className="w-full h-full" />

      {/* Top-Left Minimal Semantic Overlay */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 z-10">
        <div className="pointer-events-auto bg-slate-900/90 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-slate-100">
          <span className="font-semibold">{mineName}</span>
          <span className="text-slate-400 mx-2">·</span>
          <span className="text-slate-300 font-mono">3D Block Model & Boreholes (Drag to Orbit, Scroll to Zoom)</span>
        </div>

        {selectedInfo && (
          <div className="pointer-events-auto bg-amber-950/90 border border-amber-700/70 rounded-md px-3 py-1.5 text-xs text-amber-100 font-mono">
            {selectedInfo}
          </div>
        )}
      </div>

      {/* Collapsible Bottom Control Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(740px,94%)] z-10 flex flex-col items-center">
        <button
          onClick={() => setDockOpen((v) => !v)}
          className="px-3 py-1 rounded-t-md bg-slate-900/95 border border-b-0 border-slate-700 text-[11px] font-medium text-slate-200 hover:text-white flex items-center gap-1.5"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? 'Hide 3D Controls' : 'Show 3D Controls'}
        </button>
        {dockOpen && (
          <div className="w-full bg-slate-900/95 border border-slate-700 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-200">
            <div className="flex items-center gap-2.5">
              <label className="text-slate-300 whitespace-nowrap">Cut-off Grade:</label>
              <input
                type="range"
                min={20}
                max={46}
                step={1}
                value={gradeCutoff}
                onChange={(e) => setGradeCutoff(Number(e.target.value))}
                className="w-28 accent-amber-500"
              />
              <span className="font-mono tabular-nums text-amber-400 w-14">≥ {gradeCutoff}%</span>
            </div>

            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showOverburden}
                  onChange={(e) => setShowOverburden(e.target.checked)}
                  className="accent-amber-500"
                />
                <span>Overburden</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showBoreholes}
                  onChange={(e) => setShowBoreholes(e.target.checked)}
                  className="accent-amber-500"
                />
                <span>Boreholes</span>
              </label>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 bg-amber-600 inline-block rounded-xs" /> ≥44%
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 bg-emerald-600 inline-block rounded-xs" /> 38–44%
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 bg-sky-600 inline-block rounded-xs" /> &lt;38%
                </span>
              </div>
              <button
                onClick={() => controlsApiRef.current?.resetCamera()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
