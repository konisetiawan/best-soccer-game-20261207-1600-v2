export class Ball {
  constructor(x, y) {
    this.x = x; this.y = y; this.vx = 0; this.vy = 0;
    this.z = 0; this.vz = 0; this.radius = 9;
    this.owner = null; this.settle = 0; this.trail = [];
    this.clock = 0; this.lastPostAt = -Infinity;
  }

  reset(x, y) {
    this.x = x; this.y = y; this.vx = 0; this.vy = 0;
    this.z = 0; this.vz = 0; this.owner = null; this.settle = 0;
    this.trail = []; this.clock = 0; this.lastPostAt = -Infinity;
  }

  kick(dx, dy, power, rise) {
    const length = Math.hypot(dx, dy) || 1;
    const speed = 300 + 420 * power;
    this.owner = null; this.settle = 0.25;
    this.vx = dx / length * speed; this.vy = dy / length * speed;
    if (rise) this.vz = 260 + 160 * power;
    else { this.z = 0; this.vz = 0; }
  }

  update(dt, field, players, events) {
    this.clock += dt;
    this.settle = Math.max(0, this.settle - dt);
    if (this.owner) {
      this.x = this.owner.x + this.owner.faceX * 15;
      this.y = this.owner.y + this.owner.faceY * 15;
      this.vx = this.owner.vx; this.vy = this.owner.vy;
    } else {
      this.x += this.vx * dt; this.y += this.vy * dt;
      const drag = Math.exp(-1.1 * dt);
      this.vx *= drag; this.vy *= drag;
      this.vz -= 950 * dt; this.z += this.vz * dt;
      if (this.z <= 0) {
        this.z = 0; this.vz = this.vz < -180 ? -this.vz * 0.3 : 0;
      }

      const posts = [[field.minX, field.goalTop], [field.minX, field.goalBottom],
        [field.maxX, field.goalTop], [field.maxX, field.goalBottom]];
      for (const [px, py] of posts) {
        let nx = this.x - px, ny = this.y - py;
        let distance = Math.hypot(nx, ny);
        const limit = field.postR + 9;
        if (distance >= limit) continue;
        if (distance === 0) { nx = this.vx === 0 ? 1 : -Math.sign(this.vx);
          ny = this.vy === 0 ? 0 : -Math.sign(this.vy); distance = Math.hypot(nx, ny); }
        nx /= distance; ny /= distance;
        this.x = px + nx * limit; this.y = py + ny * limit;
        const toward = this.vx * nx + this.vy * ny;
        if (toward < 0) { this.vx -= 1.65 * toward * nx; this.vy -= 1.65 * toward * ny; }
        if (this.clock - this.lastPostAt >= 0.2) {
          events.push('post'); this.lastPostAt = this.clock;
        }
      }
      if (this.settle <= 0) {
        let nearest = null, best = 17;
        for (const player of players) {
          const distance = Math.hypot(player.x - this.x, player.y - this.y);
          if (distance <= best) { nearest = player; best = distance; }
        }
        if (nearest) this.owner = nearest;
      }
    }

    const speed = Math.hypot(this.vx, this.vy);
    for (const mark of this.trail) mark.life -= dt;
    this.trail = this.trail.filter(mark => mark.life > 0);
    if (speed > 320) this.trail.push({ x: this.x, y: this.y, life: 0.35 });
  }

  draw(ctx) {
    for (const mark of this.trail) {
      const fade = Math.max(0, mark.life / 0.35);
      ctx.globalAlpha = fade * 0.5; ctx.fillStyle = '#fff8e8';
      ctx.beginPath(); ctx.arc(mark.x, mark.y, 1.3 + fade * 1.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const shadow = 9 - Math.min(5, this.z * 0.02);
    ctx.globalAlpha = 0.25 - Math.min(0.15, this.z * 0.0006);
    ctx.fillStyle = '#241a14'; ctx.beginPath();
    ctx.ellipse(this.x, this.y + 5, shadow, shadow * 0.48, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;

    const y = this.y - this.z, r = 9 + this.z * 0.02;
    ctx.fillStyle = '#fffdf5'; ctx.strokeStyle = '#77736d'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(this.x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#282725';
    for (const [cx, cy] of [[this.x - r * 0.42, y - r * 0.18],
      [this.x + r * 0.35, y - r * 0.34], [this.x + r * 0.12, y + r * 0.43]]) {
      const dot = Math.max(1, r * 0.19); ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
        const px = cx + Math.cos(a) * dot, py = cy + Math.sin(a) * dot;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.1; ctx.beginPath();
    ctx.arc(this.x - r * 0.1, y - r * 0.12, r * 0.72, -Math.PI * 0.82, -Math.PI * 0.3);
    ctx.stroke();
  }
}
