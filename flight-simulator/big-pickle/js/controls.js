import * as THREE from 'three';

export function createControls() {
  const keys = {};

  document.addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    keys[e.key] = true;
    if (e.key === 'Shift') keys['Shift'] = true;
    if (e.key === 'Control') keys['Control'] = true;
    if (e.key === 'r' || e.key === 'R') {
      window.dispatchEvent(new CustomEvent('reset'));
    }
  });

  document.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
    keys[e.key] = false;
    if (e.key === 'Shift') keys['Shift'] = false;
    if (e.key === 'Control') keys['Control'] = false;
  });

  return {
    get inputs() {
      return {
        pitch: (keys['w'] ? 1 : 0) + (keys['s'] ? -1 : 0),
        roll: (keys['a'] ? 1 : 0) + (keys['d'] ? -1 : 0),
        yaw: (keys['q'] ? 1 : 0) + (keys['e'] ? -1 : 0),
        throttleUp: keys['Shift'] || keys['shift'],
        throttleDown: keys['Control'] || keys['ctrl'] || keys['control'],
      };
    }
  };
}
