import * as THREE from 'three';

export function createAircraft() {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.4, metalness: 0.6 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x2255aa, roughness: 0.5, metalness: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x88ccff, roughness: 0.1, metalness: 0.0, transparent: true, opacity: 0.6 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.8, metalness: 0.1 });

  const fuseGeo = new THREE.CylinderGeometry(1.2, 0.6, 8, 10, 1);
  fuseGeo.rotateZ(Math.PI / 2);
  const fuse = new THREE.Mesh(fuseGeo, bodyMat);
  fuse.castShadow = true;
  group.add(fuse);

  const noseGeo = new THREE.ConeGeometry(1.2, 2, 10);
  noseGeo.rotateZ(-Math.PI / 2);
  const nose = new THREE.Mesh(noseGeo, accentMat);
  nose.position.x = 5;
  nose.castShadow = true;
  group.add(nose);

  const wingGeo = new THREE.BoxGeometry(12, 0.15, 2.5);
  const wing = new THREE.Mesh(wingGeo, bodyMat);
  wing.position.set(0, -0.3, 0);
  wing.castShadow = true;
  wing.receiveShadow = true;
  group.add(wing);

  for (let side = -1; side <= 1; side += 2) {
    const tipGeo = new THREE.BoxGeometry(0.2, 1.5, 1.2);
    const tip = new THREE.Mesh(tipGeo, accentMat);
    tip.position.set(0, -0.3, side * 6.5);
    tip.castShadow = true;
    group.add(tip);
  }

  const tailWingGeo = new THREE.BoxGeometry(3.5, 0.12, 1);
  const tailWing = new THREE.Mesh(tailWingGeo, bodyMat);
  tailWing.position.set(-4.2, 0.2, 0);
  group.add(tailWing);

  const finGeo = new THREE.BoxGeometry(0.12, 1.8, 1.2);
  const fin = new THREE.Mesh(finGeo, accentMat);
  fin.position.set(-4.2, 1.1, 0);
  group.add(fin);

  const cockpitGeo = new THREE.SphereGeometry(0.8, 8, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const cockpit = new THREE.Mesh(cockpitGeo, glassMat);
  cockpit.position.set(2.5, 0.6, 0);
  cockpit.scale.set(1, 0.7, 1);
  group.add(cockpit);

  const engineGeo = new THREE.CylinderGeometry(0.5, 0.7, 1.2, 8);
  engineGeo.rotateZ(Math.PI / 2);
  const engine = new THREE.Mesh(engineGeo, darkMat);
  engine.position.set(-5, -0.2, 0);
  group.add(engine);

  group.scale.set(1, 1, 1);

  const propeller = new THREE.Group();
  const bladeGeo = new THREE.BoxGeometry(0.05, 2.5, 0.3);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x333333 });
  const blade1 = new THREE.Mesh(bladeGeo, bladeMat);
  blade1.position.x = 0.05;
  propeller.add(blade1);
  const blade2 = blade1.clone();
  blade2.rotation.z = Math.PI / 2;
  propeller.add(blade2);
  propeller.position.x = 6.5;
  group.add(propeller);

  group.userData.propeller = propeller;

  const exhaustGeo = new THREE.CylinderGeometry(0.2, 0.3, 0.3, 6);
  exhaustGeo.rotateZ(Math.PI / 2);
  const exhaustMat = new THREE.MeshStandardMaterial({ color: 0x333333 });
  const exh1 = new THREE.Mesh(exhaustGeo, exhaustMat);
  exh1.position.set(-5.5, -0.3, 0.4);
  group.add(exh1);
  const exh2 = exh1.clone();
  exh2.position.z = -0.4;
  group.add(exh2);

  return group;
}
