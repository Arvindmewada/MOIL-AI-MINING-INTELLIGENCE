import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';
import type { EquipmentUnit, Mine } from '../../types/mining';

interface DigitalTwin3DViewportProps {
  mine: Mine;
  equipment: EquipmentUnit[];
  scenarioMode: 'baseline' | 'optimized';
}

export function DigitalTwin3DViewport({
  mine,
  equipment,
  scenarioMode,
}: DigitalTwin3DViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedUnit, setSelectedUnit] = useState<string | null>(null);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'overview' | 'crusher' | 'pit'>('overview');

  const presetRef = useRef<(preset: 'overview' | 'crusher' | 'pit') => void>(() => {});

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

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
      return;
    }

    const w = container.clientWidth || 800;
    const h = container.clientHeight || 420;
    renderer.setSize(w, h);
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
    scene.fog = new THREE.FogExp2(0x0b1120, 0.014);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 200);
    camera.position.set(18, 13, 19);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minDistance = 8;
    controls.maxDistance = 44;

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.7);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff1e0, 1.5);
    sun.position.set(16, 24, 12);
    sun.castShadow = !isSoftwareGl;
    scene.add(sun);

    const disposables: Array<{ dispose: () => void }> = [];

    // Ground terrain pad & benches
    const groundGeo = new THREE.PlaneGeometry(34, 28);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9, metalness: 0.05 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = !isSoftwareGl;
    scene.add(ground);
    disposables.push(groundGeo, groundMat);

    // Tiered mining benches / pit terrace
    const benchMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85, metalness: 0.1 });
    disposables.push(benchMat);
    [
      { x: -6, y: 0.5, z: -4, w: 12, h: 1.0, d: 10 },
      { x: -6.5, y: 1.4, z: -4.5, w: 9, h: 0.8, d: 7 },
      { x: -7, y: 2.2, z: -5, w: 6, h: 0.8, d: 4.5 },
    ].forEach((b) => {
      const g = new THREE.BoxGeometry(b.w, b.h, b.d);
      const m = new THREE.Mesh(g, benchMat);
      m.position.set(b.x, b.y, b.z);
      m.castShadow = !isSoftwareGl;
      m.receiveShadow = !isSoftwareGl;
      scene.add(m);
      disposables.push(g);
    });

    // Composite Crusher & Beneficiation Plant (5-part THREE.Group)
    const crusherGroup = new THREE.Group();
    crusherGroup.position.set(7.5, 0, 2);
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.8 });
    const amberMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4, metalness: 0.4 });
    const orePileMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92, metalness: 0.15 });
    disposables.push(steelMat, amberMat, orePileMat);

    const baseGeo = new THREE.BoxGeometry(4.2, 1.4, 3.6);
    const baseMesh = new THREE.Mesh(baseGeo, steelMat);
    baseMesh.position.y = 0.7;

    const hopperGeo = new THREE.CylinderGeometry(1.5, 0.7, 1.6, 4);
    const hopperMesh = new THREE.Mesh(hopperGeo, amberMat);
    hopperMesh.position.set(-0.6, 2.2, 0);
    hopperMesh.rotation.y = Math.PI / 4;

    const conveyorGeo = new THREE.BoxGeometry(5.5, 0.35, 0.8);
    const conveyorMesh = new THREE.Mesh(conveyorGeo, steelMat);
    conveyorMesh.position.set(2.8, 1.6, 0);
    conveyorMesh.rotation.z = 0.24;

    const pileGeo = new THREE.ConeGeometry(2.2, 1.9, 18);
    const pileMesh = new THREE.Mesh(pileGeo, orePileMat);
    pileMesh.position.set(5.4, 0.95, 0);

    crusherGroup.add(baseMesh, hopperMesh, conveyorMesh, pileMesh);
    scene.add(crusherGroup);
    disposables.push(baseGeo, hopperGeo, conveyorGeo, pileGeo);

    // Haulage Road Corridor
    const roadPoints = [
      new THREE.Vector3(-5, 0.04, -1),
      new THREE.Vector3(0, 0.04, 1.5),
      new THREE.Vector3(6.5, 0.04, 2.0),
    ];
    const roadCurve = new THREE.CatmullRomCurve3(roadPoints);
    const roadGeo = new THREE.TubeGeometry(roadCurve, 24, 0.65, 6, false);
    roadGeo.scale(1, 0.08, 1);
    const roadColor = scenarioMode === 'optimized' ? 0x16a34a : mine.rainfallMm > 120 ? 0xd97706 : 0x475569;
    const roadMat = new THREE.MeshStandardMaterial({ color: roadColor, roughness: 0.8 });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    scene.add(roadMesh);
    disposables.push(roadGeo, roadMat);

    // Equipment Units as composite 3-part assets
    const clickables: THREE.Mesh[] = [];
    const mineEquip = equipment.filter((e) => e.mineId === mine.id);
    const displayUnits = mineEquip.length > 0 ? mineEquip : equipment.slice(0, 4);

    displayUnits.forEach((unit, idx) => {
      const uGroup = new THREE.Group();
      const px = -4 + (idx % 3) * 4.2;
      const pz = 3.5 + Math.floor(idx / 3) * 3.4;
      uGroup.position.set(px, 0, pz);

      const statusHex =
        scenarioMode === 'optimized' && unit.status === 'Breakdown'
          ? 0x16a34a
          : unit.status === 'Breakdown'
          ? 0xdc2626
          : unit.status === 'Maintenance'
          ? 0xd97706
          : 0x10b981;

      const chassisGeo = new THREE.BoxGeometry(1.5, 0.65, 1.0);
      const chassisMat = new THREE.MeshStandardMaterial({ color: statusHex, roughness: 0.4, metalness: 0.45 });
      const chassis = new THREE.Mesh(chassisGeo, chassisMat);
      chassis.position.y = 0.45;
      chassis.castShadow = !isSoftwareGl;
      chassis.userData = {
        label: `${unit.id} (${unit.name}) · ${scenarioMode === 'optimized' ? 'Optimized Active' : unit.status} · Avail ${unit.availabilityPct}% · Health ${unit.healthScore}/100`,
      };

      const cabGeo = new THREE.BoxGeometry(0.65, 0.55, 0.8);
      const cabMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.7 });
      const cab = new THREE.Mesh(cabGeo, cabMat);
      cab.position.set(0.3, 0.95, 0);

      const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 1.15, 12);
      wheelGeo.rotateX(Math.PI / 2);
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
      const w1 = new THREE.Mesh(wheelGeo, wheelMat);
      w1.position.set(-0.45, 0.24, 0);
      const w2 = new THREE.Mesh(wheelGeo, wheelMat);
      w2.position.set(0.45, 0.24, 0);

      uGroup.add(chassis, cab, w1, w2);
      scene.add(uGroup);
      clickables.push(chassis);
      disposables.push(chassisGeo, chassisMat, cabGeo, cabMat, wheelGeo, wheelMat);
    });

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
        if (state === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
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

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickables, false);
      if (hits.length > 0 && hits[0].object.userData.label) {
        setSelectedUnit(hits[0].object.userData.label);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    presetRef.current = (preset) => {
      if (preset === 'overview') {
        camera.position.set(18, 13, 19);
        controls.target.set(0, 0, 0);
      } else if (preset === 'crusher') {
        camera.position.set(15, 7, 9);
        controls.target.set(7.5, 1, 2);
      } else {
        camera.position.set(-14, 9, 8);
        controls.target.set(-6, 1, -4);
      }
      requestRender();
    };

    const onResize = () => {
      if (!container || disposed) return;
      const nw = container.clientWidth || 800;
      const nh = container.clientHeight || 420;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) renderer.compile(scene, camera);
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      env.dispose();
      renderer.dispose();
    };
  }, [mine, equipment, scenarioMode]);

  return (
    <div className="relative w-full h-[430px] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#0B1120]">
      <div ref={mountRef} className="w-full h-full" />

      <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 z-10">
        <div className="pointer-events-auto bg-slate-900/90 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-slate-100">
          <span className="font-semibold">{mine.name} Twin</span>
          <span className="text-slate-400 mx-2">·</span>
          <span className={scenarioMode === 'optimized' ? 'text-emerald-400 font-mono' : 'text-amber-400 font-mono'}>
            {scenarioMode === 'optimized' ? 'Optimized Dispatch Mode' : 'Live Baseline Telemetry'}
          </span>
        </div>
        {selectedUnit && (
          <div className="pointer-events-auto bg-slate-900/95 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-slate-100 font-mono">
            {selectedUnit}
          </div>
        )}
      </div>

      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(620px,94%)] z-10 flex flex-col items-center">
        <button
          onClick={() => setDockOpen((v) => !v)}
          className="px-3 py-1 rounded-t-md bg-slate-900/95 border border-b-0 border-slate-700 text-[11px] font-medium text-slate-200 flex items-center gap-1.5"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? 'Hide Twin Controls' : 'Show Twin Controls'}
        </button>
        {dockOpen && (
          <div className="w-full bg-slate-900/95 border border-slate-700 rounded-lg px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-200">
            <div className="flex items-center gap-1.5">
              {(['overview', 'pit', 'crusher'] as const).map((preset) => (
                <button
                  key={preset}
                  onClick={() => {
                    setCameraPreset(preset);
                    presetRef.current(preset);
                  }}
                  className={`px-2.5 py-1 rounded text-xs capitalize transition-colors ${
                    cameraPreset === preset
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {preset === 'pit' ? 'Pit / Stopes' : preset}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-emerald-500 rounded-xs inline-block" /> Active
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-amber-500 rounded-xs inline-block" /> Maintenance
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-red-600 rounded-xs inline-block" /> Breakdown
              </span>
              <button
                onClick={() => {
                  setCameraPreset('overview');
                  presetRef.current('overview');
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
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
