import * as THREE from 'three';

export function createSky(scene) {
  const clouds = [];

  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.7,
    roughness: 0.9,
    metalness: 0,
    depthWrite: false,
  });

  for (let i = 0; i < 200; i++) {
    const size = 100 + Math.random() * 400;
    const cloudGroup = new THREE.Group();

    const numPuffs = 4 + Math.floor(Math.random() * 6);
    for (let j = 0; j < numPuffs; j++) {
      const r = size * (0.3 + Math.random() * 0.5);
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(r, 7, 7),
        cloudMat
      );
      puff.position.set(
        (Math.random() - 0.5) * size * 1.5,
        (Math.random() - 0.5) * size * 0.3,
        (Math.random() - 0.5) * size * 0.8
      );
      puff.scale.y = 0.5 + Math.random() * 0.3;
      cloudGroup.add(puff);
    }

    const angle = Math.random() * Math.PI * 2;
    const dist = 2000 + Math.random() * 8000;
    const alt = 300 + Math.random() * 800;
    cloudGroup.position.set(
      Math.cos(angle) * dist,
      alt,
      Math.sin(angle) * dist
    );

    cloudGroup.userData = {
      driftSpeed: 0.5 + Math.random() * 1.5,
      driftAngle: Math.random() * 0.5 - 0.25,
    };

    scene.add(cloudGroup);
    clouds.push(cloudGroup);
  }

  const farCloudMat = new THREE.MeshStandardMaterial({
    color: 0xddddee,
    transparent: true,
    opacity: 0.3,
    roughness: 1,
    metalness: 0,
    depthWrite: false,
  });

  for (let i = 0; i < 80; i++) {
    const size = 500 + Math.random() * 1000;
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(size, 8, 8),
      farCloudMat
    );
    puff.scale.set(1, 0.3, 0.7);

    const angle = Math.random() * Math.PI * 2;
    const dist = 10000 + Math.random() * 12000;
    puff.position.set(
      Math.cos(angle) * dist,
      -200 + Math.random() * 600,
      Math.sin(angle) * dist
    );

    scene.add(puff);
    clouds.push(puff);
  }

  return { clouds };
}

export function updateSky(clouds, windTime) {
  for (const cloud of clouds) {
    if (cloud.userData.driftSpeed) {
      const drift = cloud.userData;
      cloud.position.x += Math.cos(drift.driftAngle) * drift.driftSpeed;
      cloud.position.z += Math.sin(drift.driftAngle) * drift.driftSpeed;

      if (Math.abs(cloud.position.x) > 12000) cloud.position.x *= -1;
      if (Math.abs(cloud.position.z) > 12000) cloud.position.z *= -1;
    }
  }
}
