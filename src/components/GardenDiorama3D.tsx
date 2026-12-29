"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  Box,
  Droplets,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
} from "lucide-react";
import { GARDEN_PLOT_COUNT } from "@/lib/plants-catalog";
import { buildPlant3D, disposeObject3D } from "@/lib/three-plants";
import type { DailyGoalSummary, HabitWithStats } from "@/lib/types";

interface GardenDiorama3DProps {
  habits: HabitWithStats[];
  dailyGoal: DailyGoalSummary;
  onSelectHabit?: (habit: HabitWithStats) => void;
  onSelectEmptyPlot?: (plotIndex: number) => void;
  onWaterHabit?: (habit: HabitWithStats) => void;
  recentlyWateredId?: string | null;
  arrangeMode?: boolean;
  selectedMoveHabitId?: string | null;
  onMoveHabitToPlot?: (habitId: string, plotIndex: number) => void;
  onSwitchTo2D?: () => void;
  tall?: boolean;
}

const MOOD_THEMES = {
  dawn: {
    label: "Morning Mist",
    bgTop: "#d7e6ec",
    bgBottom: "#eaf1ee",
    hemiSky: "#d7eaf2",
    hemiGround: "#6f806d",
    sunColor: "#fff1dc",
    sunIntensity: 1.55,
    ambientIntensity: 0.58,
    lanternIntensity: 0.65,
    fogColor: "#dde9ec",
  },
  morning: {
    label: "Dewy Morning",
    bgTop: "#cfe7dc",
    bgBottom: "#eef5e8",
    hemiSky: "#e0f4ff",
    hemiGround: "#6c8c62",
    sunColor: "#fff4d6",
    sunIntensity: 1.95,
    ambientIntensity: 0.55,
    lanternIntensity: 0.35,
    fogColor: "#dfefe3",
  },
  sunlit: {
    label: "Sunlit Courtyard",
    bgTop: "#c8e3ec",
    bgBottom: "#f5f1d8",
    hemiSky: "#eef7ff",
    hemiGround: "#7e925d",
    sunColor: "#ffe9b8",
    sunIntensity: 2.35,
    ambientIntensity: 0.52,
    lanternIntensity: 0.25,
    fogColor: "#ecefe0",
  },
  golden: {
    label: "Golden Hour",
    bgTop: "#f4cb87",
    bgBottom: "#fae9c3",
    hemiSky: "#ffe4b5",
    hemiGround: "#8c6943",
    sunColor: "#ffcb72",
    sunIntensity: 2.75,
    ambientIntensity: 0.48,
    lanternIntensity: 1.65,
    fogColor: "#f7dfb0",
  },
};

const COLS = 4;
const ROWS = 3;
const SPACING_X = 1.68;
const SPACING_Z = 1.68;

function getPlotXZ(index: number): [number, number] {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return [(col - (COLS - 1) / 2) * SPACING_X, (row - (ROWS - 1) / 2) * SPACING_Z];
}

interface PlotEntry {
  index: number;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  soilMesh: THREE.Mesh;
  soilMat: THREE.MeshStandardMaterial;
  rimMat: THREE.MeshStandardMaterial;
  glowRing: THREE.Mesh;
  glowRingMat: THREE.MeshBasicMaterial;
  plantAnchor: THREE.Group;
  plantKey: string;
  baseY: number;
  targetY: number;
  dropletGroup: THREE.Group | null;
}

interface WaterParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

function makeBeveledBox(w: number, h: number, d: number, r = 0.08): THREE.ExtrudeGeometry {
  const hw = w / 2 - r;
  const hd = d / 2 - r;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hd - r);
  shape.lineTo(hw, -hd - r);
  shape.quadraticCurveTo(hw + r, -hd - r, hw + r, -hd);
  shape.lineTo(hw + r, hd);
  shape.quadraticCurveTo(hw + r, hd + r, hw, hd + r);
  shape.lineTo(-hw, hd + r);
  shape.quadraticCurveTo(-hw - r, hd + r, -hw - r, hd);
  shape.lineTo(-hw - r, -hd);
  shape.quadraticCurveTo(-hw - r, -hd - r, -hw, -hd - r);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.055,
    bevelThickness: 0.055,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -h / 2, 0);
  return geo;
}

function buildLantern(x: number, z: number): { group: THREE.Group; light: THREE.PointLight; bulbMat: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: "#4e443b", roughness: 0.72, metalness: 0.25 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.1, 8), postMat);
  base.position.y = 0.05;
  base.castShadow = true;
  g.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.045, 0.92, 8), postMat);
  pole.position.y = 0.5;
  pole.castShadow = true;
  g.add(pole);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: "#fff4cf",
    emissive: "#ffc857",
    emissiveIntensity: 0.8,
    roughness: 0.25,
  });
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.18), bulbMat);
  bulb.position.y = 1.02;
  g.add(bulb);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.15, 4), postMat);
  cap.position.y = 1.2;
  cap.rotation.y = Math.PI / 4;
  cap.castShadow = true;
  g.add(cap);

  const light = new THREE.PointLight("#ffc75f", 0.5, 4.5, 2);
  light.position.y = 1.02;
  g.add(light);

  g.position.set(x, 0.18, z);
  return { group: g, light, bulbMat };
}

function buildWateringCanProp(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  const copper = new THREE.MeshStandardMaterial({ color: "#c96d4b", roughness: 0.36, metalness: 0.25 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.28, 16), copper);
  body.position.y = 0.14;
  body.castShadow = true;
  g.add(body);

  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.14, 0.08, 0),
    new THREE.Vector3(0.28, 0.22, 0),
    new THREE.Vector3(0.35, 0.3, 0),
  ]);
  const spout = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 10, 0.028, 8, false), copper);
  spout.castShadow = true;
  g.add(spout);

  const rose = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.07, 10), copper);
  rose.position.set(0.37, 0.32, 0);
  rose.rotation.z = Math.PI * 0.72;
  g.add(rose);

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 16, Math.PI * 1.15), copper);
  handle.position.set(-0.14, 0.18, 0);
  handle.rotation.z = Math.PI * 0.45;
  g.add(handle);

  g.position.set(x, 0.18, z);
  g.rotation.y = -0.65;
  return g;
}

function buildMiniHedgeTuft(x: number, z: number, scale = 1, color = "#5f965f"): THREE.Group {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.72 });
  const spheres: Array<[number, number, number, number]> = [
    [0, 0.14, 0, 0.17],
    [-0.12, 0.1, 0.06, 0.12],
    [0.12, 0.11, -0.05, 0.13],
  ];
  for (const [sx, sy, sz, r] of spheres) {
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m);
    s.position.set(sx, sy, sz);
    s.castShadow = true;
    s.receiveShadow = true;
    g.add(s);
  }
  g.position.set(x, 0.16, z);
  g.scale.setScalar(scale);
  return g;
}

function buildStoneBench(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: "#e5e0d4", roughness: 0.78 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.09, 0.28), stone);
  top.position.y = 0.24;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.22), stone);
  l1.position.set(-0.28, 0.11, 0);
  l1.castShadow = true;
  g.add(l1);

  const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.22), stone);
  l2.position.set(0.28, 0.11, 0);
  l2.castShadow = true;
  g.add(l2);

  g.position.set(x, 0.16, z);
  return g;
}

export function GardenDiorama3D({
  habits,
  dailyGoal,
  onSelectHabit,
  onSelectEmptyPlot,
  onWaterHabit,
  recentlyWateredId = null,
  arrangeMode = false,
  selectedMoveHabitId = null,
  onMoveHabitToPlot,
  onSwitchTo2D,
  tall = false,
}: GardenDiorama3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [hoveredPlot, setHoveredPlot] = useState<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);

  const moodKey = dailyGoal.mood in MOOD_THEMES ? dailyGoal.mood : "morning";
  const moodTheme = MOOD_THEMES[moodKey];

  const habitsByPlot = useMemo(() => {
    const map = new Map<number, HabitWithStats>();
    for (const h of habits) {
      if (h.plotIndex !== null && h.plotIndex >= 0 && h.plotIndex < GARDEN_PLOT_COUNT) {
        map.set(h.plotIndex, h);
      }
    }
    return map;
  }, [habits]);

  // Mutable refs so the Three.js loop stays mounted & silky-smooth without tearing down WebGL on every state update!
  const stateRef = useRef({
    habitsByPlot,
    arrangeMode,
    selectedMoveHabitId,
    autoRotate,
    moodTheme,
    onSelectHabit,
    onSelectEmptyPlot,
    onMoveHabitToPlot,
    hoveredPlot: null as number | null,
  });

  useEffect(() => {
    stateRef.current = {
      ...stateRef.current,
      habitsByPlot,
      arrangeMode,
      selectedMoveHabitId,
      autoRotate,
      moodTheme,
      onSelectHabit,
      onSelectEmptyPlot,
      onMoveHabitToPlot,
    };
  }, [
    habitsByPlot,
    arrangeMode,
    selectedMoveHabitId,
    autoRotate,
    moodTheme,
    onSelectHabit,
    onSelectEmptyPlot,
    onMoveHabitToPlot,
  ]);

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const plotsRef = useRef<PlotEntry[]>([]);
  const sceneRefs = useRef<{
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    ambientLight: THREE.AmbientLight;
    lanternLights: THREE.PointLight[];
    lanternBulbs: THREE.MeshStandardMaterial[];
    fog: THREE.Fog;
    particleGroup: THREE.Group;
    waterParticles: WaterParticle[];
    syncPlants: () => void;
    spawnSplash: (plotIndex: number) => void;
  } | null>(null);

  // Sync dynamic plants whenever habits change
  useEffect(() => {
    sceneRefs.current?.syncPlants();
  }, [habits, selectedMoveHabitId]);

  // Trigger 3D water-splash burst when a habit is watered
  useEffect(() => {
    if (!recentlyWateredId) return;
    const h = habits.find((item) => item.id === recentlyWateredId);
    if (h && h.plotIndex !== null) {
      sceneRefs.current?.spawnSplash(h.plotIndex);
    }
  }, [recentlyWateredId, habits]);

  // Main Three.js scene initialization (mounts once!)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fog = new THREE.Fog(stateRef.current.moodTheme.fogColor, 16, 36);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 80);
    camera.position.set(8.9, 8.1, 10.8);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minDistance = 6.8;
    controls.maxDistance = 19.5;
    controls.minPolarAngle = Math.PI * 0.14;
    controls.maxPolarAngle = Math.PI * 0.44;
    controls.target.set(0, -0.12, 0);
    controls.autoRotate = stateRef.current.autoRotate;
    controls.autoRotateSpeed = 0.42;
    controlsRef.current = controls;

    // ── Lighting ──
    const hemiLight = new THREE.HemisphereLight(
      stateRef.current.moodTheme.hemiSky,
      stateRef.current.moodTheme.hemiGround,
      0.85
    );
    scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight("#ffffff", stateRef.current.moodTheme.ambientIntensity);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(
      stateRef.current.moodTheme.sunColor,
      stateRef.current.moodTheme.sunIntensity
    );
    sunLight.position.set(8, 12, 6);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 30;
    const sc = 7.5;
    sunLight.shadow.camera.left = -sc;
    sunLight.shadow.camera.right = sc;
    sunLight.shadow.camera.top = sc;
    sunLight.shadow.camera.bottom = -sc;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.radius = 3.2;
    scene.add(sunLight);

    // Subtle cool rim fill light for 3D sculptural pop
    const rimLight = new THREE.DirectionalLight("#c8e4ff", 0.42);
    rimLight.position.set(-8, 6, -7);
    scene.add(rimLight);

    // ── Floating Garden Island Base ──
    const islandGroup = new THREE.Group();
    scene.add(islandGroup);

    // Top lush meadow grass slab
    const grassGeo = makeBeveledBox(8.4, 0.26, 6.7, 0.55);
    const grassMat = new THREE.MeshStandardMaterial({ color: "#8dbf7e", roughness: 0.8 });
    const grassSlab = new THREE.Mesh(grassGeo, grassMat);
    grassSlab.position.y = 0.04;
    grassSlab.receiveShadow = true;
    grassSlab.castShadow = true;
    islandGroup.add(grassSlab);

    // Warm soil/terracotta upper layer
    const earthGeo = makeBeveledBox(7.95, 0.58, 6.25, 0.55);
    const earthMat = new THREE.MeshStandardMaterial({ color: "#a47a56", roughness: 0.9 });
    const earthSlab = new THREE.Mesh(earthGeo, earthMat);
    earthSlab.position.y = -0.38;
    earthSlab.receiveShadow = true;
    earthSlab.castShadow = true;
    islandGroup.add(earthSlab);

    // Sculpted limestone/stone underside strata (floating island look!)
    const stoneGeo = makeBeveledBox(7.2, 0.52, 5.5, 0.72);
    const stoneMat = new THREE.MeshStandardMaterial({ color: "#b9b09c", roughness: 0.88 });
    const stoneSlab = new THREE.Mesh(stoneGeo, stoneMat);
    stoneSlab.position.y = -0.9;
    stoneSlab.castShadow = true;
    stoneSlab.receiveShadow = true;
    islandGroup.add(stoneSlab);

    const underRockGeo = makeBeveledBox(5.6, 0.45, 4.1, 0.85);
    const underRock = new THREE.Mesh(
      underRockGeo,
      new THREE.MeshStandardMaterial({ color: "#9c9382", roughness: 0.92 })
    );
    underRock.position.y = -1.32;
    underRock.castShadow = true;
    islandGroup.add(underRock);

    // Soft floating drop shadow disc far below island
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(4.6, 40),
      new THREE.MeshBasicMaterial({ color: "#2b4232", transparent: true, opacity: 0.1 })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = -2.25;
    scene.add(shadowDisc);

    // Courtyard timber edge border framing the 4x3 plots
    const timberMat = new THREE.MeshStandardMaterial({ color: "#8c694a", roughness: 0.75 });
    const railH = 0.2;
    const railNS = new THREE.BoxGeometry(7.2, railH, 0.2);
    const railEW = new THREE.BoxGeometry(0.2, railH, 5.55);
    const north = new THREE.Mesh(railNS, timberMat);
    north.position.set(0, 0.24, -2.72);
    north.castShadow = true;
    north.receiveShadow = true;
    const south = north.clone();
    south.position.z = 2.72;
    const west = new THREE.Mesh(railEW, timberMat);
    west.position.set(-3.52, 0.24, 0);
    west.castShadow = true;
    west.receiveShadow = true;
    const east = west.clone();
    east.position.x = 3.52;
    islandGroup.add(north, south, west, east);

    // Cute miniature cobblestone accents
    const cobbleMat = new THREE.MeshStandardMaterial({ color: "#ddd7c8", roughness: 0.85 });
    const cobbleGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.04, 8);
    for (let cx = -1.5; cx <= 1.5; cx += 1) {
      const stone = new THREE.Mesh(cobbleGeo, cobbleMat);
      stone.position.set(cx * 0.85, 0.21, 3.05);
      stone.scale.set(1.3, 1, 0.9);
      stone.receiveShadow = true;
      islandGroup.add(stone);
    }

    // Garden lanterns at front corners
    const lantern1 = buildLantern(-3.82, 2.98);
    const lantern2 = buildLantern(3.82, -2.98);
    islandGroup.add(lantern1.group, lantern2.group);

    // Cozy props around courtyard perimeter
    islandGroup.add(buildWateringCanProp(3.75, 2.8));
    islandGroup.add(buildStoneBench(-3.05, 3.06));
    islandGroup.add(buildMiniHedgeTuft(-3.88, -2.8, 1.25, "#548a57"));
    islandGroup.add(buildMiniHedgeTuft(-3.45, -3.05, 0.92, "#6fa567"));
    islandGroup.add(buildMiniHedgeTuft(3.85, -2.35, 1.0, "#639a62"));
    islandGroup.add(buildMiniHedgeTuft(3.9, 1.85, 0.95, "#588f59"));
    islandGroup.add(buildMiniHedgeTuft(-3.92, 1.25, 0.85, "#6aa268"));

    // Drifting ambient sky pollen / Golden Hour fireflies
    const moteCount = 26;
    const motes: Array<{ mesh: THREE.Mesh; basePos: THREE.Vector3; speed: number; offset: number }> = [];
    const moteGeo = new THREE.SphereGeometry(0.048, 8, 8);
    const moteMat = new THREE.MeshBasicMaterial({
      color: "#fff3be",
      transparent: true,
      opacity: 0.78,
    });
    for (let i = 0; i < moteCount; i++) {
      const m = new THREE.Mesh(moteGeo, moteMat);
      const bp = new THREE.Vector3(
        (Math.random() - 0.5) * 9.5,
        0.9 + Math.random() * 2.8,
        (Math.random() - 0.5) * 7.8
      );
      m.position.copy(bp);
      scene.add(m);
      motes.push({ mesh: m, basePos: bp, speed: 0.5 + Math.random() * 0.9, offset: Math.random() * Math.PI * 2 });
    }

    // ── 12 Interactive Raised 3D Planter Plots ──
    const plots: PlotEntry[] = [];
    const hitMeshes: THREE.Mesh[] = [];
    const plotSideGeoNS = new THREE.BoxGeometry(1.44, 0.19, 0.11);
    const plotSideGeoEW = new THREE.BoxGeometry(0.11, 0.19, 1.24);
    const soilGeo = new THREE.BoxGeometry(1.22, 0.15, 1.22);
    const ringGeo = new THREE.RingGeometry(0.73, 0.82, 4);
    ringGeo.rotateX(-Math.PI / 2);
    ringGeo.rotateY(Math.PI / 4);

    for (let i = 0; i < GARDEN_PLOT_COUNT; i++) {
      const [px, pz] = getPlotXZ(i);
      const group = new THREE.Group();
      group.position.set(px, 0.24, pz);

      const rimMat = new THREE.MeshStandardMaterial({ color: "#c29c72", roughness: 0.72 });
      const nSide = new THREE.Mesh(plotSideGeoNS, rimMat);
      nSide.position.set(0, 0.06, -0.665);
      nSide.castShadow = true;
      nSide.receiveShadow = true;
      const sSide = nSide.clone();
      sSide.position.z = 0.665;
      const wSide = new THREE.Mesh(plotSideGeoEW, rimMat);
      wSide.position.set(-0.665, 0.06, 0);
      wSide.castShadow = true;
      wSide.receiveShadow = true;
      const eSide = wSide.clone();
      eSide.position.x = 0.665;
      group.add(nSide, sSide, wSide, eSide);

      const soilMat = new THREE.MeshStandardMaterial({ color: "#5d3f2b", roughness: 0.96 });
      const soilMesh = new THREE.Mesh(soilGeo, soilMat);
      soilMesh.position.y = 0.035;
      soilMesh.receiveShadow = true;
      soilMesh.castShadow = true;
      group.add(soilMesh);

      const glowRingMat = new THREE.MeshBasicMaterial({
        color: "#f2c14e",
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      const glowRing = new THREE.Mesh(ringGeo, glowRingMat);
      glowRing.position.y = 0.165;
      group.add(glowRing);

      const hitMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.48, 0.95, 1.48),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = 0.42;
      hitMesh.userData.plotIndex = i;
      group.add(hitMesh);
      hitMeshes.push(hitMesh);

      const plantAnchor = new THREE.Group();
      plantAnchor.position.y = 0.11;
      plantAnchor.scale.setScalar(1.26);
      group.add(plantAnchor);

      islandGroup.add(group);
      plots.push({
        index: i,
        group,
        hitMesh,
        soilMesh,
        soilMat,
        rimMat,
        glowRing,
        glowRingMat,
        plantAnchor,
        plantKey: "",
        baseY: 0.24,
        targetY: 0.24,
        dropletGroup: null,
      });
    }
    plotsRef.current = plots;

    // Water splash particle container
    const particleGroup = new THREE.Group();
    scene.add(particleGroup);
    const waterParticles: WaterParticle[] = [];

    const spawnSplash = (plotIndex: number) => {
      const [px, pz] = getPlotXZ(plotIndex);
      const dropGeo = new THREE.SphereGeometry(0.055, 8, 8);
      const dropMat = new THREE.MeshStandardMaterial({
        color: "#5aa7dc",
        emissive: "#82c8f5",
        emissiveIntensity: 0.35,
        roughness: 0.15,
      });
      for (let i = 0; i < 16; i++) {
        const mesh = new THREE.Mesh(dropGeo, dropMat);
        mesh.position.set(px, 0.72, pz);
        particleGroup.add(mesh);
        const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.35;
        const speed = 0.9 + Math.random() * 1.4;
        waterParticles.push({
          mesh,
          vel: new THREE.Vector3(Math.cos(angle) * speed, 2.2 + Math.random() * 1.8, Math.sin(angle) * speed),
          life: 0,
          maxLife: 0.7 + Math.random() * 0.3,
        });
      }
    };

    const syncPlants = () => {
      const currentMap = stateRef.current.habitsByPlot;
      const moveId = stateRef.current.selectedMoveHabitId;

      for (const plot of plots) {
        const habit = currentMap.get(plot.index);
        if (!habit) {
          if (plot.plantKey !== "__empty__") {
            while (plot.plantAnchor.children.length > 0) {
              const old = plot.plantAnchor.children[0];
              plot.plantAnchor.remove(old);
              disposeObject3D(old);
            }
            // Soft mossy "+" seed marker on empty soil
            const plusMat = new THREE.MeshStandardMaterial({ color: "#9c8269", roughness: 0.88 });
            const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.055), plusMat);
            const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.025, 0.24), plusMat);
            bar1.position.y = 0.015;
            bar2.position.y = 0.015;
            plot.plantAnchor.add(bar1, bar2);
            plot.dropletGroup = null;
            plot.plantKey = "__empty__";
          }
          plot.soilMat.color.set("#775c46");
          plot.rimMat.color.set("#c7a680");
          plot.glowRingMat.opacity = 0;
          continue;
        }

        const key = `${habit.id}|${habit.species.slug}|${habit.growth.stage}|${habit.todayCompleted}|${habit.growth.isThirsty}`;
        if (plot.plantKey !== key) {
          while (plot.plantAnchor.children.length > 0) {
            const old = plot.plantAnchor.children[0];
            plot.plantAnchor.remove(old);
            disposeObject3D(old);
          }

          const plantObj = buildPlant3D(
            habit.species.slug,
            habit.growth.stage,
            habit.species.accentColor,
            habit.species.secondaryColor
          );
          plot.plantAnchor.add(plantObj);

          // Cute floating sky-blue droplet if thirsty!
          if (habit.growth.isThirsty && !habit.todayCompleted && habit.growth.stage !== "seed") {
            const dGroup = new THREE.Group();
            const dMat = new THREE.MeshStandardMaterial({
              color: "#4a92c4",
              emissive: "#69b3e8",
              emissiveIntensity: 0.35,
              roughness: 0.18,
            });
            const ball = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), dMat);
            const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 12), dMat);
            tip.position.y = 0.095;
            dGroup.add(ball, tip);
            dGroup.position.set(0.42, 0.95, 0.32);
            plot.plantAnchor.add(dGroup);
            plot.dropletGroup = dGroup;
          } else {
            plot.dropletGroup = null;
          }

          plot.plantKey = key;
        }

        // Moist rich espresso soil when watered today, dry warm tan when thirsty
        if (habit.todayCompleted) {
          plot.soilMat.color.set("#3f2818");
          plot.rimMat.color.set("#9c7852");
        } else if (habit.growth.isThirsty) {
          plot.soilMat.color.set("#9c7d5e");
          plot.rimMat.color.set("#cfa87e");
        } else {
          plot.soilMat.color.set("#5c3e28");
          plot.rimMat.color.set("#bc966d");
        }

        // Highlight ring when selected in arrange mode or completed today
        if (moveId === habit.id) {
          plot.glowRingMat.color.set("#2f6f4e");
          plot.glowRingMat.opacity = 0.95;
        } else if (habit.todayCompleted) {
          plot.glowRingMat.color.set("#f2c14e");
          plot.glowRingMat.opacity = 0.52;
        } else {
          plot.glowRingMat.opacity = 0;
        }
      }
    };

    syncPlants();

    sceneRefs.current = {
      sunLight,
      hemiLight,
      ambientLight,
      lanternLights: [lantern1.light, lantern2.light],
      lanternBulbs: [lantern1.bulbMat, lantern2.bulbMat],
      fog,
      particleGroup,
      waterParticles,
      syncPlants,
      spawnSplash,
    };

    // ── Pointer Raycasting (Hover & Click vs Drag detection) ──
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      return { localX: ev.clientX - rect.left, localY: ev.clientY - rect.top };
    };

    const onPointerMove = (ev: PointerEvent) => {
      const { localX, localY } = updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.plotIndex as number;
        stateRef.current.hoveredPlot = idx;
        setHoveredPlot(idx);
        setTooltipPos({ x: localX, y: localY });
        renderer.domElement.style.cursor = "pointer";
      } else {
        stateRef.current.hoveredPlot = null;
        setHoveredPlot(null);
        setTooltipPos(null);
        renderer.domElement.style.cursor = "grab";
      }
    };

    const onPointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      if (dist > 6) return; // User was orbiting, not clicking!

      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length === 0) return;

      const plotIndex = hits[0].object.userData.plotIndex as number;
      const st = stateRef.current;
      const habit = st.habitsByPlot.get(plotIndex);

      if (st.arrangeMode && st.selectedMoveHabitId && st.onMoveHabitToPlot) {
        if (st.selectedMoveHabitId !== habit?.id) {
          st.onMoveHabitToPlot(st.selectedMoveHabitId, plotIndex);
          return;
        }
      }

      if (habit) {
        st.onSelectHabit?.(habit);
      } else {
        st.onSelectEmptyPlot?.(plotIndex);
      }
    };

    const onPointerLeave = () => {
      stateRef.current.hoveredPlot = null;
      setHoveredPlot(null);
      setTooltipPos(null);
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);

    // ── Responsive ResizeObserver ──
    const ro = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    // ── Animation Loop ──
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();

      const st = stateRef.current;
      controls.autoRotate = st.autoRotate;
      controls.update();

      // Smoothly interpolate mood lighting
      const mt = st.moodTheme;
      sunLight.color.lerp(new THREE.Color(mt.sunColor), 0.05);
      sunLight.intensity += (mt.sunIntensity - sunLight.intensity) * 0.05;
      hemiLight.color.lerp(new THREE.Color(mt.hemiSky), 0.05);
      hemiLight.groundColor.lerp(new THREE.Color(mt.hemiGround), 0.05);
      ambientLight.intensity += (mt.ambientIntensity - ambientLight.intensity) * 0.05;
      fog.color.lerp(new THREE.Color(mt.fogColor), 0.05);

      for (const ll of [lantern1.light, lantern2.light]) {
        ll.intensity += (mt.lanternIntensity - ll.intensity) * 0.05;
      }
      for (const bm of [lantern1.bulbMat, lantern2.bulbMat]) {
        bm.emissiveIntensity += ((mt.lanternIntensity > 1 ? 1.8 : 0.65) - bm.emissiveIntensity) * 0.05;
      }

      // Gentle floating island breath
      islandGroup.position.y = Math.sin(t * 0.85) * 0.06;

      // Animate plots (hover lift + gentle breeze sway + thirsty droplet bob + flourishing halo spin)
      for (const plot of plots) {
        const habit = st.habitsByPlot.get(plot.index);
        const isHovered = st.hoveredPlot === plot.index;
        const isSelected = habit && st.selectedMoveHabitId === habit.id;
        plot.targetY = plot.baseY + (isSelected ? 0.22 : isHovered ? 0.12 : 0);
        plot.group.position.y += (plot.targetY - plot.group.position.y) * 0.16;

        if (habit && plot.plantAnchor.children.length > 0) {
          plot.plantAnchor.rotation.z = Math.sin(t * 1.4 + plot.index * 0.9) * 0.032;
          plot.plantAnchor.rotation.x = Math.cos(t * 1.1 + plot.index * 0.7) * 0.02;

          const halo = plot.plantAnchor.getObjectByName("flourish-halo");
          if (halo) {
            halo.rotation.z = t * 0.8;
            halo.position.y = 0.06 + Math.sin(t * 2.2 + plot.index) * 0.025;
          }
        }

        if (plot.dropletGroup) {
          plot.dropletGroup.position.y = 0.96 + Math.sin(t * 3.1 + plot.index) * 0.08;
        }
      }

      // Ambient drifting sun motes / fireflies
      for (const m of motes) {
        m.mesh.position.y = m.basePos.y + Math.sin(t * m.speed + m.offset) * 0.34;
        m.mesh.position.x = m.basePos.x + Math.cos(t * m.speed * 0.6 + m.offset) * 0.22;
      }

      // Water splash burst physics
      for (let i = waterParticles.length - 1; i >= 0; i--) {
        const wp = waterParticles[i];
        wp.life += dt;
        if (wp.life >= wp.maxLife) {
          particleGroup.remove(wp.mesh);
          waterParticles.splice(i, 1);
          continue;
        }
        wp.vel.y -= 7.2 * dt;
        wp.mesh.position.addScaledVector(wp.vel, dt);
        const s = Math.max(0.01, 1 - wp.life / wp.maxLife);
        wp.mesh.scale.setScalar(s);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      controls.dispose();
      plots.forEach((p) => disposeObject3D(p.group));
      renderer.dispose();
      sceneRefs.current = null;
    };
  }, []);

  const resetCamera = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(8.9, 8.1, 10.8);
      controlsRef.current.target.set(0, -0.12, 0);
      controlsRef.current.update();
    }
  };

  if (webglFailed) {
    return null;
  }

  const hoveredHabit = hoveredPlot !== null ? habitsByPlot.get(hoveredPlot) ?? null : null;

  return (
    <section
      className="relative rounded-3xl overflow-hidden border border-[#d6d2c2] shadow-[0_6px_0_#d0cab8,0_20px_48px_rgba(31,48,38,0.14)]"
      style={{
        background: `linear-gradient(180deg, ${moodTheme.bgTop} 0%, ${moodTheme.bgBottom} 100%)`,
      }}
    >
      {/* Top Floating 3D Controls Bar */}
      <div className="absolute top-3.5 inset-x-3.5 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 backdrop-blur-md border border-white text-xs font-semibold text-[#1f3026] shadow-[0_2px_0_rgba(31,48,38,0.08),0_6px_14px_rgba(31,48,38,0.08)]">
            {dailyGoal.mood === "golden" ? (
              <Sparkles className="w-3.5 h-3.5 text-[#c88812]" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-[#c88812]" />
            )}
            {moodTheme.label}
          </span>
          {arrangeMode && (
            <span className="px-3 py-1 rounded-full bg-[#1f3026] text-white text-xs font-semibold shadow-md">
              {selectedMoveHabitId ? "Click target plot" : "Click a plant to move"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-white/80 backdrop-blur-md border border-white text-[11px] font-semibold text-[#425548] tabular-nums shadow-[0_2px_0_rgba(31,48,38,0.06)]">
            {habits.length}/{GARDEN_PLOT_COUNT} planted
          </span>

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            title={autoRotate ? "Pause slow orbit" : "Resume slow orbit"}
            className="w-8 h-8 rounded-full bg-white/85 backdrop-blur-md border border-white text-[#35483b] hover:text-[#1f3026] flex items-center justify-center shadow-[0_2px_0_rgba(31,48,38,0.08)] active:translate-y-[1px] cursor-pointer"
          >
            {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={resetCamera}
            title="Reset 3D camera"
            className="w-8 h-8 rounded-full bg-white/85 backdrop-blur-md border border-white text-[#35483b] hover:text-[#1f3026] flex items-center justify-center shadow-[0_2px_0_rgba(31,48,38,0.08)] active:translate-y-[1px] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {onSwitchTo2D && (
            <button
              type="button"
              onClick={onSwitchTo2D}
              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-full bg-white/85 backdrop-blur-md border border-white text-[11px] font-semibold text-[#2d4033] hover:bg-white shadow-[0_2px_0_rgba(31,48,38,0.08)] active:translate-y-[1px] cursor-pointer"
            >
              <Box className="w-3.5 h-3.5 text-[#2f6f4e]" />
              2D view
            </button>
          )}
        </div>
      </div>

      {/* Three.js WebGL Mount */}
      <div
        ref={containerRef}
        className={`w-full select-none ${tall ? "h-[460px] sm:h-[540px]" : "h-[380px] sm:h-[460px]"}`}
      />

      {/* Dynamic Hover Tooltip */}
      {hoveredPlot !== null && tooltipPos && (
        <div
          className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-[calc(100%+16px)] px-3 py-2 rounded-2xl bg-[#1f3026]/92 text-white backdrop-blur-md shadow-[0_12px_28px_rgba(16,28,20,0.28)] border border-white/15 min-w-[148px]"
          style={{
            left: Math.min(
              Math.max(tooltipPos.x, 96),
              (containerRef.current?.clientWidth ?? 640) - 96
            ),
            top: Math.max(tooltipPos.y, 76),
          }}
        >
          {hoveredHabit ? (
            <div>
              <p className="text-xs font-semibold leading-tight">{hoveredHabit.title}</p>
              <div className="flex items-center justify-between gap-2 mt-1 text-[10px] text-white/80">
                <span>
                  {hoveredHabit.species.name} · {hoveredHabit.growth.label}
                </span>
                {hoveredHabit.currentStreak > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[#ffbe8c] font-bold tabular-nums">
                    <Flame className="w-2.5 h-2.5" />
                    {hoveredHabit.currentStreak}d
                  </span>
                )}
              </div>
              {hoveredHabit.growth.isThirsty && !hoveredHabit.todayCompleted && (
                <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[#9ad1ff]">
                  <Droplets className="w-2.5 h-2.5" /> Needs water — click to tend
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs font-semibold">
              Plot {hoveredPlot + 1} · <span className="text-[#a8e2b9]">Click to plant</span>
            </p>
          )}
        </div>
      )}

      {/* Subtle Bottom Helper Pill */}
      <div className="pointer-events-none absolute bottom-3 inset-x-0 flex justify-center z-20">
        <span className="px-3 py-1 rounded-full bg-white/75 backdrop-blur-md border border-white/80 text-[10px] font-medium text-[#4a5e50] shadow-xs">
          Drag to orbit · Scroll to zoom · Click any plot to water or plant
        </span>
      </div>

      {/* Quick water button if user hovers a thirsty/unwatered plant (via keyboard/click parity) */}
      {onWaterHabit && hoveredHabit && !hoveredHabit.todayCompleted && (
        <div className="hidden" aria-hidden="true" />
      )}
    </section>
  );
}
