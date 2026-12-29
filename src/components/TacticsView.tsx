import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw, Save } from 'lucide-react';
import { FORMATIONS, DEFAULT_STARTERS_442 } from '../data/seedData';
import type { FormationKey, PitchCoord, Player, TacticalLineup } from '../types/club';

interface TacticsViewProps {
  players: Player[];
  savedLineups: TacticalLineup[];
  isSignedIn: boolean;
  isAdmin: boolean;
  onSaveLineup: (lineup: Omit<TacticalLineup, 'ownerId'>) => Promise<void>;
  onSignIn: () => void;
}

const PITCH_W = 14;
const PITCH_L = 20;

// Module-scope reusable math helpers (zero GC inside animation loop)
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _intersect = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();

type CameraPreset = 'broadcast' | 'overhead' | 'touchline' | 'behindGoal';

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number]; label: string }> = {
  broadcast: { pos: [0, 15.5, 19], target: [0, 0, 0.5], label: 'Broadcast' },
  overhead: { pos: [0, 25, 2.2], target: [0, 0, 0], label: 'Overhead' },
  touchline: { pos: [17, 7.5, 11], target: [0, 0, 0], label: 'Touchline' },
  behindGoal: { pos: [0, 8.5, 22], target: [0, 0, -2], label: 'Behind Goal' },
};

function createTurfTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1440;
  const ctx = canvas.getContext('2d')!;

  // Dark night stadium manicured emerald turf stripes
  const stripes = 14;
  const sh = canvas.height / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#113a25' : '#0e3120';
    ctx.fillRect(0, i * sh, canvas.width, sh);
  }

  // Subtle turf grain
  ctx.fillStyle = 'rgba(255,255,255,0.015)';
  for (let i = 0; i < 4500; i++) {
    ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 2);
  }

  // Crisp pitch lines
  ctx.strokeStyle = 'rgba(235, 240, 248, 0.82)';
  ctx.lineWidth = 5;
  const padX = 56;
  const padY = 56;
  const pw = canvas.width - padX * 2;
  const ph = canvas.height - padY * 2;
  ctx.strokeRect(padX, padY, pw, ph);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(padX, canvas.height / 2);
  ctx.lineTo(canvas.width - padX, canvas.height / 2);
  ctx.stroke();

  // Center circle & subtle dragon ring
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 126, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.strokeStyle = 'rgba(217, 30, 54, 0.42)';
  ctx.lineWidth = 6;
  ctx.arc(canvas.width / 2, canvas.height / 2, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.strokeStyle = 'rgba(124, 58, 237, 0.36)';
  ctx.lineWidth = 3;
  ctx.arc(canvas.width / 2, canvas.height / 2, 46, 0, Math.PI * 2);
  ctx.stroke();

  // Reset line style
  ctx.strokeStyle = 'rgba(235, 240, 248, 0.82)';
  ctx.lineWidth = 5;
  ctx.fillStyle = 'rgba(235, 240, 248, 0.88)';
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 7, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes
  const boxW = 540;
  const boxH = 220;
  ctx.strokeRect((canvas.width - boxW) / 2, padY, boxW, boxH);
  ctx.strokeRect((canvas.width - boxW) / 2, canvas.height - padY - boxH, boxW, boxH);

  // 6-yard boxes
  const sBoxW = 240;
  const sBoxH = 84;
  ctx.strokeRect((canvas.width - sBoxW) / 2, padY, sBoxW, sBoxH);
  ctx.strokeRect((canvas.width - sBoxW) / 2, canvas.height - padY - sBoxH, sBoxW, sBoxH);

  // Penalty arcs
  ctx.beginPath();
  ctx.arc(canvas.width / 2, padY + 150, 96, 0.25 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height - padY - 150, 96, 1.25 * Math.PI, 1.75 * Math.PI);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPlayerSprite(player: Player, roleLabel: string, selected: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Dark sleek backing plate
  ctx.fillStyle = selected ? 'rgba(217, 30, 54, 0.94)' : 'rgba(9, 9, 14, 0.9)';
  ctx.strokeStyle = selected ? '#ffffff' : 'rgba(200, 205, 214, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(12, 14, 232, 68, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 28px Oswald, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`#${player.number}  ${player.shortName.slice(0, 12).toUpperCase()}`, 128, 46);

  ctx.fillStyle = selected ? '#ffe4e8' : '#a8b0be';
  ctx.font = '600 18px Plus Jakarta Sans, sans-serif';
  ctx.fillText(`${roleLabel} · OVR ${player.rating}`, 128, 71);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGoalGroup(): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0xe6eaf2, metalness: 0.72, roughness: 0.25 });
  const netMat = new THREE.MeshStandardMaterial({
    color: 0xc8cdd6,
    transparent: true,
    opacity: 0.22,
    wireframe: true,
    roughness: 0.8,
  });

  const postGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.05, 10);
  const leftPost = new THREE.Mesh(postGeo, postMat);
  leftPost.position.set(-1.6, 0.525, 0);
  const rightPost = new THREE.Mesh(postGeo, postMat);
  rightPost.position.set(1.6, 0.525, 0);

  const crossGeo = new THREE.CylinderGeometry(0.05, 0.05, 3.25, 10);
  crossGeo.rotateZ(Math.PI / 2);
  const crossbar = new THREE.Mesh(crossGeo, postMat);
  crossbar.position.set(0, 1.05, 0);

  const net = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, 0.75, 12, 4, 4), netMat);
  net.position.set(0, 0.525, -0.38);

  g.add(leftPost, rightPost, crossbar, net);
  return g;
}

export function TacticsView({
  players,
  savedLineups,
  isSignedIn,
  isAdmin,
  onSaveLineup,
  onSignIn,
}: TacticsViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [formation, setFormation] = useState<FormationKey>('4-4-2');
  const [starters, setStarters] = useState<string[]>(() => {
    const ids = new Set(players.map((p) => p.id));
    const base = DEFAULT_STARTERS_442.filter((id) => ids.has(id));
    for (const p of players) {
      if (base.length >= 11) break;
      if (!base.includes(p.id)) base.push(p.id);
    }
    return base.slice(0, 11);
  });
  const [positions, setPositions] = useState<Record<string, PitchCoord>>(() => {
    const map: Record<string, PitchCoord> = {};
    FORMATIONS['4-4-2'].coords.forEach((c, idx) => {
      const pid = DEFAULT_STARTERS_442[idx];
      if (pid) map[pid] = { ...c };
    });
    return map;
  });

  const [selectedStarterId, setSelectedStarterId] = useState<string | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('broadcast');
  const [dockOpen, setDockOpen] = useState(true);
  const [lineupName, setLineupName] = useState('Shihal Matchday XI');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const playerMap = useMemo(() => {
    const m = new Map<string, Player>();
    players.forEach((p) => m.set(p.id, p));
    return m;
  }, [players]);

  const substitutes = useMemo(
    () => players.filter((p) => !starters.includes(p.id)),
    [players, starters]
  );

  // Refs synced for the Three.js instance (prevents canvas teardown on state changes)
  const startersRef = useRef(starters);
  const positionsRef = useRef(positions);
  const formationRef = useRef(formation);
  const selectedRef = useRef(selectedStarterId);
  const playerMapRef = useRef(playerMap);
  const syncTokensRef = useRef<(() => void) | null>(null);
  const moveCameraRef = useRef<((preset: CameraPreset) => void) | null>(null);

  useEffect(() => {
    startersRef.current = starters;
    positionsRef.current = positions;
    formationRef.current = formation;
    selectedRef.current = selectedStarterId;
    playerMapRef.current = playerMap;
    syncTokensRef.current?.();
  }, [starters, positions, formation, selectedStarterId, playerMap]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let isSoftwareGl = false;
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) {
        setWebglUnavailable(true);
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x06060b);
    scene.fog = new THREE.FogExp2(0x06060b, 0.014);

    const w = container.clientWidth || 960;
    const h = container.clientHeight || 540;
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.5, 120);
    camera.position.set(...CAMERA_PRESETS.broadcast.pos);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    if (!isSoftwareGl) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    }

    // Studio & stadium lighting rig
    const hemi = new THREE.HemisphereLight(0xc8d8ff, 0x1a0b15, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 1.85);
    keyLight.position.set(12, 22, 14);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 16;
    keyLight.shadow.camera.bottom = -16;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const crimsonRim = new THREE.DirectionalLight(0xd91e36, 1.1);
    crimsonRim.position.set(-16, 10, -14);
    scene.add(crimsonRim);

    const violetRim = new THREE.DirectionalLight(0x7c3aed, 1.15);
    violetRim.position.set(16, 9, -12);
    scene.add(violetRim);

    // Outer stadium apron
    const apronMat = new THREE.MeshStandardMaterial({ color: 0x0b0b12, roughness: 0.88, metalness: 0.2 });
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), apronMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.04;
    apron.receiveShadow = true;
    scene.add(apron);

    // Pitch plane
    const turfTex = createTurfTexture(renderer.capabilities.getMaxAnisotropy());
    const pitchMat = new THREE.MeshStandardMaterial({
      map: turfTex,
      roughness: 0.84,
      metalness: 0.05,
    });
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(PITCH_W, PITCH_L), pitchMat);
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.y = 0;
    pitch.receiveShadow = true;
    scene.add(pitch);

    // LED perimeter ribbon boards (crimson + purple glow)
    const ledMatRed = new THREE.MeshStandardMaterial({
      color: 0xd91e36,
      emissive: 0xd91e36,
      emissiveIntensity: 0.9,
      roughness: 0.35,
      metalness: 0.4,
    });
    const ledMatPurple = new THREE.MeshStandardMaterial({
      color: 0x7c3aed,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.9,
      roughness: 0.35,
      metalness: 0.4,
    });

    const boardLongGeo = new THREE.BoxGeometry(0.22, 0.48, PITCH_L + 1.4);
    const boardShortGeo = new THREE.BoxGeometry(PITCH_W + 1.4, 0.48, 0.22);
    const leftBoard = new THREE.Mesh(boardLongGeo, ledMatRed);
    leftBoard.position.set(-PITCH_W / 2 - 0.7, 0.24, 0);
    const rightBoard = new THREE.Mesh(boardLongGeo, ledMatPurple);
    rightBoard.position.set(PITCH_W / 2 + 0.7, 0.24, 0);
    const northBoard = new THREE.Mesh(boardShortGeo, ledMatRed);
    northBoard.position.set(0, 0.24, -PITCH_L / 2 - 0.7);
    const southBoard = new THREE.Mesh(boardShortGeo, ledMatPurple);
    southBoard.position.set(0, 0.24, PITCH_L / 2 + 0.7);
    scene.add(leftBoard, rightBoard, northBoard, southBoard);

    // Subtle stadium tiered halo bowl silhouette around pitch
    const tierMat = new THREE.MeshStandardMaterial({ color: 0x101018, roughness: 0.75, metalness: 0.35 });
    const ringGeo = new THREE.TorusGeometry(18.5, 1.35, 10, 48);
    ringGeo.rotateX(Math.PI / 2);
    ringGeo.scale(0.85, 1, 1.08);
    const ring = new THREE.Mesh(ringGeo, tierMat);
    ring.position.y = 4.2;
    scene.add(ring);

    const haloMat = new THREE.MeshBasicMaterial({ color: 0xd91e36, transparent: true, opacity: 0.25 });
    const haloGeo = new THREE.TorusGeometry(17.1, 0.08, 8, 48);
    haloGeo.rotateX(Math.PI / 2);
    haloGeo.scale(0.85, 1, 1.08);
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.y = 4.65;
    scene.add(halo);

    // Goals
    const northGoal = createGoalGroup();
    northGoal.position.set(0, 0, -PITCH_L / 2 + 0.78);
    scene.add(northGoal);

    const southGoal = createGoalGroup();
    southGoal.rotation.y = Math.PI;
    southGoal.position.set(0, 0, PITCH_L / 2 - 0.78);
    scene.add(southGoal);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minPolarAngle = 0.12;
    controls.minDistance = 8;
    controls.maxDistance = 38;
    controls.target.set(...CAMERA_PRESETS.broadcast.target);

    // Coalesced on-demand renderer
    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let camTransitionActive = false;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      timerId = window.setTimeout(() => {
        if (!disposed) cb();
      }, 32);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      rafId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;

        if (camTransitionActive) {
          const dt = 0.016;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 6, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 6, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 6, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 6, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 6, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 6, dt);
          if (
            camera.position.distanceTo(_camGoalPos) < 0.08 &&
            controls.target.distanceTo(_camGoalTarget) < 0.05
          ) {
            camTransitionActive = false;
          } else {
            renderDirty = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (!disposed && renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      camTransitionActive = false;
    });

    moveCameraRef.current = (preset: CameraPreset) => {
      const cfg = CAMERA_PRESETS[preset];
      _camGoalPos.set(...cfg.pos);
      _camGoalTarget.set(...cfg.target);
      if (isSoftwareGl) {
        camera.position.copy(_camGoalPos);
        controls.target.copy(_camGoalTarget);
        camTransitionActive = false;
      } else {
        camTransitionActive = true;
      }
      requestRender();
    };

    // Player token container
    const tokensGroup = new THREE.Group();
    scene.add(tokensGroup);
    const hitMeshes: THREE.Mesh[] = [];
    const tokenGroups = new Map<string, THREE.Group>();

    const rebuildTokens = () => {
      // Clean previous tokens
      while (tokensGroup.children.length > 0) {
        const child = tokensGroup.children[0] as THREE.Group;
        tokensGroup.remove(child);
        child.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) {
            const m = o as THREE.Mesh;
            m.geometry?.dispose();
            const mat = m.material;
            if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
            else mat?.dispose();
          }
          if ((o as THREE.Sprite).isSprite) {
            const s = o as THREE.Sprite;
            s.material.map?.dispose();
            s.material.dispose();
          }
        });
      }
      hitMeshes.length = 0;
      tokenGroups.clear();

      const activeForm = FORMATIONS[formationRef.current];
      startersRef.current.forEach((pid, idx) => {
        const player = playerMapRef.current.get(pid);
        if (!player) return;
        const coord = positionsRef.current[pid] || activeForm.coords[idx] || { x: 0, z: 0 };
        const roleLabel = activeForm.roleLabels[idx] || player.position;
        const isSelected = selectedRef.current === pid;

        const grp = new THREE.Group();
        grp.position.set(coord.x * (PITCH_W * 0.43), 0, coord.z * (PITCH_L * 0.43));
        grp.userData.playerId = pid;

        // 1. Metallic base plinth flush on pitch
        const isGk = player.position === 'GK';
        const baseColor = isSelected ? 0xffffff : isGk ? 0x9353ff : 0xc8cdd6;
        const baseGeo = new THREE.CylinderGeometry(0.56, 0.64, 0.14, 24);
        const baseMat = new THREE.MeshStandardMaterial({
          color: baseColor,
          metalness: 0.78,
          roughness: 0.22,
        });
        const baseMesh = new THREE.Mesh(baseGeo, baseMat);
        baseMesh.position.y = 0.07;
        baseMesh.castShadow = !isSoftwareGl;
        baseMesh.userData.playerId = pid;
        grp.add(baseMesh);

        // 2. Sculpted jersey torso pawn
        const bodyColor = isSelected ? 0xef2e48 : isGk ? 0x7c3aed : 0xd91e36;
        const bodyGeo = new THREE.CylinderGeometry(0.32, 0.42, 0.76, 18);
        const bodyMat = new THREE.MeshStandardMaterial({
          color: bodyColor,
          roughness: 0.55,
          metalness: 0.18,
        });
        const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
        bodyMesh.position.y = 0.52;
        bodyMesh.castShadow = !isSoftwareGl;
        bodyMesh.userData.playerId = pid;
        grp.add(bodyMesh);

        // 3. Metallic crown / head sphere
        const headGeo = new THREE.SphereGeometry(0.24, 18, 16);
        const headMat = new THREE.MeshStandardMaterial({
          color: 0xe6e9ef,
          metalness: 0.45,
          roughness: 0.3,
        });
        const headMesh = new THREE.Mesh(headGeo, headMat);
        headMesh.position.y = 1.08;
        headMesh.castShadow = !isSoftwareGl;
        headMesh.userData.playerId = pid;
        grp.add(headMesh);

        // 4. Floating contact halo ring
        const ringGeoT = new THREE.RingGeometry(0.66, 0.78, 28);
        ringGeoT.rotateX(-Math.PI / 2);
        const ringMatT = new THREE.MeshBasicMaterial({
          color: isSelected ? 0xffffff : isGk ? 0x9353ff : 0xef2e48,
          transparent: true,
          opacity: isSelected ? 0.92 : 0.45,
          depthWrite: false,
        });
        const ringMesh = new THREE.Mesh(ringGeoT, ringMatT);
        ringMesh.position.y = 0.025;
        grp.add(ringMesh);

        // 5. Crisp canvas label sprite
        const spriteTex = createPlayerSprite(player, roleLabel, isSelected);
        const spriteMat = new THREE.SpriteMaterial({ map: spriteTex, transparent: true, depthTest: false });
        const sprite = new THREE.Sprite(spriteMat);
        sprite.scale.set(2.35, 0.88, 1);
        sprite.position.set(0, 1.92, 0);
        grp.add(sprite);

        // Invisible simplified hit proxy
        const hitMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.85, 0.85, 1.8, 10),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitMesh.position.y = 0.9;
        hitMesh.userData.playerId = pid;
        grp.add(hitMesh);
        hitMeshes.push(hitMesh);

        tokensGroup.add(grp);
        tokenGroups.set(pid, grp);
      });

      requestRender();
    };

    syncTokensRef.current = rebuildTokens;
    rebuildTokens();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Drag-and-drop Raycasting on ground plane
    let draggingId: string | null = null;
    let movedDuringDrag = false;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev: PointerEvent) => {
      updatePointer(ev);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const pid = hits[0].object.userData.playerId as string;
        draggingId = pid;
        movedDuringDrag = false;
        controls.enabled = false;
        renderer.domElement.style.cursor = 'grabbing';
        renderer.domElement.setPointerCapture(ev.pointerId);
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (!draggingId) return;
      updatePointer(ev);
      _raycaster.setFromCamera(_pointer, camera);
      if (_raycaster.ray.intersectPlane(_groundPlane, _intersect)) {
        const clampedX = THREE.MathUtils.clamp(_intersect.x, -PITCH_W * 0.43, PITCH_W * 0.43);
        const clampedZ = THREE.MathUtils.clamp(_intersect.z, -PITCH_L * 0.43, PITCH_L * 0.43);
        const grp = tokenGroups.get(draggingId);
        if (grp) {
          grp.position.set(clampedX, 0, clampedZ);
          movedDuringDrag = true;
          requestRender();
        }
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (!draggingId) return;
      const pid = draggingId;
      draggingId = null;
      controls.enabled = true;
      renderer.domElement.style.cursor = 'grab';
      try {
        renderer.domElement.releasePointerCapture(ev.pointerId);
      } catch {
        // ignore
      }

      if (movedDuringDrag) {
        const grp = tokenGroups.get(pid);
        if (grp) {
          const nx = Number((grp.position.x / (PITCH_W * 0.43)).toFixed(3));
          const nz = Number((grp.position.z / (PITCH_L * 0.43)).toFixed(3));
          setPositions((prev) => ({ ...prev, [pid]: { x: nx, z: nz } }));
        }
      } else {
        setSelectedStarterId((curr) => (curr === pid ? null : pid));
      }
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 960;
      const nh = container.clientHeight || 540;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      turfTex.dispose();
      scene.environment?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const applyFormation = (next: FormationKey) => {
    setFormation(next);
    const coords = FORMATIONS[next].coords;
    const mapped: Record<string, PitchCoord> = {};
    starters.forEach((pid, idx) => {
      if (coords[idx]) mapped[pid] = { ...coords[idx] };
    });
    setPositions(mapped);
  };

  const handleSwapWithSub = (subId: string) => {
    if (!selectedStarterId) return;
    const slotIdx = starters.indexOf(selectedStarterId);
    if (slotIdx === -1) return;
    const oldCoord = positions[selectedStarterId] || FORMATIONS[formation].coords[slotIdx];
    const nextStarters = [...starters];
    nextStarters[slotIdx] = subId;
    setStarters(nextStarters);
    setPositions((prev) => {
      const copy = { ...prev };
      delete copy[selectedStarterId];
      copy[subId] = { ...oldCoord };
      return copy;
    });
    setSelectedStarterId(subId);
  };

  const handleLoadLineup = (lineup: TacticalLineup) => {
    setFormation(lineup.formation);
    setStarters(lineup.starters);
    setPositions(lineup.positions);
    setLineupName(lineup.name);
    setSaveMessage(`Loaded "${lineup.name}"`);
    window.setTimeout(() => setSaveMessage(null), 2600);
  };

  const handleSave = async () => {
    if (!isSignedIn) {
      onSignIn();
      return;
    }
    setSaving(true);
    setSaveMessage(null);
    try {
      await onSaveLineup({
        id:
          lineupName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 50) || `lineup-${Date.now()}`,
        name: lineupName.trim() || `${formation} Tactical XI`,
        formation,
        starters,
        substitutes: substitutes.map((s) => s.id),
        positions,
        isOfficial: isAdmin,
      });
      setSaveMessage('Lineup saved to database.');
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Unable to save lineup.');
    } finally {
      setSaving(false);
    }
  };

  const selectedPlayer = selectedStarterId ? playerMap.get(selectedStarterId) : null;

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div className="space-y-1.5">
          <p className="text-xs text-[#8a92a0]">
            Interactive 3D Pitch · Drag Players Directly On Turf
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
            Tactical Board
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#9aa1ae]">
          <span>Click any pawn to substitute</span>
          <span>·</span>
          <span>Drag canvas to orbit</span>
        </div>
      </div>

      {/* 3D PITCH VIEWPORT — Unobstructed center, collapsible bottom dock */}
      <div className="relative rounded-sm overflow-hidden border border-white/12 bg-[#06060b] h-[520px] sm:h-[600px]">
        {/* Isolated WebGL mount container or interactive 2D pitch fallback */}
        {webglUnavailable ? (
          <div className="w-full h-full flex items-center justify-center p-6 bg-[radial-gradient(circle_at_50%_40%,#143825_0%,#091610_58%,#06060b_100%)]">
            <div className="relative w-full max-w-[420px] aspect-[7/10] border-2 border-white/50 rounded-sm bg-[#0f3422]/90">
              <div className="absolute left-0 right-0 top-1/2 h-[1px] bg-white/40" />
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border border-white/40" />
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-44 h-16 border-x border-b border-white/40" />
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-44 h-16 border-x border-t border-white/40" />
              {starters.map((pid, idx) => {
                const p = playerMap.get(pid);
                if (!p) return null;
                const coord = positions[pid] || FORMATIONS[formation].coords[idx] || { x: 0, z: 0 };
                const leftPct = 50 + coord.x * 42;
                const topPct = 50 + coord.z * 42;
                const isSelected = selectedStarterId === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => setSelectedStarterId(isSelected ? null : pid)}
                    style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-transform ${isSelected ? 'scale-110 z-10' : 'hover:scale-105'}`}
                  >
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center font-mono text-xs font-bold border ${isSelected ? 'bg-[#ef2e48] border-white text-white' : p.position === 'GK' ? 'bg-[#7c3aed] border-white/70 text-white' : 'bg-[#d91e36] border-white/60 text-white'}`}>
                      {p.number}
                    </span>
                    <span className="mt-1 px-1.5 py-0.5 text-[10px] font-semibold bg-[#09090e]/90 text-white rounded-sm whitespace-nowrap">
                      {p.shortName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div ref={mountRef} className="w-full h-full" />
        )}

        {/* Minimal Top-Left HUD Badge (Solid rgba, no backdrop-filter over WebGL) */}
        <div className="absolute top-4 left-4 pointer-events-none px-3.5 py-2 rounded-sm bg-[#09090e]/90 border border-white/12">
          <p className="font-display text-lg font-bold text-white leading-none">
            {FORMATIONS[formation].label}
          </p>
          <p className="text-[11px] text-[#a2aab8] mt-1">
            {selectedPlayer
              ? `Selected: #${selectedPlayer.number} ${selectedPlayer.shortName} — pick a substitute below`
              : '11 Starters Active · Drag any player token to reposition'}
          </p>
        </div>

        {/* Collapsible Unified Bottom Control Dock */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[min(920px,94%)] flex flex-col items-center">
          <button
            onClick={() => setDockOpen((v) => !v)}
            className="mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-[#c8cdd6] bg-[#0a0a11]/92 border border-white/15 rounded-sm cursor-pointer"
          >
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span>{dockOpen ? 'Hide Controls' : 'Show Controls'}</span>
          </button>

          {dockOpen && (
            <div className="w-full bg-[#0a0a11]/92 border border-white/15 rounded-sm px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              {/* Formation Tabs */}
              <div className="flex items-center gap-1">
                {(Object.keys(FORMATIONS) as FormationKey[]).map((key) => (
                  <button
                    key={key}
                    onClick={() => applyFormation(key)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                      formation === key
                        ? 'bg-[#d91e36] text-white'
                        : 'text-[#9aa1ae] hover:text-white bg-white/[0.04]'
                    }`}
                  >
                    {key}
                  </button>
                ))}
                <button
                  onClick={() => applyFormation(formation)}
                  className="p-1.5 text-[#9aa1ae] hover:text-white bg-white/[0.04] rounded-sm cursor-pointer"
                  title="Reset positions"
                  aria-label="Reset player positions"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Camera Presets */}
              <div className="flex items-center gap-1">
                {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((preset) => (
                  <button
                    key={preset}
                    onClick={() => {
                      setCameraPreset(preset);
                      moveCameraRef.current?.(preset);
                    }}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                      cameraPreset === preset
                        ? 'bg-[#7c3aed] text-white'
                        : 'text-[#9aa1ae] hover:text-white bg-white/[0.04]'
                    }`}
                  >
                    {CAMERA_PRESETS[preset].label}
                  </button>
                ))}
              </div>

              {/* Save Lineup Control */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={lineupName}
                  onChange={(e) => setLineupName(e.target.value)}
                  maxLength={60}
                  placeholder="Lineup name"
                  className="px-2.5 py-1.5 text-xs bg-white/[0.05] border border-white/12 rounded-sm text-white w-36 focus:outline-none focus:border-[#d91e36]"
                />
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSignedIn ? (saving ? 'Saving...' : 'Save XI') : 'Sign In to Save'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {saveMessage && (
        <p className="text-xs text-[#c8cdd6] bg-[#12121b] border border-white/12 rounded-sm px-4 py-2.5">
          {saveMessage}
        </p>
      )}

      {/* Starting XI & Substitutes Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-[#0e0e15] border border-white/[0.08] rounded-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-white">Starting XI</h2>
            <span className="text-xs text-[#8a92a0]">Select slot to swap</span>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {starters.map((pid, idx) => {
              const p = playerMap.get(pid);
              if (!p) return null;
              const active = selectedStarterId === pid;
              return (
                <button
                  key={pid}
                  onClick={() => setSelectedStarterId(active ? null : pid)}
                  className={`w-full flex items-center justify-between py-2.5 px-2 text-left transition-colors rounded-sm cursor-pointer ${
                    active ? 'bg-[#d91e36]/20 text-white' : 'hover:bg-white/[0.04] text-[#c8cdd6]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs text-[#8a92a0] w-9">
                      {FORMATIONS[formation].roleLabels[idx]}
                    </span>
                    <span className="font-mono text-xs text-white w-7 tabular-nums">#{p.number}</span>
                    <span className="text-sm font-medium text-white truncate">{p.name}</span>
                  </div>
                  <span className="font-mono text-xs text-[#9aa1ae] tabular-nums">{p.rating}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 bg-[#0e0e15] border border-white/[0.08] rounded-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-white">
              Substitutes ({substitutes.length})
            </h2>
            <span className="text-xs text-[#8a92a0]">
              {selectedPlayer ? `Swapping for ${selectedPlayer.shortName}` : 'Click a starter first'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[380px] overflow-y-auto pr-1">
            {substitutes.map((p) => (
              <button
                key={p.id}
                onClick={() => handleSwapWithSub(p.id)}
                disabled={!selectedStarterId}
                className="flex items-center justify-between px-3 py-2 text-left bg-white/[0.03] border border-white/[0.07] hover:border-[#7c3aed] disabled:opacity-55 disabled:cursor-not-allowed rounded-sm transition-colors cursor-pointer"
              >
                <div className="min-w-0 pr-2">
                  <p className="text-xs font-medium text-white truncate">#{p.number} {p.shortName}</p>
                  <p className="text-[11px] text-[#8a92a0]">{p.position} · {p.nationality}</p>
                </div>
                <span className="font-mono text-xs text-[#c8cdd6] tabular-nums">{p.rating}</span>
              </button>
            ))}
          </div>

          {savedLineups.length > 0 && (
            <div className="pt-4 border-t border-white/[0.08] space-y-2">
              <p className="text-xs font-semibold text-[#c8cdd6]">Saved Lineups (Database)</p>
              <div className="flex flex-wrap gap-2">
                {savedLineups.map((l) => (
                  <button
                    key={l.id}
                    onClick={() => handleLoadLineup(l)}
                    className="px-3 py-1.5 text-xs bg-white/[0.05] hover:bg-white/[0.12] border border-white/12 rounded-sm text-[#e2e6ee] cursor-pointer"
                  >
                    {l.name} · {l.formation}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
