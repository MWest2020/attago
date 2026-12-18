import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  HAIR_COLORS,
  OUTFIT_COLORS,
  SKIN_TONES,
} from '../data/translations';
import type {
  ExerciseAnimationId,
  FigureAppearance,
  Language,
} from '../types/calisthenics';
import {
  resolveThreeExerciseSpec,
  sampleThreePose,
  type MuscleZone,
  type ThreePose,
  type Vec3,
} from '../utils/threeAnimationEngine';

const MUSCLE_LABELS: Record<MuscleZone, { nl: string; en: string }> = {
  chest: { nl: 'Borst', en: 'Chest' },
  back: { nl: 'Rug', en: 'Back' },
  core: { nl: 'Core & Buik', en: 'Core & Abs' },
  hips: { nl: 'Heupen & Billen', en: 'Hips & Glutes' },
  legs: { nl: 'Benen (Quads)', en: 'Legs (Quads)' },
  arms: { nl: 'Schouders & Armen', en: 'Shoulders & Arms' },
};

// Reusable scratch math objects (zero per-frame GC allocations)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _vForward = new THREE.Vector3();
const _vRight = new THREE.Vector3();
const _vOrthoUp = new THREE.Vector3();
const _matBasis = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _camGoal = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/** Procedural dark concrete studio floor albedo & bump texture */
function createStudioFloorTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;
  ctx.fillStyle = '#141813';
  ctx.fillRect(0, 0, size, size);

  // Subtle concrete grain & soft studio tile seams
  for (let i = 0; i < 1800; i++) {
    const x = (i * 73) % size;
    const y = (i * 137 + Math.floor(i / 17) * 29) % size;
    const v = 18 + (i % 14);
    ctx.fillStyle = `rgb(${v}, ${v + 3}, ${v - 1})`;
    ctx.fillRect(x, y, 2 + (i % 3), 2 + ((i * 3) % 3));
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, size - 1, size - 1);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 8);
  map.anisotropy = maxAnisotropy;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1600; i++) {
    const x = (i * 97) % size;
    const y = (i * 53 + Math.floor(i / 13) * 19) % size;
    const g = 112 + (i % 32);
    bctx.fillStyle = `rgb(${g},${g},${g})`;
    bctx.fillRect(x, y, 2, 2);
  }
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 8);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/** Soft radial ground contact shadow texture */
function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Sculpted anatomical limb profile using LatheGeometry (unit height -0.5 .. +0.5 along Y) */
function createSculptedLimbGeometry(
  rStart: number,
  rPeak: number,
  rEnd: number,
  peakRatio = 0.36,
  radialSegments = 20
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const capFrac = 0.14;
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps; // 0 = bottom (a), 1 = top (b)
    const y = u - 0.5;
    let r: number;
    if (u <= capFrac) {
      const s = 1 - u / capFrac;
      r = rStart * Math.sqrt(Math.max(0, 1 - s * s));
    } else if (u >= 1 - capFrac) {
      const s = (u - (1 - capFrac)) / capFrac;
      r = rEnd * Math.sqrt(Math.max(0, 1 - s * s));
    } else {
      const bodyU = (u - capFrac) / (1 - capFrac * 2);
      const base = THREE.MathUtils.lerp(rStart, rEnd, bodyU);
      const bulge =
        Math.exp(-Math.pow((bodyU - peakRatio) / 0.32, 2)) * (rPeak - base);
      r = Math.max(0.008, base + bulge);
    }
    pts.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(pts, radialSegments);
  geo.computeVertexNormals();
  return geo;
}

/** Aligns a unit-height Y-axis sculpted mesh between 3D points `a` and `b` */
function orientSegment(
  mesh: THREE.Object3D,
  a: Vec3,
  b: Vec3,
  thicknessX = 1,
  thicknessZ = 1,
  extendFactor = 1.08
) {
  _vA.set(a.x, a.y, a.z);
  _vB.set(b.x, b.y, b.z);
  _vDir.subVectors(_vB, _vA);
  const length = Math.max(0.02, _vDir.length());
  _vMid.addVectors(_vA, _vB).multiplyScalar(0.5);
  mesh.position.copy(_vMid);
  _vDir.divideScalar(length);
  _quat.setFromUnitVectors(_vUp, _vDir);
  mesh.quaternion.copy(_quat);
  mesh.scale.set(thicknessX, length * extendFactor, thicknessZ);
}

/** Orients a sculpted torso/pelvis box-like group with spine up & explicit facing forward */
function orientTorsoFrame(
  obj: THREE.Object3D,
  bottom: Vec3,
  top: Vec3,
  facing: 1 | -1,
  scaleX: number,
  scaleZ: number
) {
  _vA.set(bottom.x, bottom.y, bottom.z);
  _vB.set(top.x, top.y, top.z);
  _vDir.subVectors(_vB, _vA);
  const length = Math.max(0.05, _vDir.length());
  _vMid.addVectors(_vA, _vB).multiplyScalar(0.5);
  obj.position.copy(_vMid);

  _vOrthoUp.copy(_vDir).divideScalar(length);
  // World right axis along +Z (athlete's right side when facing +X)
  _vRight.set(0, 0, facing);
  _vForward.crossVectors(_vOrthoUp, _vRight);
  if (_vForward.lengthSq() < 1e-4) {
    _vForward.set(facing, 0, 0);
  } else {
    _vForward.normalize();
  }
  _vRight.crossVectors(_vForward, _vOrthoUp).normalize();

  // Basis: local +X = forward, local +Y = spine up, local +Z = athlete right
  _matBasis.makeBasis(_vForward, _vOrthoUp, _vRight);
  obj.quaternion.setFromRotationMatrix(_matBasis);
  obj.scale.set(scaleX, length, scaleZ);
}

interface ThreeExerciseStageProps {
  animationId: ExerciseAnimationId;
  appearance: FigureAppearance;
  lang: Language;
  showMuscles: boolean;
  isPaused: boolean;
  speed: number;
  restartToken: number;
  fillContainer: boolean;
  interactiveOrbit?: boolean;
}

export function ThreeExerciseStage({
  animationId,
  appearance,
  lang,
  showMuscles,
  isPaused,
  speed,
  restartToken,
  fillContainer,
  interactiveOrbit = true,
}: ThreeExerciseStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const phaseLabelRef = useRef<HTMLSpanElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const spec = resolveThreeExerciseSpec(animationId);

  const stateRef = useRef({
    animationId,
    appearance,
    lang,
    showMuscles,
    isPaused,
    speed,
    restartToken,
    interactiveOrbit,
  });
  stateRef.current = {
    animationId,
    appearance,
    lang,
    showMuscles,
    isPaused,
    speed,
    restartToken,
    interactiveOrbit,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0d100c);
    scene.fog = new THREE.FogExp2(0x0d100c, 0.082);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.42;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 30);
    const initialSpec = resolveThreeExerciseSpec(stateRef.current.animationId);
    camera.position.set(
      initialSpec.cameraPos.x,
      initialSpec.cameraPos.y,
      initialSpec.cameraPos.z
    );
    const currentCamTarget = new THREE.Vector3(
      initialSpec.cameraTarget.x,
      initialSpec.cameraTarget.y,
      initialSpec.cameraTarget.z
    );
    camera.lookAt(currentCamTarget);

    // 3-point warm/cool studio lighting rig (<= 1 shadow caster)
    const hemi = new THREE.HemisphereLight(0x9bb2c4, 0x161b14, 0.48);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe9cf, 2.05);
    keyLight.position.set(2.5, 4.3, 2.9);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -2.2;
    keyLight.shadow.camera.right = 2.2;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -1.6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    // Warm Attago studio rim light carving crisp muscular silhouette
    const rimLight = new THREE.DirectionalLight(0xffa458, 1.45);
    rimLight.position.set(-2.4, 2.9, -2.2);
    scene.add(rimLight);

    // Subtle cool side fill so shaded limbs keep sculpted 3D form
    const fillLight = new THREE.DirectionalLight(0x6e95b5, 0.4);
    fillLight.position.set(-2.6, 1.3, 2.2);
    scene.add(fillLight);

    // Studio environment: procedural concrete floor + grounded olive mat + subtle gym rack backdrop
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const { map: floorMap, bumpMap: floorBump } =
      createStudioFloorTextures(maxAniso);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: floorMap,
      bumpMap: floorBump,
      bumpScale: 0.012,
      roughness: 0.86,
      metalness: 0.06,
    });
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Olive-charcoal rubber training mat (offset Y = 0.012 so zero Z-fighting)
    const matGroup = new THREE.Group();
    const matBodyMat = new THREE.MeshStandardMaterial({
      color: 0x2f3a29,
      roughness: 0.88,
      metalness: 0.02,
    });
    const matTrimMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.5,
      metalness: 0.1,
    });
    const matMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.022, 0.94),
      matBodyMat
    );
    matMesh.position.y = 0.011;
    matMesh.receiveShadow = true;
    matGroup.add(matMesh);

    const matAccent = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.024, 0.86),
      matTrimMat
    );
    matAccent.position.set(0.98, 0.012, 0);
    matGroup.add(matAccent);
    scene.add(matGroup);

    // Soft contact shadow disc directly over mat
    const contactShadowTex = createContactShadowTexture();
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.9),
      contactShadowMat
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.026;
    scene.add(contactShadow);

    // Subtle dark gym studio power-rack far in background fog (high pull-up bar never crosses head)
    const studioRackGroup = new THREE.Group();
    const rackSteelMat = new THREE.MeshStandardMaterial({
      color: 0x181c17,
      roughness: 0.52,
      metalness: 0.65,
    });
    const barSteelMat = new THREE.MeshStandardMaterial({
      color: 0x3b423c,
      roughness: 0.36,
      metalness: 0.78,
    });
    const postGeo = new THREE.BoxGeometry(0.075, 2.8, 0.075);
    for (const px of [-1.7, 1.7]) {
      const post = new THREE.Mesh(postGeo, rackSteelMat);
      post.position.set(px, 1.4, -2.95);
      studioRackGroup.add(post);
    }
    const crossBeam = new THREE.Mesh(
      new THREE.BoxGeometry(3.48, 0.075, 0.075),
      rackSteelMat
    );
    crossBeam.position.set(0, 2.65, -2.95);
    studioRackGroup.add(crossBeam);

    const bgBarbell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 3.35, 12),
      barSteelMat
    );
    bgBarbell.rotation.z = Math.PI / 2;
    bgBarbell.position.set(0, 2.28, -2.9);
    studioRackGroup.add(bgBarbell);
    scene.add(studioRackGroup);

    // Exercise-specific composite 3D props
    const benchGroup = new THREE.Group();
    const benchPadMat = new THREE.MeshStandardMaterial({
      color: 0x222620,
      roughness: 0.74,
      metalness: 0.05,
    });
    const benchPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.08, 0.74),
      benchPadMat
    );
    benchPad.position.set(0.56, 0.4, 0);
    benchPad.castShadow = !isSoftwareGl;
    benchPad.receiveShadow = true;
    benchGroup.add(benchPad);
    for (const lx of [0.39, 0.73]) {
      for (const lz of [-0.3, 0.3]) {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.045, 0.38, 0.045),
          rackSteelMat
        );
        leg.position.set(lx, 0.19, lz);
        benchGroup.add(leg);
      }
    }
    scene.add(benchGroup);

    const rowBarGroup = new THREE.Group();
    for (const bz of [-0.62, 0.62]) {
      const upright = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 1.24, 0.06),
        rackSteelMat
      );
      upright.position.set(-0.34, 0.62, bz);
      rowBarGroup.add(upright);
    }
    const rowBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 1.32, 14),
      barSteelMat
    );
    rowBar.rotation.x = Math.PI / 2;
    rowBar.position.set(-0.34, 1.11, 0);
    rowBarGroup.add(rowBar);
    scene.add(rowBarGroup);

    const kettlebellGroup = new THREE.Group();
    const kbBodyMat = new THREE.MeshStandardMaterial({
      color: 0x1a1e19,
      roughness: 0.44,
      metalness: 0.62,
    });
    const kbSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 20, 16),
      kbBodyMat
    );
    kbSphere.position.set(0, -0.14, 0);
    kbSphere.castShadow = !isSoftwareGl;
    kettlebellGroup.add(kbSphere);

    const kbRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.112, 0.011, 10, 24),
      matTrimMat
    );
    kbRing.rotation.x = Math.PI / 2;
    kbRing.position.set(0, -0.135, 0);
    kettlebellGroup.add(kbRing);

    const kbHandle = new THREE.Mesh(
      new THREE.TorusGeometry(0.072, 0.017, 10, 20, Math.PI * 1.25),
      barSteelMat
    );
    kbHandle.rotation.z = -Math.PI * 0.125;
    kbHandle.position.set(0, -0.02, 0);
    kettlebellGroup.add(kbHandle);
    scene.add(kettlebellGroup);

    /* ========================================================================
     * COMPOSITE SCULPTED 3D ATHLETE RIG (PBR Skin, Outfit, Hair, Shoes, Glowing Muscles)
     * ====================================================================== */
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xd9a787,
      roughness: 0.56,
      metalness: 0.02,
    });
    const topMat = new THREE.MeshStandardMaterial({
      color: 0x556b46,
      roughness: 0.84,
      metalness: 0.0,
    });
    const bottomMat = new THREE.MeshStandardMaterial({
      color: 0x262b25,
      roughness: 0.82,
      metalness: 0.02,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x2a1d14,
      roughness: 0.68,
      metalness: 0.05,
    });
    const shoeUpperMat = new THREE.MeshStandardMaterial({
      color: 0x1d211c,
      roughness: 0.64,
      metalness: 0.05,
    });
    const shoeSoleMat = new THREE.MeshStandardMaterial({
      color: 0xdbe0d7,
      roughness: 0.42,
      metalness: 0.02,
    });
    const muscleGlowMat = new THREE.MeshStandardMaterial({
      color: 0xff6b24,
      emissive: 0xff5200,
      emissiveIntensity: 1.55,
      roughness: 0.3,
      metalness: 0.0,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });

    const athleteGroup = new THREE.Group();
    scene.add(athleteGroup);

    // Sculpted Torso (Ribcage/Chest + Collar Yoke + Waist + Pelvis/Shorts + Glowing Muscle Shells)
    const torsoGroup = new THREE.Group();
    const chestGeo = createSculptedLimbGeometry(0.106, 0.156, 0.142, 0.72, 24);
    const chestMesh = new THREE.Mesh(chestGeo, topMat);
    chestMesh.scale.set(0.95, 1.06, 1.05);
    chestMesh.castShadow = !isSoftwareGl;
    chestMesh.receiveShadow = true;
    torsoGroup.add(chestMesh);

    // Smooth sculpted shoulder-collar yoke blending torso into shoulders & neck
    const yokeMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.082, 0.24, 10, 16),
      topMat
    );
    yokeMesh.rotation.x = Math.PI / 2;
    yokeMesh.position.set(0, 0.43, 0);
    yokeMesh.scale.set(0.92, 1.0, 0.78);
    yokeMesh.castShadow = !isSoftwareGl;
    torsoGroup.add(yokeMesh);

    // Sculpted athletic lower-waist / pelvis shorts
    const pelvisGeo = createSculptedLimbGeometry(0.118, 0.136, 0.118, 0.45, 22);
    const pelvisMesh = new THREE.Mesh(pelvisGeo, bottomMat);
    pelvisMesh.position.y = -0.35;
    pelvisMesh.scale.set(1.02, 0.46, 1.04);
    pelvisMesh.castShadow = !isSoftwareGl;
    torsoGroup.add(pelvisMesh);

    // Glowing anatomical overlays hugging torso contours cleanly
    const chestGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.112, 16, 12),
      muscleGlowMat
    );
    chestGlow.position.set(0.068, 0.22, 0);
    chestGlow.scale.set(0.55, 0.8, 1.15);
    torsoGroup.add(chestGlow);

    const backGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 16, 12),
      muscleGlowMat
    );
    backGlow.position.set(-0.068, 0.14, 0);
    backGlow.scale.set(0.52, 1.2, 1.08);
    torsoGroup.add(backGlow);

    const coreGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.106, 16, 12),
      muscleGlowMat
    );
    coreGlow.position.set(0.062, -0.08, 0);
    coreGlow.scale.set(0.48, 1.08, 0.9);
    torsoGroup.add(coreGlow);

    const hipsGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.112, 16, 12),
      muscleGlowMat
    );
    hipsGlow.position.set(-0.042, -0.38, 0);
    hipsGlow.scale.set(0.62, 0.72, 1.14);
    torsoGroup.add(hipsGlow);

    athleteGroup.add(torsoGroup);

    // Connected Sculpted Neck (spans seamlessly from upper chest into skull base)
    const neckGeo = createSculptedLimbGeometry(0.056, 0.052, 0.048, 0.45, 16);
    const neckMesh = new THREE.Mesh(neckGeo, skinMat);
    neckMesh.castShadow = !isSoftwareGl;
    athleteGroup.add(neckMesh);

    const headGroup = new THREE.Group();
    const cranium = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 20, 18),
      skinMat
    );
    cranium.scale.set(1.06, 1.14, 0.94);
    cranium.castShadow = !isSoftwareGl;
    headGroup.add(cranium);

    const jaw = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 16, 12),
      skinMat
    );
    jaw.position.set(0.044, -0.054, 0);
    jaw.scale.set(1.02, 0.88, 0.82);
    headGroup.add(jaw);

    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    hairCap.position.set(-0.014, 0.018, 0);
    hairCap.rotation.z = 0.24;
    hairCap.scale.set(1.06, 1.12, 0.98);
    headGroup.add(hairCap);

    // Female sculpted high ponytail (toggled by bodyType)
    const ponytailGroup = new THREE.Group();
    ponytailGroup.position.set(-0.11, 0.04, 0);
    const ponyBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.026, 0.008, 8, 14),
      matTrimMat
    );
    ponyBand.rotation.y = Math.PI / 2;
    ponytailGroup.add(ponyBand);
    const ponyTail = new THREE.Mesh(
      createSculptedLimbGeometry(0.016, 0.036, 0.026, 0.65, 12),
      hairMat
    );
    ponyTail.position.set(-0.055, -0.095, 0);
    ponyTail.rotation.z = -0.45;
    ponyTail.scale.set(1, 0.24, 1);
    ponytailGroup.add(ponyTail);
    headGroup.add(ponytailGroup);
    athleteGroup.add(headGroup);

    // Shared Sculpted Limb Geometries (sleek anatomical proportions)
    const upperArmGeo = createSculptedLimbGeometry(0.043, 0.055, 0.053, 0.62, 18);
    const forearmGeo = createSculptedLimbGeometry(0.03, 0.044, 0.04, 0.72, 16);
    const thighGeo = createSculptedLimbGeometry(0.058, 0.084, 0.082, 0.64, 20);
    const calfGeo = createSculptedLimbGeometry(0.035, 0.058, 0.053, 0.68, 18);
    const jointSphereGeo = new THREE.SphereGeometry(1, 16, 14);

    const makeMesh = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = !isSoftwareGl;
      m.receiveShadow = true;
      athleteGroup.add(m);
      return m;
    };

    const upperArmL = makeMesh(upperArmGeo, skinMat);
    const upperArmR = makeMesh(upperArmGeo, skinMat);
    const sleeveL = makeMesh(upperArmGeo, topMat);
    const sleeveR = makeMesh(upperArmGeo, topMat);
    const forearmL = makeMesh(forearmGeo, skinMat);
    const forearmR = makeMesh(forearmGeo, skinMat);

    const thighL = makeMesh(thighGeo, skinMat);
    const thighR = makeMesh(thighGeo, skinMat);
    const shortL = makeMesh(thighGeo, bottomMat);
    const shortR = makeMesh(thighGeo, bottomMat);
    const calfL = makeMesh(calfGeo, skinMat);
    const calfR = makeMesh(calfGeo, skinMat);

    // Seamless spherical shoulder, elbow, knee & hand joints
    const shoulderCapL = makeMesh(jointSphereGeo, topMat);
    const shoulderCapR = makeMesh(jointSphereGeo, topMat);
    const elbowJointL = makeMesh(jointSphereGeo, skinMat);
    const elbowJointR = makeMesh(jointSphereGeo, skinMat);
    const kneeJointL = makeMesh(jointSphereGeo, skinMat);
    const kneeJointR = makeMesh(jointSphereGeo, skinMat);
    const handL = makeMesh(jointSphereGeo, skinMat);
    const handR = makeMesh(jointSphereGeo, skinMat);

    // Glowing arm & leg muscle shells
    const armGlowL = makeMesh(upperArmGeo, muscleGlowMat);
    const armGlowR = makeMesh(upperArmGeo, muscleGlowMat);
    const legGlowL = makeMesh(thighGeo, muscleGlowMat);
    const legGlowR = makeMesh(thighGeo, muscleGlowMat);

    // Composite Athletic Training Shoes (Upper + Midsole + Orange Accent)
    const createShoe = () => {
      const g = new THREE.Group();
      const upper = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.075, 0.095),
        shoeUpperMat
      );
      upper.position.set(0.05, 0.045, 0);
      upper.castShadow = !isSoftwareGl;
      g.add(upper);

      const sole = new THREE.Mesh(
        new THREE.BoxGeometry(0.255, 0.024, 0.102),
        shoeSoleMat
      );
      sole.position.set(0.05, 0.012, 0);
      g.add(sole);

      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.018, 0.105),
        matTrimMat
      );
      stripe.position.set(-0.01, 0.044, 0);
      g.add(stripe);

      athleteGroup.add(g);
      return g;
    };
    const shoeL = createShoe();
    const shoeR = createShoe();

    // Lightweight interactive horizontal orbit via pointer drag
    let orbitYaw = 0;
    let orbitYawTarget = 0;
    let isDragging = false;
    let lastPointerX = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (!stateRef.current.interactiveOrbit) return;
      isDragging = true;
      lastPointerX = e.clientX;
      renderer.domElement.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastPointerX;
      lastPointerX = e.clientX;
      orbitYawTarget = THREE.MathUtils.clamp(
        orbitYawTarget - dx * 0.008,
        -1.15,
        1.15
      );
    };
    const onPointerUp = () => {
      isDragging = false;
    };
    const onDblClick = () => {
      orbitYawTarget = 0;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('dblclick', onDblClick);

    // ResizeObserver for crisp portrait & landscape framing
    const updateSize = () => {
      const w = Math.max(2, container.clientWidth);
      const h = Math.max(2, container.clientHeight);
      camera.aspect = w / h;
      // Slightly widen FOV on tall portrait phone screens so full horizontal exercises stay framed cleanly
      camera.fov = camera.aspect < 0.85 ? 46 : 36;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    // Pre-warm shaders once on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Apply pose & appearance directly onto 3D meshes (zero allocations)
    const applyPose = (pose: ThreePose, exertion: number, progress: number) => {
      const { appearance: app, showMuscles: muscles, animationId: animId } =
        stateRef.current;
      const isMale = app.bodyType === 'male';
      const activeSpec = resolveThreeExerciseSpec(animId);

      // Update PBR colors dynamically from user's appearance settings
      const skinInfo = SKIN_TONES[app.skinTone] ?? SKIN_TONES.warm_light;
      const outfitInfo = OUTFIT_COLORS[app.outfitColor] ?? OUTFIT_COLORS.olive;
      const hairInfo = HAIR_COLORS[app.hairColor] ?? HAIR_COLORS.brown;
      skinMat.color.set(skinInfo.mid);
      topMat.color.set(outfitInfo.topMain);
      bottomMat.color.set(outfitInfo.bottomMain);
      hairMat.color.set(hairInfo.main);

      ponytailGroup.visible = !isMale;
      ponytailGroup.rotation.z = Math.sin(progress * Math.PI * 2) * 0.14;

      const limbScale = isMale ? 1.0 : 0.86;
      const torsoScaleX = isMale ? 0.96 : 0.88;
      const torsoScaleZ = isMale ? 1.18 : 0.96;

      // Torso & Connected Neck & Head
      orientTorsoFrame(
        torsoGroup,
        pose.pelvis,
        pose.chest,
        pose.facing,
        torsoScaleX,
        torsoScaleZ
      );
      // Span neck seamlessly from upper chest all the way into skull center (zero floating head gap)
      orientSegment(neckMesh, pose.chest, pose.head, limbScale * 0.94, limbScale * 0.94, 0.96);

      headGroup.position.set(pose.head.x, pose.head.y - 0.025, pose.head.z);
      _vDir.set(
        pose.head.x - pose.neck.x,
        pose.head.y - pose.neck.y,
        pose.head.z - pose.neck.z
      );
      if (_vDir.lengthSq() > 1e-5) {
        _vOrthoUp.copy(_vDir).normalize();
        _vRight.set(0, 0, pose.facing);
        _vForward.crossVectors(_vOrthoUp, _vRight).normalize();
        _vRight.crossVectors(_vForward, _vOrthoUp).normalize();
        _matBasis.makeBasis(_vForward, _vOrthoUp, _vRight);
        headGroup.quaternion.setFromRotationMatrix(_matBasis);
      }

      // Upper & Lower Arms (overlap into joints for organic silhouette)
      orientSegment(upperArmL, pose.shoulderL, pose.elbowL, limbScale, limbScale, 1.14);
      orientSegment(upperArmR, pose.shoulderR, pose.elbowR, limbScale, limbScale, 1.14);

      // Sleeves cover upper 48% of upper arm on male tee (sleek athletic tank on female)
      sleeveL.visible = isMale;
      sleeveR.visible = isMale;
      if (isMale) {
        const midSL: Vec3 = {
          x: (pose.shoulderL.x + pose.elbowL.x) * 0.5,
          y: (pose.shoulderL.y + pose.elbowL.y) * 0.5,
          z: (pose.shoulderL.z + pose.elbowL.z) * 0.5,
        };
        const midSR: Vec3 = {
          x: (pose.shoulderR.x + pose.elbowR.x) * 0.5,
          y: (pose.shoulderR.y + pose.elbowR.y) * 0.5,
          z: (pose.shoulderR.z + pose.elbowR.z) * 0.5,
        };
        orientSegment(sleeveL, pose.shoulderL, midSL, limbScale * 1.12, limbScale * 1.12, 1.16);
        orientSegment(sleeveR, pose.shoulderR, midSR, limbScale * 1.12, limbScale * 1.12, 1.16);
      }

      orientSegment(forearmL, pose.elbowL, pose.handL, limbScale, limbScale, 1.12);
      orientSegment(forearmR, pose.elbowR, pose.handR, limbScale, limbScale, 1.12);

      // Upper & Lower Legs + Athletic Shorts
      orientSegment(thighL, pose.hipL, pose.kneeL, limbScale, limbScale, 1.14);
      orientSegment(thighR, pose.hipR, pose.kneeR, limbScale, limbScale, 1.14);
      const midLL: Vec3 = {
        x: THREE.MathUtils.lerp(pose.hipL.x, pose.kneeL.x, 0.54),
        y: THREE.MathUtils.lerp(pose.hipL.y, pose.kneeL.y, 0.54),
        z: THREE.MathUtils.lerp(pose.hipL.z, pose.kneeL.z, 0.54),
      };
      const midLR: Vec3 = {
        x: THREE.MathUtils.lerp(pose.hipR.x, pose.kneeR.x, 0.54),
        y: THREE.MathUtils.lerp(pose.hipR.y, pose.kneeR.y, 0.54),
        z: THREE.MathUtils.lerp(pose.hipR.z, pose.kneeR.z, 0.54),
      };
      orientSegment(shortL, pose.hipL, midLL, limbScale * 1.09, limbScale * 1.09, 1.16);
      orientSegment(shortR, pose.hipR, midLR, limbScale * 1.09, limbScale * 1.09, 1.16);

      orientSegment(calfL, pose.kneeL, pose.ankleL, limbScale, limbScale, 1.12);
      orientSegment(calfR, pose.kneeR, pose.ankleR, limbScale, limbScale, 1.12);

      // Seamless joint caps
      const shR = 0.06 * limbScale;
      shoulderCapL.position.set(pose.shoulderL.x, pose.shoulderL.y, pose.shoulderL.z);
      shoulderCapL.scale.setScalar(shR);
      shoulderCapR.position.set(pose.shoulderR.x, pose.shoulderR.y, pose.shoulderR.z);
      shoulderCapR.scale.setScalar(shR);
      shoulderCapL.material = isMale ? topMat : skinMat;
      shoulderCapR.material = isMale ? topMat : skinMat;

      const elR = 0.041 * limbScale;
      elbowJointL.position.set(pose.elbowL.x, pose.elbowL.y, pose.elbowL.z);
      elbowJointL.scale.setScalar(elR);
      elbowJointR.position.set(pose.elbowR.x, pose.elbowR.y, pose.elbowR.z);
      elbowJointR.scale.setScalar(elR);

      const knR = 0.055 * limbScale;
      kneeJointL.position.set(pose.kneeL.x, pose.kneeL.y, pose.kneeL.z);
      kneeJointL.scale.setScalar(knR);
      kneeJointR.position.set(pose.kneeR.x, pose.kneeR.y, pose.kneeR.z);
      kneeJointR.scale.setScalar(knR);

      const hdR = 0.038 * limbScale;
      handL.position.set(pose.handL.x, pose.handL.y, pose.handL.z);
      handL.scale.set(hdR * 1.25, hdR * 0.9, hdR * 1.0);
      handR.position.set(pose.handR.x, pose.handR.y, pose.handR.z);
      handR.scale.set(hdR * 1.25, hdR * 0.9, hdR * 1.0);

      // Grounded training shoes aligned from ankle -> toe
      const placeShoe = (shoe: THREE.Group, ankle: Vec3, toe: Vec3) => {
        shoe.position.set(ankle.x, Math.max(0.022, ankle.y - 0.055), ankle.z);
        const angleY = Math.atan2(-(toe.z - ankle.z), toe.x - ankle.x);
        shoe.rotation.set(0, angleY, 0);
      };
      placeShoe(shoeL, pose.ankleL, pose.toeL);
      placeShoe(shoeR, pose.ankleR, pose.toeR);

      // Glowing 3D target muscle overlays synced to rep exertion
      const hasZone = (z: MuscleZone) =>
        muscles && activeSpec.activeZones.includes(z);
      muscleGlowMat.emissiveIntensity = 0.55 + exertion * 0.85;
      muscleGlowMat.opacity = 0.45 + exertion * 0.34;
      chestGlow.visible = hasZone('chest');
      backGlow.visible = hasZone('back');
      coreGlow.visible = hasZone('core');
      hipsGlow.visible = hasZone('hips');

      const showArms = hasZone('arms');
      armGlowL.visible = showArms;
      armGlowR.visible = showArms;
      if (showArms) {
        orientSegment(armGlowL, pose.shoulderL, pose.elbowL, limbScale * 1.18, limbScale * 1.18, 0.95);
        orientSegment(armGlowR, pose.shoulderR, pose.elbowR, limbScale * 1.18, limbScale * 1.18, 0.95);
      }

      const showLegs = hasZone('legs');
      legGlowL.visible = showLegs;
      legGlowR.visible = showLegs;
      if (showLegs) {
        orientSegment(legGlowL, pose.hipL, pose.kneeL, limbScale * 1.16, limbScale * 1.16, 0.92);
        orientSegment(legGlowR, pose.hipR, pose.kneeR, limbScale * 1.16, limbScale * 1.16, 0.92);
      }

      // Exercise-specific 3D props
      benchGroup.visible = activeSpec.prop === 'incline_bench';
      rowBarGroup.visible = activeSpec.prop === 'bar';
      kettlebellGroup.visible = activeSpec.prop === 'kettlebell';

      if (activeSpec.prop === 'kettlebell') {
        const hx = (pose.handL.x + pose.handR.x) * 0.5;
        const hy = (pose.handL.y + pose.handR.y) * 0.5;
        const hz = (pose.handL.z + pose.handR.z) * 0.5;
        kettlebellGroup.position.set(hx, hy, hz);
        if (animId === 'kettlebell_swing') {
          const ex = (pose.elbowL.x + pose.elbowR.x) * 0.5;
          const ey = (pose.elbowL.y + pose.elbowR.y) * 0.5;
          const armAngle = Math.atan2(hy - ey, hx - ex);
          kettlebellGroup.rotation.set(0, 0, armAngle + Math.PI / 2);
        } else {
          kettlebellGroup.rotation.set(0, 0, 0);
        }
      }

      // Ground contact shadow tracks athlete center of mass
      contactShadow.position.x = (pose.pelvis.x + pose.chest.x) * 0.5;
      contactShadow.position.z = 0;
    };

    // Main loop (GPU: 60fps requestAnimationFrame; Software WebGL: afterDraw fenceSync pacing)
    let disposed = false;
    let frameId = 0;
    let progress = reducedMotion ? 0.35 : 0;
    let lastNow = performance.now();
    let lastRestartToken = stateRef.current.restartToken;
    let lastAnimId = stateRef.current.animationId;
    let lastCaption = '';

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const cur = stateRef.current;
      const activeSpec = resolveThreeExerciseSpec(cur.animationId);

      if (cur.restartToken !== lastRestartToken || cur.animationId !== lastAnimId) {
        progress = 0;
        orbitYawTarget = 0;
        lastRestartToken = cur.restartToken;
        lastAnimId = cur.animationId;
      }

      if (!cur.isPaused && !reducedMotion) {
        progress = (progress + (dt * 1000 * cur.speed) / activeSpec.cycleMs) % 1;
      }

      const sampled = sampleThreePose(
        activeSpec,
        progress,
        cur.appearance.bodyType
      );
      applyPose(sampled.pose, sampled.exertion, progress);

      // Smooth damped 3/4 camera framing + optional interactive drag orbit
      orbitYaw = THREE.MathUtils.damp(orbitYaw, orbitYawTarget, 7, dt);
      const radius = Math.hypot(
        activeSpec.cameraPos.x - activeSpec.cameraTarget.x,
        activeSpec.cameraPos.z - activeSpec.cameraTarget.z
      );
      const baseAngle = Math.atan2(
        activeSpec.cameraPos.x - activeSpec.cameraTarget.x,
        activeSpec.cameraPos.z - activeSpec.cameraTarget.z
      );
      const finalAngle = baseAngle + orbitYaw;
      _camGoal.set(
        activeSpec.cameraTarget.x + Math.sin(finalAngle) * radius,
        activeSpec.cameraPos.y,
        activeSpec.cameraTarget.z + Math.cos(finalAngle) * radius
      );
      _targetGoal.set(
        activeSpec.cameraTarget.x,
        activeSpec.cameraTarget.y,
        activeSpec.cameraTarget.z
      );

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 6, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 6, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 6, dt);
      currentCamTarget.x = THREE.MathUtils.damp(currentCamTarget.x, _targetGoal.x, 6, dt);
      currentCamTarget.y = THREE.MathUtils.damp(currentCamTarget.y, _targetGoal.y, 6, dt);
      currentCamTarget.z = THREE.MathUtils.damp(currentCamTarget.z, _targetGoal.z, 6, dt);
      camera.lookAt(currentCamTarget);

      renderer.render(scene, camera);

      // Direct DOM updates for caption & progress bar (zero 60Hz React re-renders!)
      const captionText = sampled.phase[cur.lang];
      if (phaseLabelRef.current && captionText !== lastCaption) {
        phaseLabelRef.current.textContent = captionText;
        lastCaption = captionText;
      }
      if (progressBarRef.current) {
        progressBarRef.current.style.width = `${Math.round(progress * 100)}%`;
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('dblclick', onDblClick);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
        }
      });
      [
        floorMat,
        matBodyMat,
        matTrimMat,
        contactShadowMat,
        rackSteelMat,
        barSteelMat,
        benchPadMat,
        kbBodyMat,
        skinMat,
        topMat,
        bottomMat,
        hairMat,
        shoeUpperMat,
        shoeSoleMat,
        muscleGlowMat,
      ].forEach((m) => m.dispose());
      floorMap.dispose();
      floorBump.dispose();
      contactShadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      data-testid="three-exercise-stage"
      data-visual-style="three3d"
      data-animation={animationId}
      data-body-type={appearance.bodyType}
      className="relative w-full h-full overflow-hidden bg-[#0D100C] select-none"
    >
      {/* Isolated WebGL canvas mount (never rebuilt on HUD/state updates) */}
      <div
        ref={mountRef}
        className={`w-full h-full ${interactiveOrbit ? 'cursor-grab active:cursor-grabbing' : ''}`}
      />

      {/* Top Stage Bar: Solid translucent surfaces (no backdrop-blur over WebGL) */}
      <div className="absolute top-2.5 left-3 right-3 z-10 flex items-start justify-between gap-2 pointer-events-none">
        {showMuscles ? (
          <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 px-2.5 py-1 rounded-lg bg-[#0B0E0A]/85 border border-white/10 text-[10.5px] sm:text-[11px] font-semibold text-[#F4F5F0]">
            {spec.activeZones.map((zone, idx) => (
              <span key={zone} className="inline-flex items-center gap-1.5">
                {idx > 0 && (
                  <span aria-hidden="true" className="text-white/35">
                    ·
                  </span>
                )}
                <span
                  className={
                    idx === 0 ? 'text-[#FF8A50] font-bold' : 'text-[#E3E7DF]'
                  }
                >
                  {MUSCLE_LABELS[zone][lang]}
                </span>
              </span>
            ))}
          </div>
        ) : (
          <div />
        )}

        {interactiveOrbit && fillContainer && (
          <div className="px-2 py-1 rounded-md bg-[#0B0E0A]/78 border border-white/10 text-[10px] font-medium text-[#B8BEB2]">
            {lang === 'nl' ? 'Sleep om te draaien' : 'Drag to rotate'}
          </div>
        )}
      </div>

      {/* Bottom Live Phase Caption & Smooth Progress Scrim */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-3.5 py-2.5 bg-gradient-to-t from-black/85 via-black/48 to-transparent flex items-center justify-between gap-3 pointer-events-none">
        <span
          ref={phaseLabelRef}
          className={`font-medium text-[#F3F4F0] truncate ${
            fillContainer ? 'text-xs sm:text-sm' : 'text-[10.5px]'
          }`}
        >
          {spec.keyframes[0].phase[lang]}
        </span>
        <div className="w-16 sm:w-24 h-1 rounded-full bg-white/22 overflow-hidden shrink-0">
          <div
            ref={progressBarRef}
            className="h-full bg-[#EA580C]"
            style={{ width: '0%' }}
          />
        </div>
      </div>
    </div>
  );
}
