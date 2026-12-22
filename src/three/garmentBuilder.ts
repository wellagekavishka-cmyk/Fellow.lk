import * as THREE from 'three';

export interface GarmentProfile {
  gender: 'male' | 'female';
  fit: string;
  size?: string;
}

/**
 * Generates a realistic fine cotton jersey knit bump texture.
 */
export function createCottonWeaveTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      // Interlocking vertical jersey knit wales + subtle horizontal slub
      const wale = Math.sin(x * 1.55) * 12;
      const course = Math.cos(y * 1.9 + (x % 4 === 0 ? 0.6 : 0)) * 7;
      const slub = (Math.random() - 0.5) * 11;
      const v = Math.max(48, Math.min(208, Math.round(128 + wale + course + slub)));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 12);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a ribbed knit bump texture specifically for crewneck collar bands & cuff hems.
 */
export function createRibWeaveTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  for (let x = 0; x < size; x += 1) {
    const rib = Math.sin((x / size) * Math.PI * 32) * 56;
    const v = Math.max(30, Math.min(225, Math.round(128 + rib)));
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, 0, 1, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a woven inside-neck brand tag CanvasTexture (ghost-mannequin detail).
 */
export function createNeckLabelTexture(sizeLabel = 'L'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#EAECEF';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = 'rgba(15,23,42,0.18)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 240, 112);

  ctx.fillStyle = '#0D1321';
  ctx.font = '700 38px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FELLOW', 128, 48);

  ctx.fillStyle = '#475569';
  ctx.font = '600 17px monospace';
  ctx.fillText(`EST. 2026  ·  ${sizeLabel.toUpperCase()}`, 128, 90);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft radial contact shadow disc texture for studio grounding.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0,0,0,0.82)');
  grad.addColorStop(0.45, 'rgba(0,0,0,0.34)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a cinematic Galaxy Blue studio backdrop with glowing halo ring (screen-space, never occludes orbiting).
 */
export function createStudioBackdropTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Deep obsidian space base
  ctx.fillStyle = '#03060E';
  ctx.fillRect(0, 0, size, size);

  // Soft atmospheric center bloom
  const radial = ctx.createRadialGradient(size * 0.5, size * 0.45, 40, size * 0.5, size * 0.48, size * 0.56);
  radial.addColorStop(0, 'rgba(22, 119, 255, 0.34)');
  radial.addColorStop(0.38, 'rgba(13, 38, 96, 0.30)');
  radial.addColorStop(0.72, 'rgba(6, 14, 34, 0.14)');
  radial.addColorStop(1, 'rgba(3, 6, 14, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, size, size);

  // Subtle floor reflection bloom at bottom center
  const floorGlow = ctx.createRadialGradient(size * 0.5, size * 0.80, 18, size * 0.5, size * 0.80, size * 0.34);
  floorGlow.addColorStop(0, 'rgba(22, 119, 255, 0.36)');
  floorGlow.addColorStop(0.5, 'rgba(18, 59, 140, 0.16)');
  floorGlow.addColorStop(1, 'rgba(3, 6, 14, 0)');
  ctx.fillStyle = floorGlow;
  ctx.fillRect(0, 0, size, size);

  // Iconic luminous Galaxy Blue circular halo ring behind floating garments
  const cx = size * 0.5;
  const cy = size * 0.44;
  const radius = size * 0.305;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(22, 119, 255, 0.22)';
  ctx.lineWidth = 42;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(56, 146, 255, 0.44)';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(142, 197, 255, 0.72)';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Secondary delicate orbital outer arc
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 34, -Math.PI * 0.78, Math.PI * 0.18);
  ctx.strokeStyle = 'rgba(22, 119, 255, 0.28)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface TorsoDimensions {
  height: number;
  yStart: number;
  baseTopY: number;
  neckHalfSpan: number; // fraction of shoulder half-width
  frontNeckDepth: number;
  backNeckDepth: number;
  shoulderDrop: number;
  isOversized: boolean;
  isCropped: boolean;
  isFemale: boolean;
}

function getTorsoDims(profile: GarmentProfile): TorsoDimensions {
  const lower = profile.fit.toLowerCase();
  const isFemale = profile.gender === 'female';
  const isOversized = lower.includes('oversiz') || lower.includes('boxy');
  const isCropped = lower.includes('crop');

  if (isFemale) {
    const height = isCropped ? 0.80 : isOversized ? 1.08 : 1.04;
    const yStart = isCropped ? -0.22 : -0.49;
    return {
      height,
      yStart,
      baseTopY: yStart + height,
      neckHalfSpan: isOversized ? 0.41 : 0.44, // wider feminine scoop
      frontNeckDepth: isOversized ? 0.132 : 0.148,
      backNeckDepth: 0.038,
      shoulderDrop: isOversized ? 0.125 : 0.102,
      isOversized,
      isCropped,
      isFemale: true,
    };
  }

  const height = isCropped ? 0.90 : isOversized ? 1.20 : 1.15;
  const yStart = isCropped ? -0.28 : -0.56;
  return {
    height,
    yStart,
    baseTopY: yStart + height,
    neckHalfSpan: isOversized ? 0.36 : 0.38,
    frontNeckDepth: isOversized ? 0.102 : 0.112,
    backNeckDepth: 0.028,
    shoulderDrop: isOversized ? 0.135 : 0.112,
    isOversized,
    isCropped,
    isFemale: false,
  };
}

/**
 * Evaluates anatomically sculpted torso half-width (rx), half-depth (rz),
 * and subtle chest/bust shaping at normalized height t (0 = bottom hem, 1 = shoulder top).
 */
function evalTorsoCrossSection(t: number, dims: TorsoDimensions) {
  if (dims.isFemale) {
    // Distinct feminine hourglass / fitted tee silhouette matching IMG_8834
    const shoulderCurve = THREE.MathUtils.smoothstep(t, 0.56, 0.86) * 0.042;
    const upperCapRound = Math.pow(Math.max(0, (t - 0.82) / 0.18), 1.6) * 0.048;
    const bustFullness = Math.exp(-Math.pow((t - 0.655) / 0.175, 2)) * 0.066;
    const waistCinch = dims.isOversized
      ? Math.exp(-Math.pow((t - 0.36) / 0.24, 2)) * 0.022
      : Math.exp(-Math.pow((t - 0.38) / 0.23, 2)) * 0.066;
    const hipFlare = dims.isCropped
      ? Math.exp(-Math.pow((t - 0.02) / 0.20, 2)) * 0.014
      : Math.exp(-Math.pow((t - 0.04) / 0.24, 2)) * 0.050;
    const baseW = dims.isOversized ? 0.38 : 0.344;
    const rx = baseW + shoulderCurve - upperCapRound - waistCinch + hipFlare;
    const rz = 0.156 + bustFullness * 0.85 + hipFlare * 0.30 + (dims.isOversized ? 0.024 : 0);
    return { rx, rz, bustBump: bustFullness, hipBackCurve: hipFlare * 0.42 };
  }

  // Distinct athletic men's tee silhouette (broad straight/boxy streetwear drape)
  const shoulderW = THREE.MathUtils.smoothstep(t, 0.54, 0.85) * 0.048;
  const upperCapRound = Math.pow(Math.max(0, (t - 0.82) / 0.18), 1.6) * 0.052;
  const chestDepth = Math.exp(-Math.pow((t - 0.68) / 0.25, 2)) * 0.052;
  const waistDip = dims.isOversized ? 0 : Math.exp(-Math.pow((t - 0.28) / 0.28, 2)) * 0.022;
  const baseW = dims.isOversized ? 0.43 : 0.388;
  const rx = baseW + shoulderW - upperCapRound - waistDip;
  const rz = 0.188 + chestDepth + (dims.isOversized ? 0.022 : 0);
  return { rx, rz, bustBump: chestDepth * 0.24, hipBackCurve: 0 };
}

/**
 * Computes natural curved shoulder slope and crewneck scoop height.
 * distNorm = 0 center .. 1 outer shoulder edge.
 */
function evalNeckShoulderY(
  distNorm: number,
  side: 'front' | 'back',
  dims: TorsoDimensions,
): number {
  const clamped = Math.min(1, Math.max(0, distNorm));
  // Smooth convex shoulder arch dropping naturally into the deltoid sleeve cap
  const tSh = Math.max(0, (clamped - dims.neckHalfSpan) / Math.max(0.05, 1 - dims.neckHalfSpan));
  const shoulderSlope = (tSh * 0.62 + Math.pow(tSh, 2.0) * 0.38) * (dims.shoulderDrop * 1.18);
  let y = dims.baseTopY - shoulderSlope;

  if (clamped < dims.neckHalfSpan) {
    const k = clamped / dims.neckHalfSpan;
    const scoop = Math.sqrt(Math.max(0, 1 - k * k));
    const depth = side === 'front' ? dims.frontNeckDepth : dims.backNeckDepth;
    y -= scoop * depth;
  }
  return y;
}

/**
 * Shared exact elliptical neckline contour so front shell, back shell, ribbed collar band,
 * and inner back-neck cavity meet with 0 gaps and 0 spikes!
 */
function evalNeckRingPoint(
  ang: number, // 0..2PI (0 = +X right corner, PI/2 = front center, PI = -X left corner, 3PI/2 = back center)
  dims: TorsoDimensions,
): { x: number; y: number; z: number } {
  const cosA = Math.cos(ang);
  const sinA = Math.sin(ang);
  const isFront = sinA >= 0;
  const topProf = evalTorsoCrossSection(0.99, dims);
  const rxNeck = topProf.rx * dims.neckHalfSpan;
  const rzNeck = isFront ? (dims.isFemale ? 0.118 : 0.126) : dims.isFemale ? 0.095 : 0.102;
  const x = cosA * rxNeck;
  const z = sinA * rzNeck;
  const y = evalNeckShoulderY(Math.abs(cosA) * dims.neckHalfSpan, isFront ? 'front' : 'back', dims);
  return { x, y, z };
}

/**
 * Shared vertex position evaluator for torso shell so collar band, bottom hem,
 * interior lining, and torso shells share 100% EXACT seam coordinates.
 */
function evalTorsoVertex(
  side: 'front' | 'back',
  uFrac: number, // 0 left .. 1 right when viewing that side
  t: number, // 0 hem .. 1 top shoulder/neck edge
  dims: TorsoDimensions,
): { x: number; y: number; z: number } {
  const theta = side === 'front' ? Math.PI * (1 - uFrac) : Math.PI * (2 - uFrac);
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const { rx, rz, bustBump, hipBackCurve } = evalTorsoCrossSection(t, dims);

  const superExp = THREE.MathUtils.lerp(0.86, 0.72, THREE.MathUtils.smoothstep(t, 0.25, 0.75));
  let x = Math.sign(cosT) * Math.pow(Math.abs(cosT), superExp) * rx;
  let z = Math.sign(sinT) * Math.pow(Math.abs(sinT), superExp) * rz;

  const distNorm = Math.min(1, Math.abs(x) / Math.max(0.01, rx));

  // Subtle dual-mound feminine bust contour
  if (side === 'front' && dims.isFemale) {
    const lobeL = Math.exp(-Math.pow((uFrac - 0.36) / 0.16, 2));
    const lobeR = Math.exp(-Math.pow((uFrac - 0.64) / 0.16, 2));
    const vBand = Math.exp(-Math.pow((t - 0.65) / 0.15, 2));
    z += (lobeL + lobeR) * vBand * 0.026;
    const underBust = Math.exp(-Math.pow((t - 0.54) / 0.06, 2));
    z -= underBust * Math.pow(Math.sin(uFrac * Math.PI), 1.6) * 0.009;
  } else if (side === 'front') {
    z += bustBump * Math.pow(Math.sin(uFrac * Math.PI), 1.4) * 0.62;
  }

  // Realistic soft organic cotton drape folds
  const lowerWeight = Math.pow(1 - t * 0.88, 1.3);
  const sideBias = Math.sin(uFrac * Math.PI);
  const verticalDrape =
    Math.sin(uFrac * Math.PI * 5 + (side === 'back' ? 1.2 : 0.3)) * 0.009 * lowerWeight +
    Math.sin(uFrac * Math.PI * 9 + (side === 'back' ? 0.5 : 1.9)) * 0.0035 * (lowerWeight + 0.15);

  const armDist = Math.abs(uFrac - 0.5);
  const armZone = Math.exp(-Math.pow((t - 0.59) / 0.12, 2)) * THREE.MathUtils.smoothstep(armDist, 0.16, 0.44);
  const armCrease = Math.sin((t * 14 - armDist * 9) * 1.1) * 0.007 * armZone;

  const lumbarFold =
    side === 'back'
      ? Math.exp(-Math.pow((t - 0.25) / 0.11, 2)) *
        Math.sin(uFrac * Math.PI * 4.2 + 0.6) *
        (dims.isFemale ? 0.013 : 0.008) *
        sideBias
      : 0;

  z += (side === 'front' ? 1 : -1) * ((verticalDrape + armCrease + lumbarFold) * sideBias);

  if (side === 'back' && hipBackCurve > 0) {
    z -= hipBackCurve * sideBias;
  }

  const yLinear = dims.yStart + t * dims.height;
  const yTop = evalNeckShoulderY(distNorm, side, dims);
  const topCurveBlend = Math.pow(t, 2.35);
  const y = THREE.MathUtils.lerp(yLinear, yTop, topCurveBlend);

  // At t -> 1, smoothly converge the collar opening to the EXACT elliptical evalNeckRingPoint
  // and gently round the outer shoulders over (no razor pinch ridge!)
  if (t > 0.72) {
    const shT = (t - 0.72) / 0.28;
    const ease = Math.pow(shT * shT * (3 - 2 * shT), 0.78);
    const rzNeck = side === 'front' ? (dims.isFemale ? 0.118 : 0.126) : dims.isFemale ? 0.095 : 0.102;
    let targetZ = 0;
    if (distNorm < dims.neckHalfSpan) {
      const k = distNorm / dims.neckHalfSpan;
      targetZ = (side === 'front' ? 1 : -1) * Math.sqrt(Math.max(0, 1 - k * k)) * rzNeck;
    }
    z = THREE.MathUtils.lerp(z, targetZ, ease);
  }

  // Subtle inward hem roll thickness right at bottom edge
  if (t < 0.035) {
    const hemCurl = (0.035 - t) / 0.035;
    x *= 1 - hemCurl * 0.010;
    z *= 1 - hemCurl * 0.035;
  }

  return { x, y, z };
}

function buildTorsoHalfGeometry(
  side: 'front' | 'back',
  dims: TorsoDimensions,
): THREE.BufferGeometry {
  const segU = 56;
  const segV = 48;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const { rx: midRx } = evalTorsoCrossSection(0.55, dims);

  for (let iv = 0; iv <= segV; iv++) {
    const t = iv / segV;
    for (let iu = 0; iu <= segU; iu++) {
      const uFrac = iu / segU;
      const { x, y, z } = evalTorsoVertex(side, uFrac, t, dims);
      positions.push(x, y, z);

      const u = x / (midRx * 2.08) + 0.5;
      const v = (y - dims.yStart) / dims.height;
      uvs.push(Math.max(0.01, Math.min(0.99, u)), Math.max(0.01, Math.min(0.99, v)));
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an anatomically sculpted set-in sleeve anchored strictly beneath the outer
 * shoulder ridge so there is ZERO upward bulge or floating shoulder gap!
 * Centers u = 0.5 on the outer sleeve face so sleeve prints sit straight and upright.
 */
function buildCurvedSleeveGeometry(
  side: 'left' | 'right',
  dims: TorsoDimensions,
): { geo: THREE.BufferGeometry; innerLiningGeo: THREE.BufferGeometry; cuffRing: THREE.Vector3[] } {
  const dir = side === 'left' ? 1 : -1;
  const shoulderProf = evalTorsoCrossSection(0.84, dims);
  const midShoulderY = evalNeckShoulderY(0.82, 'front', dims);
  const shoulderEdgeY = evalNeckShoulderY(1.0, 'front', dims);

  const rYTop = dims.isFemale ? (dims.isOversized ? 0.138 : 0.122) : dims.isOversized ? 0.162 : 0.145;
  const rZTop = dims.isFemale ? (dims.isOversized ? 0.132 : 0.118) : dims.isOversized ? 0.156 : 0.138;
  const rYCuff = dims.isFemale ? (dims.isOversized ? 0.112 : 0.096) : dims.isOversized ? 0.134 : 0.118;
  const rZCuff = dims.isFemale ? (dims.isOversized ? 0.106 : 0.090) : dims.isOversized ? 0.126 : 0.112;

  // Start sleeve solidly tucked right at the curved upper torso armhole so silhouette is ONE smooth curve
  const rootX = dir * (shoulderProf.rx - (dims.isFemale ? 0.088 : 0.096));
  const rootY = midShoulderY - rYTop * 0.72;

  const sleeveLen = dims.isFemale
    ? dims.isOversized
      ? 0.34
      : 0.255 // crisp short feminine sleeve matching IMG_8834
    : dims.isOversized
      ? 0.42
      : 0.35;

  const outReach = dims.isFemale
    ? dims.isOversized
      ? 0.25
      : 0.195
    : dims.isOversized
      ? 0.295
      : 0.245;

  // Continuous natural shoulder-to-bicep arc hanging smoothly downward (~48 deg)
  const spine = new THREE.CatmullRomCurve3([
    new THREE.Vector3(rootX, rootY, 0),
    new THREE.Vector3(rootX + dir * outReach * 0.34, rootY - sleeveLen * 0.12, -0.002),
    new THREE.Vector3(rootX + dir * outReach * 0.70, rootY - sleeveLen * 0.46, -0.005),
    new THREE.Vector3(rootX + dir * outReach, rootY - sleeveLen * 0.90, -0.008),
  ]);

  const segL = 22;
  const segR = 36;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const cuffRing: THREE.Vector3[] = [];
  const liningRings: THREE.Vector3[][] = [];

  const frames = spine.computeFrenetFrames(segL, false);

  for (let il = 0; il <= segL; il++) {
    const t = il / segL;
    const center = spine.getPoint(t);
    const tangent = frames.tangents[il].clone().normalize();
    const worldZ = new THREE.Vector3(0, 0, 1);
    const upVec = new THREE.Vector3().crossVectors(worldZ, tangent).normalize();
    if (upVec.y < 0) upVec.negate();
    const fwdVec = new THREE.Vector3().crossVectors(tangent, upVec).normalize();

    const ry = THREE.MathUtils.lerp(rYTop, rYCuff, Math.pow(t, 0.85));
    const rz = THREE.MathUtils.lerp(rZTop, rZCuff, Math.pow(t, 0.85));
    const ringPts: THREE.Vector3[] = [];

    for (let ir = 0; ir <= segR; ir++) {
      const vFrac = ir / segR;
      const ang = (vFrac - 0.5) * Math.PI * 2;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);

      const fold = Math.sin(ang * 3 + t * 2.2) * 0.0038 * Math.pow(t, 0.75);
      // Slight gentle inward taper right inside shoulder socket so torso covers root seam
      const rootTuck = t < 0.10 ? 0.94 + (t / 0.10) * 0.06 : 1.0;

      const pt = center
        .clone()
        .addScaledVector(upVec, cosA * (ry + fold) * rootTuck)
        .addScaledVector(fwdVec, sinA * (rz + fold * 0.6) * rootTuck);

      // Gentle upper slope clamp right along outer shoulder line so shoulder & sleeve merge seamlessly!
      const maxTopY =
        shoulderEdgeY + 0.055 - Math.max(0, (Math.abs(pt.x) - shoulderProf.rx * 0.82) * 0.52);
      if (pt.y > maxTopY) {
        pt.y = THREE.MathUtils.lerp(pt.y, maxTopY, 0.78);
      }

      positions.push(pt.x, pt.y, pt.z);
      uvs.push(vFrac, 1 - t);

      if (il >= segL - 6) {
        const innerPt = pt.clone().lerp(center, 0.055);
        ringPts.push(innerPt);
      }
      if (ir < segR && il === segL) {
        cuffRing.push(pt.clone());
      }
    }
    if (il >= segL - 6) liningRings.push(ringPts);
  }

  for (let il = 0; il < segL; il++) {
    for (let ir = 0; ir < segR; ir++) {
      const a = il * (segR + 1) + ir;
      const b = a + 1;
      const c = a + (segR + 1);
      const d = c + 1;
      if (dir > 0) {
        indices.push(a, c, d);
        indices.push(a, d, b);
      } else {
        indices.push(a, d, c);
        indices.push(a, b, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Build real hollow inner cloth cuff lining so side views look like real open cotton sleeves (NO sphere ball!)
  const lPos: number[] = [];
  const lIdx: number[] = [];
  for (let r = 0; r < liningRings.length; r++) {
    for (let ir = 0; ir <= segR; ir++) {
      const p = liningRings[r][ir];
      lPos.push(p.x, p.y, p.z);
    }
  }
  for (let r = 0; r < liningRings.length - 1; r++) {
    for (let ir = 0; ir < segR; ir++) {
      const a = r * (segR + 1) + ir;
      const b = a + 1;
      const c = a + (segR + 1);
      const d = c + 1;
      lIdx.push(a, d, c);
      lIdx.push(a, b, d);
    }
  }
  const innerLiningGeo = new THREE.BufferGeometry();
  innerLiningGeo.setAttribute('position', new THREE.Float32BufferAttribute(lPos, 3));
  innerLiningGeo.setIndex(lIdx);
  innerLiningGeo.computeVertexNormals();

  return { geo, innerLiningGeo, cuffRing };
}

/**
 * Builds a smooth, flat ribbed crewneck collar strap riding directly on evalNeckRingPoint
 * so front/back/shoulder neckline corners match with zero rabbit-ear spikes!
 */
function buildRibbedCollarBand(dims: TorsoDimensions): THREE.BufferGeometry {
  const seg = 64;
  const bandHeight = dims.isFemale ? 0.028 : 0.035;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= 3; iv++) {
    // 0: outer bottom seam, 1: outer top lip, 2: inner top lip, 3: inner bottom seam
    const yOff = iv === 0 || iv === 3 ? -bandHeight * 0.30 : bandHeight * 0.65;
    const radScale = iv === 0 ? 1.045 : iv === 1 ? 1.02 : iv === 2 ? 0.945 : 0.935;

    for (let iu = 0; iu <= seg; iu++) {
      const f = iu / seg;
      const ang = f * Math.PI * 2;
      const base = evalNeckRingPoint(ang, dims);
      const x = base.x * radScale;
      const z = base.z * radScale;
      const y = base.y + yOff - (iv === 2 ? 0.002 : 0);

      positions.push(x, y, z);
      uvs.push(f * 3, iv / 3);
    }
  }

  for (let iv = 0; iv < 3; iv++) {
    for (let iu = 0; iu < seg; iu++) {
      const a = iv * (seg + 1) + iu;
      const b = a + 1;
      const c = a + (seg + 1);
      const d = c + 1;
      indices.push(a, c, d);
      indices.push(a, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the shaded interior back-neck cloth shell visible strictly inside the front collar opening.
 */
function buildInnerBackNeckShell(dims: TorsoDimensions): THREE.BufferGeometry {
  const segU = 32;
  const segV = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const minU = 0.5 - dims.neckHalfSpan * 0.60;
  const maxU = 0.5 + dims.neckHalfSpan * 0.60;

  for (let iv = 0; iv <= segV; iv++) {
    const t = THREE.MathUtils.lerp(0.76, 0.99, iv / segV);
    for (let iu = 0; iu <= segU; iu++) {
      const uFrac = THREE.MathUtils.lerp(minU, maxU, iu / segU);
      const pt = evalTorsoVertex('back', uFrac, t, dims);
      positions.push(pt.x * 0.96, pt.y - 0.004, pt.z + 0.012);
      uvs.push(iu / segU, iv / segV);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, d, b);
      indices.push(a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a subtle interior bottom hem skirt lining so slight upward viewing angles show real cloth depth.
 */
function buildInnerHemSkirt(dims: TorsoDimensions): THREE.BufferGeometry {
  const seg = 48;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= 1; iv++) {
    const t = iv === 0 ? 0.004 : 0.14;
    for (let iu = 0; iu <= seg; iu++) {
      const f = iu / seg;
      const isFront = f <= 0.5;
      const uFrac = isFront ? f * 2 : (f - 0.5) * 2;
      const pt = evalTorsoVertex(isFront ? 'front' : 'back', uFrac, t, dims);
      positions.push(pt.x * 0.965, pt.y, pt.z * 0.95);
    }
  }

  for (let iu = 0; iu < seg; iu++) {
    const a = iu;
    const b = a + 1;
    const c = a + (seg + 1);
    const d = c + 1;
    indices.push(a, c, d);
    indices.push(a, d, b);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface BuiltGarment {
  group: THREE.Group;
  frontMaterial: THREE.MeshPhysicalMaterial;
  backMaterial: THREE.MeshPhysicalMaterial;
  leftSleeveMaterial: THREE.MeshPhysicalMaterial;
  rightSleeveMaterial: THREE.MeshPhysicalMaterial;
  collarMaterial: THREE.MeshPhysicalMaterial;
  trimMaterial: THREE.MeshPhysicalMaterial;
  setGarmentColor: (hex: string) => void;
  dispose: () => void;
}

export function buildGarmentAssembly(
  profile: GarmentProfile,
  weaveBump: THREE.CanvasTexture,
  textures: {
    front: THREE.CanvasTexture;
    back: THREE.CanvasTexture;
    leftSleeve: THREE.CanvasTexture;
    rightSleeve: THREE.CanvasTexture;
  },
): BuiltGarment {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const dims = getTorsoDims(profile);

  const ribBump = createRibWeaveTexture();
  const labelTex = createNeckLabelTexture(profile.size || (dims.isFemale ? 'S' : 'L'));
  disposables.push(ribBump, labelTex);

  // Calibrated matte combed cotton PBR shader matching realistic jersey drape
  const makeFabricMat = (map: THREE.CanvasTexture) =>
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map,
      bumpMap: weaveBump,
      bumpScale: 0.0046,
      roughness: 0.91,
      metalness: 0.0,
      sheen: 0.36,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color('#DCE6F5'),
      envMapIntensity: 0.24,
      side: THREE.DoubleSide,
    });

  const frontMaterial = makeFabricMat(textures.front);
  const backMaterial = makeFabricMat(textures.back);
  const leftSleeveMaterial = makeFabricMat(textures.leftSleeve);
  const rightSleeveMaterial = makeFabricMat(textures.rightSleeve);

  const collarMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    bumpMap: ribBump,
    bumpScale: 0.011,
    roughness: 0.93,
    metalness: 0.0,
    sheen: 0.34,
    sheenRoughness: 0.76,
    sheenColor: new THREE.Color('#DCE6F5'),
    envMapIntensity: 0.22,
    side: THREE.DoubleSide,
  });

  const trimMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.94,
    metalness: 0.0,
    sheen: 0.24,
    sheenRoughness: 0.8,
  });

  const innerClothMaterial = new THREE.MeshStandardMaterial({
    color: 0x1a202c,
    roughness: 0.96,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const labelMaterial = new THREE.MeshStandardMaterial({
    map: labelTex,
    roughness: 0.82,
    metalness: 0.0,
    side: THREE.FrontSide,
  });

  disposables.push(
    frontMaterial,
    backMaterial,
    leftSleeveMaterial,
    rightSleeveMaterial,
    collarMaterial,
    trimMaterial,
    innerClothMaterial,
    labelMaterial,
  );

  // 1. Sculpted Front & Back Torso Shells
  const frontGeo = buildTorsoHalfGeometry('front', dims);
  const backGeo = buildTorsoHalfGeometry('back', dims);
  const frontMesh = new THREE.Mesh(frontGeo, frontMaterial);
  const backMesh = new THREE.Mesh(backGeo, backMaterial);
  frontMesh.castShadow = true;
  frontMesh.receiveShadow = true;
  backMesh.castShadow = true;
  backMesh.receiveShadow = true;
  group.add(frontMesh, backMesh);
  disposables.push(frontGeo, backGeo);

  // 2. Curved Set-In Sleeves (left & right) with Double-Needle Cuff Hem Rings
  const leftBuilt = buildCurvedSleeveGeometry('left', dims);
  const rightBuilt = buildCurvedSleeveGeometry('right', dims);

  const leftSleeve = new THREE.Mesh(leftBuilt.geo, leftSleeveMaterial);
  leftSleeve.castShadow = true;
  leftSleeve.receiveShadow = true;
  const rightSleeve = new THREE.Mesh(rightBuilt.geo, rightSleeveMaterial);
  rightSleeve.castShadow = true;
  rightSleeve.receiveShadow = true;
  group.add(leftSleeve, rightSleeve);
  disposables.push(leftBuilt.geo, rightBuilt.geo);

  // Folded cuff trim rings around both sleeve openings
  [leftBuilt.cuffRing, rightBuilt.cuffRing].forEach((ring) => {
    const cuffGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), 40, 0.0068, 8, true);
    const cuffMesh = new THREE.Mesh(cuffGeo, trimMaterial);
    group.add(cuffMesh);
    disposables.push(cuffGeo);
  });

  // 3. Flat Ribbed Crewneck Collar Band (replaces old thick donut tube!)
  const collarGeo = buildRibbedCollarBand(dims);
  const collarMesh = new THREE.Mesh(collarGeo, collarMaterial);
  collarMesh.castShadow = true;
  collarMesh.receiveShadow = true;
  group.add(collarMesh);
  disposables.push(collarGeo);

  // 4. Shaded Ghost-Mannequin Interior Back-Neck Shell + Woven FELLOW Neck Label
  const innerNeckGeo = buildInnerBackNeckShell(dims);
  const innerNeckMesh = new THREE.Mesh(innerNeckGeo, innerClothMaterial);
  group.add(innerNeckMesh);
  disposables.push(innerNeckGeo);

  const labelGeo = new THREE.PlaneGeometry(dims.isFemale ? 0.115 : 0.125, dims.isFemale ? 0.056 : 0.060);
  const labelMesh = new THREE.Mesh(labelGeo, labelMaterial);
  const backNeckPt = evalTorsoVertex('back', 0.5, 0.925, dims);
  labelMesh.position.set(0, backNeckPt.y - 0.018, backNeckPt.z + 0.022);
  labelMesh.rotation.x = 0.06;
  group.add(labelMesh);
  disposables.push(labelGeo);

  // 5. Shaded Interior Hem Lining Skirt (gives authentic cloth thickness when orbiting slightly low)
  const skirtGeo = buildInnerHemSkirt(dims);
  const skirtMesh = new THREE.Mesh(skirtGeo, innerClothMaterial);
  group.add(skirtMesh);
  disposables.push(skirtGeo);

  // 6. Double-Needle Bottom Hem Ring matching EXACT torso lower contour
  const hemPts: THREE.Vector3[] = [];
  const hemSamples = 56;
  for (let i = 0; i < hemSamples; i++) {
    const f = i / hemSamples;
    const isFront = f < 0.5;
    const uFrac = isFront ? f * 2 : (f - 0.5) * 2;
    const pt = evalTorsoVertex(isFront ? 'front' : 'back', uFrac, 0.016, dims);
    hemPts.push(new THREE.Vector3(pt.x * 1.003, pt.y, pt.z * 1.008));
  }
  const hemGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hemPts, true), 64, 0.0082, 8, true);
  const hemMesh = new THREE.Mesh(hemGeo, trimMaterial);
  group.add(hemMesh);
  disposables.push(hemGeo);

  // 7. Hollow shaded inner sleeve cuff linings (real cloth depth with zero floating spheres!)
  [leftBuilt.innerLiningGeo, rightBuilt.innerLiningGeo].forEach((linGeo) => {
    const linMesh = new THREE.Mesh(linGeo, innerClothMaterial);
    group.add(linMesh);
    disposables.push(linGeo);
  });

  // Dynamic PBR colour tinting across collar, trim, inner lining, and sheen
  const setGarmentColor = (hex: string) => {
    const base = new THREE.Color(hex);
    const lum = 0.2126 * base.r + 0.7152 * base.g + 0.0722 * base.b;

    collarMaterial.color.copy(base).multiplyScalar(lum > 0.7 ? 0.96 : 0.98);
    trimMaterial.color.copy(base).multiplyScalar(lum > 0.7 ? 0.91 : 0.86);
    // Shaded inner ghost-mannequin cavity always reads distinctly darker than exterior fabric
    innerClothMaterial.color.copy(base).multiplyScalar(lum > 0.65 ? 0.66 : lum < 0.08 ? 0.45 : 0.56);

    const sheenTint =
      lum > 0.7
        ? base.clone().lerp(new THREE.Color('#E8EEF8'), 0.35)
        : base.clone().lerp(new THREE.Color('#A8C5F5'), 0.48);

    const targetSheen = lum < 0.12 ? 0.54 : lum > 0.75 ? 0.24 : 0.38;
    [frontMaterial, backMaterial, leftSleeveMaterial, rightSleeveMaterial, collarMaterial].forEach((m) => {
      m.sheenColor.copy(sheenTint);
      m.sheen = targetSheen;
    });
  };

  return {
    group,
    frontMaterial,
    backMaterial,
    leftSleeveMaterial,
    rightSleeveMaterial,
    collarMaterial,
    trimMaterial,
    setGarmentColor,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
