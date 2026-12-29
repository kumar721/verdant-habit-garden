import * as THREE from "three";
import type { GrowthStageKey } from "./plants-catalog";

function mat(
  color: string | number,
  opts?: { roughness?: number; metalness?: number; emissive?: string | number; emissiveIntensity?: number }
) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts?.roughness ?? 0.58,
    metalness: opts?.metalness ?? 0.04,
    emissive: opts?.emissive ?? 0x000000,
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
  });
}

function enableShadows(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function addStem(
  group: THREE.Group,
  points: THREE.Vector3[],
  radius: number,
  color: string | number
) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, 14, radius, 8, false);
  const mesh = new THREE.Mesh(geo, mat(color, { roughness: 0.72 }));
  group.add(mesh);
  return mesh;
}

function addLeaf(
  group: THREE.Group,
  pos: [number, number, number],
  rot: [number, number, number],
  scale: [number, number, number],
  color: string | number
) {
  const geo = new THREE.SphereGeometry(0.14, 12, 10);
  const mesh = new THREE.Mesh(geo, mat(color, { roughness: 0.52 }));
  mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  group.add(mesh);
  return mesh;
}

function createMarigoldFlower(accent: string, secondary: string, scale = 1, emissiveBoost = 0) {
  const g = new THREE.Group();
  const petalMat = mat(accent, { roughness: 0.48, emissive: accent, emissiveIntensity: emissiveBoost });
  const innerMat = mat(secondary, { roughness: 0.44, emissive: secondary, emissiveIntensity: emissiveBoost * 1.1 });
  const petalGeo = new THREE.SphereGeometry(0.085, 10, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = new THREE.Mesh(petalGeo, petalMat);
    p.scale.set(1.25, 0.52, 0.72);
    p.position.set(Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13);
    p.rotation.y = -a;
    g.add(p);
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.25;
    const p = new THREE.Mesh(petalGeo, innerMat);
    p.scale.set(0.95, 0.58, 0.62);
    p.position.set(Math.cos(a) * 0.08, 0.045, Math.sin(a) * 0.08);
    p.rotation.y = -a;
    g.add(p);
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), mat("#b66b0c", { roughness: 0.62 }));
  core.position.y = 0.065;
  core.scale.set(1, 0.75, 1);
  g.add(core);
  g.scale.setScalar(scale);
  return g;
}

function createOrchidFlower(accent: string, secondary: string, scale = 1, emissiveBoost = 0) {
  const g = new THREE.Group();
  const outerMat = mat(secondary, { roughness: 0.36, emissive: secondary, emissiveIntensity: 0.14 + emissiveBoost });
  const sideMat = mat(accent, { roughness: 0.38, emissive: accent, emissiveIntensity: 0.16 + emissiveBoost });
  const geo = new THREE.SphereGeometry(0.095, 12, 10);

  // 3 outer + 2 broad side petals
  const coords: Array<[number, number, number, number, number, number, THREE.Material]> = [
    [0, 0.11, 0, 0.75, 1.2, 0.28, outerMat],
    [-0.08, -0.08, 0.01, 0.7, 1.0, 0.26, outerMat],
    [0.08, -0.08, 0.01, 0.7, 1.0, 0.26, outerMat],
    [-0.125, 0.02, 0.02, 1.15, 0.85, 0.25, sideMat],
    [0.125, 0.02, 0.02, 1.15, 0.85, 0.25, sideMat],
  ];
  for (const [x, y, z, sx, sy, sz, m] of coords) {
    const p = new THREE.Mesh(geo, m);
    p.position.set(x, y, z);
    p.scale.set(sx, sy, sz);
    g.add(p);
  }
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 10, 10),
    mat("#ffe173", { emissive: "#ffd54f", emissiveIntensity: 0.48, roughness: 0.3 })
  );
  core.position.set(0, 0.01, 0.04);
  g.add(core);
  g.scale.setScalar(scale);
  return g;
}

export function buildPlant3D(
  slug: string,
  stage: GrowthStageKey,
  accentColor: string,
  secondaryColor: string
): THREE.Group {
  const root = new THREE.Group();
  const isFull = stage === "flourishing";
  const glow = isFull ? 0.18 : 0.04;

  // Stage 0: Seed
  if (stage === "seed") {
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), mat("#63432d", { roughness: 0.9 }));
    mound.scale.set(1.2, 0.38, 1.2);
    mound.position.y = 0.02;
    root.add(mound);

    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), mat("#d9b482", { roughness: 0.42 }));
    seed.scale.set(0.82, 1.25, 0.72);
    seed.position.set(0, 0.11, 0);
    seed.rotation.z = -0.35;
    root.add(seed);

    const dew = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 10, 10),
      mat("#e7f5ff", { roughness: 0.1, metalness: 0.25, emissive: "#b8e1ff", emissiveIntensity: 0.25 })
    );
    dew.position.set(0.06, 0.19, 0.04);
    root.add(dew);

    enableShadows(root);
    return root;
  }

  // Stage 1: Sprout
  if (stage === "sprout") {
    addStem(
      root,
      [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.02, 0.18, 0), new THREE.Vector3(0, 0.36, 0)],
      0.032,
      "#408553"
    );
    addLeaf(root, [-0.14, 0.37, 0], [0, 0, 0.42], [1.25, 0.26, 0.75], "#6fb97e");
    addLeaf(root, [0.14, 0.38, 0.02], [0.15, 0.2, -0.38], [1.2, 0.26, 0.75], "#4e9d63");
    const dew = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 10, 10),
      mat("#e2f4ff", { roughness: 0.08, metalness: 0.3 })
    );
    dew.position.set(-0.12, 0.43, 0.02);
    root.add(dew);
    enableShadows(root);
    return root;
  }

  // Stage 2: Seedling
  if (stage === "seedling") {
    addStem(
      root,
      [new THREE.Vector3(0, 0, 0), new THREE.Vector3(-0.02, 0.3, 0.01), new THREE.Vector3(0, 0.58, 0)],
      0.036,
      "#36784a"
    );
    addLeaf(root, [-0.19, 0.25, 0.03], [0.1, 0.3, 0.48], [1.5, 0.24, 0.85], "#5ea870");
    addLeaf(root, [0.19, 0.27, -0.02], [-0.1, -0.3, -0.45], [1.45, 0.24, 0.85], "#45915b");
    addLeaf(root, [-0.14, 0.45, -0.05], [-0.2, 0.5, 0.32], [1.15, 0.22, 0.7], secondaryColor);
    addLeaf(root, [0.14, 0.46, 0.05], [0.2, -0.4, -0.3], [1.15, 0.22, 0.7], accentColor);

    const bud = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 14, 12),
      mat(accentColor, { roughness: 0.42, emissive: accentColor, emissiveIntensity: 0.08 })
    );
    bud.scale.set(0.85, 1.3, 0.85);
    bud.position.set(0, 0.67, 0);
    root.add(bud);

    enableShadows(root);
    return root;
  }

  // Stage 3 & 4: Blooming / Flourishing per species!
  switch (slug) {
    case "sunburst-marigold": {
      addStem(root, [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.02, 0.38, 0), new THREE.Vector3(0, 0.76, 0)], 0.038, "#387847");
      addStem(root, [new THREE.Vector3(0, 0.06, 0), new THREE.Vector3(-0.18, 0.32, 0.08), new THREE.Vector3(-0.3, 0.54, 0.14)], 0.028, "#3c804c");
      addStem(root, [new THREE.Vector3(0, 0.06, 0), new THREE.Vector3(0.19, 0.34, -0.08), new THREE.Vector3(0.32, 0.56, -0.12)], 0.028, "#3c804c");

      addLeaf(root, [-0.22, 0.24, -0.06], [0, 0.5, 0.5], [1.6, 0.22, 0.85], "#4e945e");
      addLeaf(root, [0.24, 0.22, 0.08], [0, -0.6, -0.45], [1.55, 0.22, 0.85], "#3f824f");
      addLeaf(root, [0.02, 0.18, 0.22], [0.5, 0, 0], [1.3, 0.2, 0.8], "#5aa269");

      const top = createMarigoldFlower(accentColor, secondaryColor, isFull ? 1.18 : 1.0, glow);
      top.position.set(0, 0.8, 0);
      root.add(top);

      const left = createMarigoldFlower(accentColor, secondaryColor, isFull ? 0.82 : 0.7, glow);
      left.position.set(-0.32, 0.57, 0.14);
      left.rotation.set(0.25, 0, 0.35);
      root.add(left);

      const right = createMarigoldFlower(accentColor, secondaryColor, isFull ? 0.84 : 0.7, glow);
      right.position.set(0.33, 0.59, -0.12);
      right.rotation.set(-0.2, 0, -0.35);
      root.add(right);

      if (isFull) {
        addStem(root, [new THREE.Vector3(0, 0.12, 0), new THREE.Vector3(0.06, 0.45, 0.24)], 0.024, "#3c804c");
        const front = createMarigoldFlower(accentColor, secondaryColor, 0.65, glow);
        front.position.set(0.07, 0.48, 0.27);
        front.rotation.x = 0.4;
        root.add(front);
      }
      break;
    }

    case "sweet-mint": {
      const stems = [
        [0, 0, 0, 0.84],
        [-0.18, 0.08, -0.22, 0.62],
        [0.19, -0.06, 0.21, 0.64],
        [0.06, 0.18, 0.04, 0.54],
      ];
      for (const [tx, tz, bend, h] of stems) {
        addStem(
          root,
          [new THREE.Vector3(0, 0, 0), new THREE.Vector3(tx * 0.5, h * 0.5, tz * 0.5), new THREE.Vector3(tx, h, tz)],
          0.028,
          "#2d6a4f"
        );
        for (let tier = 0; tier < 3; tier++) {
          const frac = 0.36 + tier * 0.26;
          const sc = 1.25 - tier * 0.2;
          const px = tx * frac;
          const py = h * frac;
          const pz = tz * frac;
          const c = tier % 2 === 0 ? accentColor : secondaryColor;
          addLeaf(root, [px - 0.12 * sc, py, pz], [0, bend + tier * 0.8, 0.32], [sc, 0.22, sc * 0.68], c);
          addLeaf(root, [px + 0.12 * sc, py + 0.02, pz], [0, bend + tier * 0.8, -0.32], [sc, 0.22, sc * 0.68], secondaryColor);
        }
        if (isFull) {
          const puff = new THREE.Mesh(
            new THREE.SphereGeometry(0.065, 10, 8),
            mat("#f4fcf7", { emissive: "#dcf6e5", emissiveIntensity: 0.25, roughness: 0.4 })
          );
          puff.position.set(tx, h + 0.05, tz);
          root.add(puff);
        }
      }
      break;
    }

    case "emerald-fern": {
      const frondCount = isFull ? 8 : 6;
      for (let i = 0; i < frondCount; i++) {
        const angle = (i / frondCount) * Math.PI * 2 + (i % 2) * 0.12;
        const height = i % 2 === 0 ? 0.72 : 0.58;
        const reach = i % 2 === 0 ? 0.52 : 0.44;
        const dirX = Math.cos(angle);
        const dirZ = Math.sin(angle);
        addStem(
          root,
          [
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(dirX * reach * 0.45, height * 0.72, dirZ * reach * 0.45),
            new THREE.Vector3(dirX * reach, height * 0.58, dirZ * reach),
          ],
          0.022,
          "#285e42"
        );
        for (let l = 1; l <= 4; l++) {
          const t = l / 4.5;
          const bx = dirX * reach * t;
          const bz = dirZ * reach * t;
          const by = height * (0.35 + t * 0.48 - t * t * 0.28);
          const ls = 1.0 - t * 0.42;
          const perpX = -dirZ * 0.095 * ls;
          const perpZ = dirX * 0.095 * ls;
          addLeaf(root, [bx + perpX, by, bz + perpZ], [0, -angle, 0.2], [ls * 0.55, 0.18, ls * 1.1], l % 2 === 0 ? accentColor : secondaryColor);
          addLeaf(root, [bx - perpX, by, bz - perpZ], [0, -angle, -0.2], [ls * 0.55, 0.18, ls * 1.1], secondaryColor);
        }
      }
      break;
    }

    case "lavender-spire": {
      // Base silvery leaf tuft
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        addLeaf(root, [Math.cos(a) * 0.2, 0.14, Math.sin(a) * 0.2], [0, -a, 0.55], [1.45, 0.18, 0.42], "#6c8c78");
      }
      const spires = isFull
        ? [
            [0, 0, 1.02],
            [-0.2, 0.12, 0.82],
            [0.2, -0.08, 0.86],
            [-0.1, -0.2, 0.72],
            [0.14, 0.18, 0.76],
          ]
        : [
            [0, 0, 0.96],
            [-0.2, 0.1, 0.78],
            [0.21, -0.08, 0.8],
          ];
      const budGeo = new THREE.SphereGeometry(0.056, 10, 8);
      for (const [tx, tz, h] of spires) {
        addStem(root, [new THREE.Vector3(0, 0, 0), new THREE.Vector3(tx * 0.5, h * 0.5, tz * 0.5), new THREE.Vector3(tx, h * 0.92, tz)], 0.022, "#5c806a");
        for (let b = 0; b < 5; b++) {
          const y = h * 0.55 + b * 0.085;
          const frac = 1 - b * 0.12;
          const m = mat(b % 2 === 0 ? accentColor : secondaryColor, {
            roughness: 0.48,
            emissive: accentColor,
            emissiveIntensity: glow * 0.8,
          });
          const p1 = new THREE.Mesh(budGeo, m);
          p1.position.set(tx - 0.045 * frac, y, tz);
          p1.scale.set(frac, 0.9, frac);
          const p2 = new THREE.Mesh(budGeo, m);
          p2.position.set(tx + 0.045 * frac, y + 0.015, tz + 0.01);
          p2.scale.set(frac, 0.9, frac);
          const p3 = new THREE.Mesh(budGeo, m);
          p3.position.set(tx, y + 0.01, tz - 0.04 * frac);
          p3.scale.set(frac, 0.9, frac);
          root.add(p1, p2, p3);
        }
      }
      break;
    }

    case "terracotta-tulip": {
      const tulips = isFull
        ? [
            [0, 0, 0.88, 1.1],
            [-0.25, 0.14, 0.66, 0.84],
            [0.24, -0.1, 0.72, 0.88],
          ]
        : [
            [0, 0, 0.84, 1.05],
            [-0.23, 0.1, 0.64, 0.82],
          ];
      // Broad upright leaves
      addLeaf(root, [-0.22, 0.34, -0.06], [0, 0.2, 0.32], [0.95, 2.2, 0.36], "#468456");
      addLeaf(root, [0.22, 0.36, 0.06], [0, -0.25, -0.32], [0.95, 2.3, 0.36], "#3b7249");

      for (const [tx, tz, h, sc] of tulips) {
        addStem(root, [new THREE.Vector3(0, 0, 0), new THREE.Vector3(tx * 0.5, h * 0.5, tz * 0.5), new THREE.Vector3(tx, h, tz)], 0.032, "#3b7a4c");
        const cup = new THREE.Group();
        const petalGeo = new THREE.SphereGeometry(0.11, 14, 12);
        const outerM = mat(accentColor, { roughness: 0.4, emissive: accentColor, emissiveIntensity: glow * 0.7 });
        const innerM = mat(secondaryColor, { roughness: 0.38, emissive: secondaryColor, emissiveIntensity: glow * 0.8 });
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          const p = new THREE.Mesh(petalGeo, i % 2 === 0 ? outerM : innerM);
          p.scale.set(0.75, 1.4, 0.52);
          p.position.set(Math.cos(a) * 0.065, 0.09, Math.sin(a) * 0.065);
          p.rotation.y = -a;
          p.rotation.z = -0.15;
          cup.add(p);
        }
        cup.position.set(tx, h - 0.02, tz);
        cup.scale.setScalar(sc);
        root.add(cup);
      }
      break;
    }

    case "bluebell-iris": {
      addLeaf(root, [-0.18, 0.38, 0.04], [0, 0.2, 0.24], [0.55, 2.6, 0.26], "#467f5a");
      addLeaf(root, [0.18, 0.4, -0.04], [0, -0.2, -0.22], [0.55, 2.7, 0.26], "#3b6e4e");
      addStem(root, [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(0, 0.84, 0)], 0.032, "#386d4c");

      const iris = new THREE.Group();
      const sGeo = new THREE.SphereGeometry(0.11, 12, 10);
      const topM = mat(secondaryColor, { roughness: 0.38, emissive: secondaryColor, emissiveIntensity: glow * 0.8 });
      const fallM = mat(accentColor, { roughness: 0.4, emissive: accentColor, emissiveIntensity: glow });
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const std = new THREE.Mesh(sGeo, topM);
        std.scale.set(0.7, 1.35, 0.38);
        std.position.set(Math.cos(a) * 0.075, 0.12, Math.sin(a) * 0.075);
        std.rotation.y = -a;
        iris.add(std);

        const fall = new THREE.Mesh(sGeo, fallM);
        fall.scale.set(0.82, 0.46, 1.4);
        fall.position.set(Math.cos(a + 0.55) * 0.17, -0.02, Math.sin(a + 0.55) * 0.17);
        fall.rotation.y = -(a + 0.55);
        fall.rotation.x = 0.5;
        iris.add(fall);
      }
      const throat = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), mat("#f6c95e", { emissive: "#f4b938", emissiveIntensity: 0.32 }));
      throat.position.y = 0.02;
      iris.add(throat);
      iris.position.set(0, 0.86, 0);
      iris.scale.setScalar(isFull ? 1.18 : 1.0);
      root.add(iris);

      if (isFull) {
        addStem(root, [new THREE.Vector3(0, 0.12, 0), new THREE.Vector3(-0.22, 0.48, 0.14)], 0.022, "#386d4c");
        const side = iris.clone();
        side.scale.setScalar(0.62);
        side.position.set(-0.24, 0.52, 0.14);
        root.add(side);
      }
      break;
    }

    case "rosemary-bonsai": {
      // Sculpted curving bonsai trunk
      addStem(
        root,
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0.11, 0.28, 0.04),
          new THREE.Vector3(-0.08, 0.58, -0.04),
          new THREE.Vector3(-0.04, 0.88, 0.02),
        ],
        0.072,
        "#6f5139"
      );
      addStem(root, [new THREE.Vector3(0.04, 0.42, 0.02), new THREE.Vector3(-0.28, 0.52, 0.08)], 0.042, "#6f5139");
      addStem(root, [new THREE.Vector3(-0.04, 0.62, -0.02), new THREE.Vector3(0.28, 0.68, -0.08)], 0.038, "#6f5139");

      const pads: Array<[number, number, number, number]> = [
        [-0.31, 0.56, 0.08, 0.24],
        [0.3, 0.72, -0.08, 0.21],
        [-0.04, 0.94, 0.02, isFull ? 0.3 : 0.26],
      ];
      for (const [px, py, pz, r] of pads) {
        const lower = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat(accentColor, { roughness: 0.72 }));
        lower.scale.set(1.25, 0.46, 1.15);
        lower.position.set(px, py, pz);
        root.add(lower);

        const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.84, 14, 10), mat(secondaryColor, { roughness: 0.66 }));
        cap.scale.set(1.15, 0.4, 1.05);
        cap.position.set(px, py + 0.045, pz);
        root.add(cap);

        if (isFull) {
          for (let b = 0; b < 3; b++) {
            const bl = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), mat("#e8f0fc", { emissive: "#c8dcff", emissiveIntensity: 0.3 }));
            bl.position.set(px + (b - 1) * 0.1, py + 0.08, pz + (b % 2 === 0 ? 0.06 : -0.05));
            root.add(bl);
          }
        }
      }
      break;
    }

    case "cherry-blossom": {
      addStem(
        root,
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-0.08, 0.32, 0.02),
          new THREE.Vector3(0.06, 0.68, -0.02),
          new THREE.Vector3(0, 0.96, 0),
        ],
        0.07,
        "#5d4238"
      );
      addStem(root, [new THREE.Vector3(-0.02, 0.52, 0), new THREE.Vector3(-0.32, 0.74, 0.12)], 0.038, "#5d4238");
      addStem(root, [new THREE.Vector3(0.04, 0.6, 0), new THREE.Vector3(0.32, 0.78, -0.1)], 0.036, "#5d4238");

      const puffs: Array<[number, number, number, number, string]> = [
        [0, 1.02, 0, isFull ? 0.32 : 0.28, accentColor],
        [-0.31, 0.8, 0.12, 0.24, secondaryColor],
        [0.31, 0.82, -0.1, 0.24, secondaryColor],
        [-0.14, 0.92, -0.16, 0.2, "#fadce3"],
        [0.16, 0.9, 0.16, 0.21, "#fce4ea"],
      ];
      for (const [x, y, z, r, c] of puffs) {
        const puff = new THREE.Mesh(
          new THREE.IcosahedronGeometry(r, 2),
          mat(c, { roughness: 0.58, emissive: c, emissiveIntensity: glow * 0.65 })
        );
        puff.scale.set(1.15, 0.78, 1.08);
        puff.position.set(x, y, z);
        root.add(puff);
      }
      // Fallen delicate pink petals on the soil
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), mat(i % 2 === 0 ? secondaryColor : accentColor));
        p.scale.set(1.2, 0.25, 0.8);
        p.position.set(Math.cos(a) * 0.28, 0.025, Math.sin(a) * 0.26);
        root.add(p);
      }
      break;
    }

    case "golden-lotus": {
      // Three jade lily pads resting flush on soil
      const pads: Array<[number, number, number, string]> = [
        [0, 0, 0.34, "#3f8d6a"],
        [-0.26, 0.16, 0.24, "#2f6f52"],
        [0.26, -0.14, 0.24, "#4b9c77"],
      ];
      for (const [x, z, r, c] of pads) {
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.95, 0.038, 22), mat(c, { roughness: 0.45 }));
        pad.position.set(x, 0.025, z);
        root.add(pad);
      }
      // Layered luminous golden petals
      const lotus = new THREE.Group();
      const outerGeo = new THREE.SphereGeometry(0.11, 12, 10);
      for (let ring = 0; ring < 3; ring++) {
        const count = ring === 0 ? 8 : ring === 1 ? 7 : 6;
        const rad = ring === 0 ? 0.22 : ring === 1 ? 0.15 : 0.08;
        const yOff = ring * 0.065;
        const tilt = ring === 0 ? 0.95 : ring === 1 ? 0.58 : 0.26;
        const color = ring === 0 ? accentColor : ring === 1 ? secondaryColor : "#fff4cc";
        const m = mat(color, { roughness: 0.3, emissive: color, emissiveIntensity: 0.18 + glow });
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + ring * 0.4;
          const p = new THREE.Mesh(outerGeo, m);
          p.scale.set(0.68, 1.45, 0.32);
          p.position.set(Math.cos(a) * rad, 0.18 + yOff, Math.sin(a) * rad);
          p.rotation.y = -a + Math.PI / 2;
          p.rotation.x = tilt;
          lotus.add(p);
        }
      }
      const gem = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 14, 12),
        mat("#ffe37c", { emissive: "#ffbf2b", emissiveIntensity: 0.65, roughness: 0.22 })
      );
      gem.position.y = 0.25;
      lotus.add(gem);
      lotus.scale.setScalar(isFull ? 1.18 : 1.0);
      root.add(lotus);
      break;
    }

    case "starlight-orchid":
    default: {
      addLeaf(root, [-0.22, 0.09, 0.06], [0.1, 0.2, 0.2], [1.45, 0.22, 0.8], "#2f5745");
      addLeaf(root, [0.22, 0.09, -0.06], [-0.1, -0.2, -0.2], [1.45, 0.22, 0.8], "#3a6953");
      addStem(
        root,
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-0.08, 0.46, 0.02),
          new THREE.Vector3(0.08, 0.86, 0),
          new THREE.Vector3(0.32, 0.96, 0.06),
        ],
        0.03,
        "#446d59"
      );
      const b1 = createOrchidFlower(accentColor, secondaryColor, isFull ? 1.08 : 0.95, glow);
      b1.position.set(0.06, 0.82, 0.06);
      root.add(b1);
      const b2 = createOrchidFlower(accentColor, secondaryColor, isFull ? 0.95 : 0.82, glow);
      b2.position.set(-0.06, 0.56, 0.08);
      b2.rotation.y = 0.35;
      root.add(b2);
      const b3 = createOrchidFlower(accentColor, secondaryColor, isFull ? 0.82 : 0.7, glow);
      b3.position.set(0.32, 0.92, 0.1);
      b3.rotation.y = -0.35;
      root.add(b3);
      if (isFull) {
        const b4 = createOrchidFlower(accentColor, secondaryColor, 0.74, glow);
        b4.position.set(-0.22, 0.7, -0.04);
        b4.rotation.y = 0.65;
        root.add(b4);
      }
      break;
    }
  }

  // Subtle floating golden halo ring for flourishing plants
  if (isFull) {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.012, 8, 32),
      mat("#f7d469", { emissive: "#f4bd36", emissiveIntensity: 0.65, roughness: 0.25 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.06;
    halo.name = "flourish-halo";
    root.add(halo);
  }

  enableShadows(root);
  return root;
}

export function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
}
