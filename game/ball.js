const POST_BOUNCE = 0.65;
const TRAIL_LIFE = 0.35;
const TRAIL_SPEED = 320;

export class Ball {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.z = 0; this.vz = 0;
    this.radius = 9;
    this.owner = null;
    this.settle = 0;
    this.trail = [];
    this.time = 0;
    this.lastPostAt = -Infinity;
  }

  reset(x, y) {
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.z = 0; this.vz = 0;
    this.owner = null;
    this.settle = 0;
    this.trail = [];
    this.time = 0;
    this.lastPostAt = -Infinity;
  }

  kick(dx, dy, power, rise) {
    this.owner = null;
    this.settle = 0.25;
    const len = Math.hypot(dx, dy) || 1;
    const speed = 300 + 420 * power;
    this.vx = (dx / len) * speed;
    this.vy = (dy / len) * speed;
    if (rise) {
      this.vz = 260 + 160 * power;
    } else {
      this.z = 0;
      this.vz = 0;
    }
  }

  update(dt, field, players, events) {
    this.time += dt;

    if (this.owner) {
      this.x = this.owner.x + this.owner.faceX * 15;
      this.y = this.owner.y + this.owner.faceY * 15;
      this.vx = this.owner.vx;
      this.vy = this.owner.vy;
      this.settle = Math.max(0, this.settle - dt);
    } else {
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      const drag = Math.exp(-1.1 * dt);
      this.vx *= drag;
      this.vy *= drag;

      if (this.z > 0 || this.vz !== 0) {
        this.vz -= 950 * dt;
        this.z += this.vz * dt;
        if (this.z <= 0) {
          this.z = 0;
          this.vz = this.vz < -180 ? -this.vz * 0.3 : 0;
        }
      }

      this.settle = Math.max(0, this.settle - dt);
      if (this.settle <= 0) {
        let nearest = null;
        let best = 17 * 17;
        for (const p of players) {
          const dx = p.x - this.x, dy = p.y - this.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < best) { best = d2; nearest = p; }
        }
        if (nearest) this.owner = nearest;
      }
    }

    const speed = Math.hypot(this.vx, this.vy);
    if (speed > TRAIL_SPEED) this.trail.push({ x: this.x, y: this.y, life: TRAIL_LIFE });
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].life -= dt;
      if (this.trail[i].life <= 0) this.trail.splice(i, 1);
    }

    this.bouncePosts(field, events);
  }

  bouncePosts(field, events) {
    if (this.owner) return;
    const posts = [
      [field.minX, field.goalTop], [field.minX, field.goalBottom],
      [field.maxX, field.goalTop], [field.maxX, field.goalBottom],
    ];
    const reach = field.postR + this.radius;
    for (const [px, py] of posts) {
      let nx = this.x - px, ny = this.y - py;
      const dist = Math.hypot(nx, ny);
      if (dist >= reach) continue;
      if (dist < 1e-4) { nx = 1; ny = 0; } else { nx /= dist; ny /= dist; }
      this.x = px + nx * reach;
      this.y = py + ny * reach;
      const along = this.vx * nx + this.vy * ny;
      if (along < 0) {
        this.vx -= (1 + POST_BOUNCE) * along * nx;
        this.vy -= (1 + POST_BOUNCE) * along * ny;
      }
      if (this.time - this.lastPostAt >= 0.2) {
        this.lastPostAt = this.time;
        events.push('post');
      }
    }
  }
  draw(ctx) {
    const { x, y, z } = this
    ctx.save()
    for (const dot of this.trail) {
      const k = Math.max(0, dot.life / TRAIL_LIFE)
      ctx.globalAlpha = 0.5 * k
      ctx.fillStyle = '#fff8ea'
      ctx.beginPath()
      ctx.arc(dot.x, dot.y, Math.max(1, 5 * k), 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    const shadowR = Math.max(1, 9 - Math.min(5, z * 0.02))
    ctx.globalAlpha = Math.max(0.1, 0.25 - Math.min(0.15, z * 0.0006))
    ctx.fillStyle = '#1b1108'
    ctx.beginPath()
    ctx.ellipse(x, y + 5, shadowR, shadowR * 0.55, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
    const r = 9 + z * 0.02
    ctx.fillStyle = '#fdf8ee'
    ctx.strokeStyle = '#a9a293'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#2a2118'
    const spots = [[0, 0], [-0.45, -0.3], [0.44, 0.3]]
    for (const [ox, oy] of spots) {
      ctx.beginPath()
      ctx.arc(x + ox * r, y + oy * r, r * 0.17, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = Math.max(1, r * 0.12)
    ctx.beginPath()
    ctx.arc(x, y, r * 0.72, Math.PI * 1.08, Math.PI * 1.52)
    ctx.stroke()
    ctx.restore()
  }
}
