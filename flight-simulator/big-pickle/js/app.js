import * as THREE from 'three';
import { createScene } from './scene.js';
import { createTerrain } from './terrain.js';
import { createAircraft } from './aircraft.js';
import { createControls } from './controls.js';
import { Physics } from './physics.js';
import { createSky, updateSky } from './sky.js';
import { HUD } from './hud.js';

const { scene, camera, renderer } = createScene();
const terrain = createTerrain(scene);
const aircraft = createAircraft();
scene.add(aircraft);

const sky = createSky(scene);
const controls = createControls();
const physics = new Physics();
const hud = new HUD(document.getElementById('hud-canvas'));

document.getElementById('loading').style.display = 'none';

let windTime = 0;

let chaseCam = {
  distance: 30,
  height: 8,
  lookAhead: 15,
};

function updateCamera() {
  const forward = new THREE.Vector3(1, 0, 0).applyQuaternion(physics.quat);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(physics.quat);

  const desired = physics.pos.clone()
    .add(forward.clone().multiplyScalar(-chaseCam.distance))
    .add(up.clone().multiplyScalar(chaseCam.height));

  camera.position.lerp(desired, 0.05);

  const lookTarget = physics.pos.clone()
    .add(forward.clone().multiplyScalar(chaseCam.lookAhead));
  camera.lookAt(lookTarget);
}

function gameLoop() {
  requestAnimationFrame(gameLoop);

  const inputs = controls.inputs;
  physics.setControls(inputs);
  physics.update();

  aircraft.position.copy(physics.pos);

  const euler = physics.euler;
  const aq = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(euler.pitch, euler.heading, euler.roll)
  );
  aircraft.quaternion.copy(aq);

  const { propeller } = aircraft.userData;
  if (propeller) {
    propeller.rotation.z += physics.airspeed * 0.5;
  }

  const terrainHeight = terrain.getHeight(physics.pos.x, physics.pos.z);
  if (physics.pos.y < terrainHeight + 2) {
    physics.pos.y = terrainHeight + 2;
    const groundNormal = new THREE.Vector3(0, 1, 0);
    const velDot = physics.vel.dot(groundNormal);
    if (velDot < 0) {
      physics.vel.add(groundNormal.clone().multiplyScalar(-velDot * 1.5));
      physics.vel.multiplyScalar(0.7);
    }
  }

  windTime += 1 / 60;
  updateSky(sky.clouds, windTime);

  updateCamera();

  hud.data.airspeed = physics.airspeed;
  hud.data.altitude = physics.pos.y;
  hud.data.heading = euler.heading;
  hud.data.pitch = euler.pitch;
  hud.data.roll = euler.roll;
  hud.data.vs = physics.vs;
  hud.data.throttle = physics.throttle;
  hud.data.aoa = physics.aoa;
  hud.draw();

  renderer.render(scene, camera);
}

window.addEventListener('reset', () => {
  physics.reset();
});

gameLoop();
