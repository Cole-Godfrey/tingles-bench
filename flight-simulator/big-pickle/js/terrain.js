import * as THREE from 'three';

const TERRAIN_SIZE = 20000;
const SEGMENTS = 256;

function hash(x, y) {
  let h = x * 374761393 + y * 668265263;
  h = (h ^ (h >> 13)) * 1274126177;
  return (h ^ (h >> 16)) & 0x7fffffff;
}

function smoothNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const n00 = (hash(ix, iy) & 0xffff) / 65536;
  const n10 = (hash(ix + 1, iy) & 0xffff) / 65536;
  const n01 = (hash(ix, iy + 1) & 0xffff) / 65536;
  const n11 = (hash(ix + 1, iy + 1) & 0xffff) / 65536;
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function fbm(x, y, octaves = 6) {
  let value = 0;
  let amplitude = 1;
  let frequency = 1;
  let maxVal = 0;
  for (let i = 0; i < octaves; i++) {
    value += amplitude * smoothNoise(x * frequency, y * frequency);
    maxVal += amplitude;
    amplitude *= 0.5;
    frequency *= 2;
  }
  return value / maxVal;
}

function getHeight(x, z) {
  const nx = x / 3000;
  const nz = z / 3000;
  let h = fbm(nx, nz, 6);
  h = Math.pow(h, 1.5);
  h = h * 600;
  return h - 50;
}

function getColor(height, maxH, minH) {
  const range = maxH - minH;
  const t = (height - minH) / range;

  if (t < 0.15) {
    const s = t / 0.15;
    return new THREE.Color(0.2 + s * 0.1, 0.4 + s * 0.3, 0.15 + s * 0.05);
  }
  if (t < 0.35) {
    const s = (t - 0.15) / 0.2;
    return new THREE.Color(0.3, 0.7 + s * 0.2, 0.2 + s * 0.1);
  }
  if (t < 0.55) {
    const s = (t - 0.35) / 0.2;
    return new THREE.Color(0.3 + s * 0.3, 0.9 - s * 0.15, 0.3 + s * 0.1);
  }
  if (t < 0.75) {
    const s = (t - 0.55) / 0.2;
    return new THREE.Color(0.6 + s * 0.2, 0.75 - s * 0.15, 0.4 - s * 0.1);
  }
  const s = (t - 0.75) / 0.25;
  return new THREE.Color(0.8 + s * 0.2, 0.6 - s * 0.2, 0.3 - s * 0.2);
}

export function createTerrain(scene) {
  const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, SEGMENTS, SEGMENTS);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  let maxH = -Infinity;
  let minH = Infinity;
  const heights = [];

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = getHeight(x, z);
    heights.push(h);
    pos.setY(i, h);
    if (h > maxH) maxH = h;
    if (h < minH) minH = h;
  }

  for (let i = 0; i < pos.count; i++) {
    const h = heights[i];
    const c = getColor(h, maxH, minH);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.8,
    metalness: 0.1,
    flatShading: false,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  scene.add(mesh);

  const waterGeo = new THREE.PlaneGeometry(TERRAIN_SIZE * 2, TERRAIN_SIZE * 2);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x2a6f8f,
    transparent: true,
    opacity: 0.6,
    roughness: 0.1,
    metalness: 0.3,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = -10;
  water.receiveShadow = true;
  scene.add(water);

  return { mesh, water, getHeight };
}
