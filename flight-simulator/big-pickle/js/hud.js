export class HUD {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.data = {
      airspeed: 0, altitude: 0, heading: 0,
      pitch: 0, roll: 0, vs: 0, throttle: 0, aoa: 0,
    };
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  draw() {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);

    const d = this.data;
    const cx = W * 0.5;
    const cy = H * 0.5;

    this.drawPitchLadder(ctx, cx, cy, d.pitch, d.roll);
    this.drawAirspeed(ctx, W * 0.08, cy, d.airspeed);
    this.drawAltitude(ctx, W * 0.92, cy, d.altitude, d.vs);
    this.drawHeading(ctx, cx, H * 0.08, d.heading);
    this.drawThrottle(ctx, W * 0.96, H * 0.3, d.throttle);
    this.drawAoA(ctx, W * 0.04, H * 0.3, d.aoa);
    this.drawCrosshair(ctx, cx, cy, d.roll);
  }

  drawPitchLadder(ctx, cx, cy, pitch, roll) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(roll);

    const fp = 200;
    for (let deg = -90; deg <= 90; deg += 10) {
      const rad = deg * (Math.PI / 180);
      const y = -rad * fp + pitch * fp;
      if (Math.abs(y) > fp * 2.5) continue;

      const isHorizon = deg === 0;
      const lineW = isHorizon ? 120 : (deg % 20 === 0 ? 80 : 50);
      const alpha = 0.7 - Math.abs(y) / (fp * 3) * 0.5;

      ctx.strokeStyle = `rgba(0, 255, 0, ${alpha})`;
      ctx.lineWidth = isHorizon ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(-lineW, y);
      ctx.lineTo(lineW, y);
      ctx.stroke();

      if (deg !== 0) {
        ctx.fillStyle = `rgba(0, 255, 0, ${alpha})`;
        ctx.font = '12px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${deg}\u00b0`, -lineW - 20, y);
        ctx.fillText(`${deg}\u00b0`, lineW + 20, y);
      }
    }
    ctx.restore();
  }

  drawAirspeed(ctx, x, cy, speed) {
    ctx.save();
    const h = 300;
    const y0 = cy - h / 2;

    ctx.strokeStyle = 'rgba(0, 255, 0, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 25, y0, 50, h);

    const speedRatio = Math.min(speed / 300, 1);
    const indicatorY = y0 + h * (1 - speedRatio);

    ctx.fillStyle = 'rgba(0, 255, 0, 0.3)';
    ctx.fillRect(x - 23, indicatorY, 46, y0 + h - indicatorY);

    ctx.fillStyle = 'rgba(0, 255, 0, 0.8)';
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(Math.round(speed).toString(), x, y0 - 5);
    ctx.font = '10px "Courier New", monospace';
    ctx.textBaseline = 'top';
    ctx.fillText('KN', x, y0 - 18);

    ctx.fillStyle = 'rgba(0, 255, 0, 0.6)';
    ctx.fillRect(x - 2, indicatorY - 6, 4, 12);

    for (let i = 0; i <= 10; i++) {
      const tickY = y0 + (i / 10) * h;
      const isMajor = i % 2 === 0;
      ctx.strokeStyle = `rgba(0, 255, 0, ${isMajor ? 0.5 : 0.3})`;
      ctx.lineWidth = isMajor ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(x + (isMajor ? -15 : -8), tickY);
      ctx.lineTo(x - 25, tickY);
      ctx.stroke();

      if (isMajor) {
        ctx.fillStyle = 'rgba(0, 255, 0, 0.4)';
        ctx.font = '10px "Courier New", monospace';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(Math.round(i * 30).toString(), x - 28, tickY);
      }
    }
    ctx.restore();
  }

  drawAltitude(ctx, x, cy, alt, vs) {
    ctx.save();
    const h = 300;
    const y0 = cy - h / 2;

    ctx.strokeStyle = 'rgba(0, 255, 0, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 25, y0, 50, h);

    const altRatio = Math.min(alt / 5000, 1);
    const indicatorY = y0 + h * (1 - altRatio);

    ctx.fillStyle = 'rgba(0, 255, 0, 0.3)';
    ctx.fillRect(x - 23, indicatorY, 46, y0 + h - indicatorY);

    ctx.fillStyle = 'rgba(0, 255, 0, 0.8)';
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(Math.round(alt).toString(), x, y0 - 5);
    ctx.font = '10px "Courier New", monospace';
    ctx.textBaseline = 'top';
    ctx.fillText('FT', x, y0 - 18);

    const vsColor = vs > 0 ? '0, 255, 0' : '255, 100, 50';
    ctx.fillStyle = `rgba(${vsColor}, 0.8)`;
    ctx.font = '12px "Courier New", monospace';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${vs > 0 ? '+' : ''}${Math.round(vs * 60)}`, x, y0 + h + 30);
    ctx.font = '9px "Courier New", monospace';
    ctx.textBaseline = 'top';
    ctx.fillText('FPM', x, y0 + h + 32);

    ctx.fillStyle = 'rgba(0, 255, 0, 0.6)';
    ctx.fillRect(x - 2, indicatorY - 6, 4, 12);

    for (let i = 0; i <= 10; i++) {
      const tickY = y0 + (i / 10) * h;
      const isMajor = i % 2 === 0;
      ctx.strokeStyle = `rgba(0, 255, 0, ${isMajor ? 0.5 : 0.3})`;
      ctx.lineWidth = isMajor ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(x + (isMajor ? 15 : 8), tickY);
      ctx.lineTo(x + 25, tickY);
      ctx.stroke();

      if (isMajor) {
        ctx.fillStyle = 'rgba(0, 255, 0, 0.4)';
        ctx.font = '10px "Courier New", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(Math.round(i * 500).toString(), x + 28, tickY);
      }
    }
    ctx.restore();
  }

  drawHeading(ctx, cx, y, heading) {
    ctx.save();
    const w = 300;
    const x0 = cx - w / 2;
    const deg = ((heading * 180 / Math.PI) % 360 + 360) % 360;

    ctx.strokeStyle = 'rgba(0, 255, 0, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + w, y);
    ctx.stroke();

    for (let i = -60; i <= 60; i += 5) {
      const hdg = (deg + i + 360) % 360;
      const px = cx + (i / 60) * w / 2;
      const isMajor = i % 30 === 0;
      const isMid = i % 10 === 0 && !isMajor;

      const tickH = isMajor ? 15 : isMid ? 10 : 5;
      ctx.strokeStyle = `rgba(0, 255, 0, ${isMajor ? 0.8 : isMid ? 0.5 : 0.3})`;
      ctx.lineWidth = isMajor ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(px, y - tickH);
      ctx.lineTo(px, y + tickH);
      ctx.stroke();

      if (isMajor) {
        ctx.fillStyle = 'rgba(0, 255, 0, 0.8)';
        ctx.font = 'bold 14px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(Math.round(hdg).toString(), px, y + 18);
      }
    }

    ctx.fillStyle = 'rgba(0, 255, 0, 0.9)';
    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${Math.round(deg)}\u00b0`, cx, y - 20);
    ctx.restore();
  }

  drawThrottle(ctx, x, y, throttle) {
    ctx.save();
    const h = 150;
    ctx.strokeStyle = 'rgba(255, 200, 50, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 8, y, 16, h);

    const fillH = throttle * h;
    ctx.fillStyle = 'rgba(255, 200, 50, 0.3)';
    ctx.fillRect(x - 6, y + h - fillH, 12, fillH);

    ctx.fillStyle = 'rgba(255, 200, 50, 0.8)';
    ctx.fillRect(x - 2, y + h - fillH - 3, 4, 6);

    ctx.fillStyle = 'rgba(255, 200, 50, 0.6)';
    ctx.font = '9px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${Math.round(throttle * 100)}%`, x, y + h + 5);
    ctx.fillText('THR', x, y - 15);
    ctx.restore();
  }

  drawAoA(ctx, x, y, aoa) {
    ctx.save();
    const aoaDeg = aoa * 180 / Math.PI;
    const stallDeg = 15;

    ctx.strokeStyle = 'rgba(0, 255, 0, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 8, y, 16, 100);

    const center = y + 50;
    const indicator = center - (aoaDeg / 20) * 50;
    const clamped = Math.max(y + 2, Math.min(y + 98, indicator));

    const color = Math.abs(aoaDeg) > stallDeg ? '255, 50, 50' : '0, 255, 0';
    ctx.fillStyle = `rgba(${color}, 0.8)`;
    ctx.fillRect(x - 6, clamped - 2, 12, 4);

    ctx.strokeStyle = 'rgba(255, 50, 50, 0.6)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    const stallY = center - (stallDeg / 20) * 50;
    ctx.beginPath();
    ctx.moveTo(x - 8, stallY);
    ctx.lineTo(x + 8, stallY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(0, 255, 0, 0.5)';
    ctx.font = '9px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${aoaDeg.toFixed(1)}\u00b0`, x, y + 103);
    ctx.fillText('AOA', x, y - 15);
    ctx.restore();
  }

  drawCrosshair(ctx, cx, cy, roll) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(roll);

    ctx.strokeStyle = 'rgba(0, 255, 0, 0.5)';
    ctx.lineWidth = 1;
    const size = 20;
    ctx.beginPath();
    ctx.moveTo(-size, 0);
    ctx.lineTo(-size * 0.4, 0);
    ctx.moveTo(size * 0.4, 0);
    ctx.lineTo(size, 0);
    ctx.moveTo(0, -size);
    ctx.lineTo(0, -size * 0.4);
    ctx.moveTo(0, size * 0.4);
    ctx.lineTo(0, size);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(0, 255, 0, 0.3)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.arc(0, 0, size * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
