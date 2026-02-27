const { mouse, screen, Point, straightTo } = require('@nut-tree-fork/nut-js');

// Simple smooth noise using sine combinations (avoids external deps)
function smoothNoise(t) {
  return (
    Math.sin(t * 1.0) * 0.5 +
    Math.sin(t * 2.3 + 1.7) * 0.3 +
    Math.sin(t * 4.1 + 3.2) * 0.2
  );
}

class Mover {
  constructor(distanceMin, distanceMax, pauseDuration = 5000, verbose = false) {
    this.distanceMin = distanceMin;
    this.distanceMax = distanceMax;
    this.pauseDuration = pauseDuration;
    this.verbose = verbose;
    this.angle = Math.random() * Math.PI * 2;
    this.t = Math.random() * 1000;
    this.screenW = 0;
    this.screenH = 0;
    this.lastPos = null;
    this.pausedUntil = 0;
  }

  async init() {
    this.screenW = await screen.width();
    this.screenH = await screen.height();
  }

  async jiggle() {
    if (!this.screenW) await this.init();

    const now = Date.now();
    if (now < this.pausedUntil) return;

    const pos = await mouse.getPosition();

    // Detect manual mouse movement
    if (this.lastPos) {
      const dx = pos.x - this.lastPos.x;
      const dy = pos.y - this.lastPos.y;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        this.pausedUntil = now + this.pauseDuration;
        this.lastPos = null;
        console.log('Manual movement detected — pausing 5s');
        return;
      }
    }

    // Gradually drift the angle using smooth noise
    this.t += 0.3 + Math.random() * 0.4;
    const angleDelta = smoothNoise(this.t) * 0.8;
    this.angle += angleDelta;

    // Random distance within bounds
    const dist = this.distanceMin + Math.random() * (this.distanceMax - this.distanceMin);

    let nx = Math.round(pos.x + Math.cos(this.angle) * dist);
    let ny = Math.round(pos.y + Math.sin(this.angle) * dist);

    // Clamp to screen with margin
    const margin = 5;
    nx = Math.max(margin, Math.min(this.screenW - margin, nx));
    ny = Math.max(margin, Math.min(this.screenH - margin, ny));

    // Bounce angle off edges
    if (nx <= margin || nx >= this.screenW - margin) this.angle = Math.PI - this.angle;
    if (ny <= margin || ny >= this.screenH - margin) this.angle = -this.angle;

    if (this.verbose) {
      const dx = nx - pos.x;
      const dy = ny - pos.y;
      const dir = dx >= 0 ? (dy >= 0 ? 'SE' : 'NE') : (dy >= 0 ? 'SW' : 'NW');
      console.log(`Move ${dir} (${pos.x},${pos.y}) -> (${nx},${ny})`);
    }

    mouse.config.mouseSpeed = 300 + Math.random() * 400;
    await mouse.move(straightTo(new Point(nx, ny)));
    this.lastPos = await mouse.getPosition();
  }
}

module.exports = { Mover };
