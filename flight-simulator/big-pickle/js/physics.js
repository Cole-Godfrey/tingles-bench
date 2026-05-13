import * as THREE from 'three';

const G = 9.81;
const RHO0 = 1.225;

export class Physics {
  constructor() {
    this.pos = new THREE.Vector3(0, 500, 0);
    this.vel = new THREE.Vector3(80, 0, 0);
    this.quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.04, 0, 0));
    this.angVel = new THREE.Vector3(0, 0, 0);

    this.mass = 1200;
    this.wingArea = 16;
    this.wingSpan = 12;
    this.aspectRatio = this.wingSpan * this.wingSpan / this.wingArea;
    this.CD0 = 0.028;
    this.e = 0.78;
    this.k = 1 / (Math.PI * this.aspectRatio * this.e);
    this.CL_alpha = 5.0;
    this.CL_max = 1.5;
    this.stallAngle = 0.26;
    this.maxThrust = 16000;
    this.throttle = 0.5;

    this.Ixx = 3500;
    this.Iyy = 6000;
    this.Izz = 9000;

    this.controls = { pitch: 0, roll: 0, yaw: 0 };
    this.airspeed = 0;
    this.aoa = 0;
    this.vs = 0;

    this.update();
  }

  rho(h) {
    const T0 = 288.15;
    const L = 0.0065;
    const R = 287.05;
    const hM = Math.max(h, 0);
    const T = T0 - L * hM;
    if (T <= 0) return 0;
    return RHO0 * Math.pow(T / T0, G / (L * R) - 1);
  }

  liftCoefficient(alpha) {
    const a = Math.abs(alpha);
    const s = Math.sign(alpha);
    if (a < this.stallAngle) {
      return this.CL_alpha * alpha;
    }
    const postStall = Math.PI / 2 - this.stallAngle;
    const t = Math.min((a - this.stallAngle) / postStall, 1);
    const CL_stall = this.CL_alpha * this.stallAngle;
    return s * (CL_stall * (1 - t) + this.CL_max * t);
  }

  update() {
    const vB = this.vel.clone().applyQuaternion(this.quat.clone().invert());
    this.airspeed = vB.length();
    this.aoa = Math.atan2(-vB.y, vB.x);
    const beta = Math.atan2(vB.z, vB.x);

    const q = 0.5 * this.rho(this.pos.y) * this.airspeed * this.airspeed;
    const CL = this.liftCoefficient(this.aoa);
    const CD = this.CD0 + this.k * CL * CL + 0.04 * beta * beta;

    const liftMag = q * this.wingArea * CL;
    const dragMag = q * this.wingArea * CD;

    const vBNorm = vB.length();
    const vBhat = vBNorm > 0.01 ? vB.clone().divideScalar(vBNorm) : new THREE.Vector3(1, 0, 0);

    const liftDir = new THREE.Vector3(-vBhat.y, vBhat.x, 0).normalize();
    const F_lift_B = liftDir.clone().multiplyScalar(liftMag);
    const F_drag_B = vBhat.clone().multiplyScalar(-dragMag);

    const thrust = this.throttle * this.maxThrust;
    const F_thrust_B = new THREE.Vector3(thrust, 0, 0);

    const F_total_B = new THREE.Vector3().add(F_lift_B).add(F_drag_B).add(F_thrust_B);

    const F_total_W = F_total_B.clone().applyQuaternion(this.quat);
    F_total_W.y -= this.mass * G;

    const accel = F_total_W.clone().divideScalar(this.mass);

    this.vel.add(accel.clone().multiplyScalar(1 / 60));
    this.pos.add(this.vel.clone().multiplyScalar(1 / 60));

    const airFactor = Math.min(this.airspeed / 80, 1.5);
    const rollTorque = this.controls.roll * 30000 * airFactor;
    const pitchTorque = this.controls.pitch * 20000 * airFactor;
    const yawTorque = this.controls.yaw * 10000 * airFactor;

    this.angVel.x += (rollTorque - this.angVel.x * 28000) / this.Ixx * (1 / 60);
    this.angVel.z += (pitchTorque - this.angVel.z * 90000) / this.Izz * (1 / 60);
    this.angVel.y += (yawTorque - this.angVel.y * 55000) / this.Iyy * (1 / 60);

    const angStep = this.angVel.clone().multiplyScalar(1 / 60);
    const dq = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(angStep.x, angStep.y, angStep.z)
    );
    this.quat.multiply(dq);
    this.quat.normalize();

    this.vs = this.vel.y;
    this.altitude = this.pos.y;
  }

  setControls(inputs) {
    this.controls.pitch = inputs.pitch;
    this.controls.roll = inputs.roll;
    this.controls.yaw = inputs.yaw;
    if (inputs.throttleUp) this.throttle = Math.min(1, this.throttle + 0.01);
    if (inputs.throttleDown) this.throttle = Math.max(0, this.throttle - 0.01);
  }

  reset() {
    this.pos.set(0, 500, 0);
    this.vel.set(80, 0, 0);
    this.quat.setFromEuler(new THREE.Euler(0.04, 0, 0));
    this.angVel.set(0, 0, 0);
    this.throttle = 0.5;
  }

  get euler() {
    const e = new THREE.Euler().setFromQuaternion(this.quat, 'YXZ');
    return { heading: e.y, pitch: e.x, roll: e.z };
  }
}
