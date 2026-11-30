// Lantern Clash — particles, hit sparks, floating damage numbers, screen shake.

export class Effects {
  constructor() {
    this.particles = [];
    this.floaters = [];
    this.shake = 0;
    this.flashWhite = 0;
  }

  spark(x, y, color, count, kind) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = kind === 'block' ? 120 + Math.random() * 120 : 180 + Math.random() * 320;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 60,
        life: 0.25 + Math.random() * 0.3,
        maxLife: 0.55,
        size: 2 + Math.random() * 4,
        color,
        kind,
      });
    }
    this.shake = Math.max(this.shake, kind === 'hit' ? 7 : 3);
  }

  trail(x, y, color) {
    this.particles.push({ x, y, vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 40, life: 0.4, maxLife: 0.4, size: 3 + Math.random() * 3, color, kind: 'ember' });
  }

  damageNumber(x, y, amount, color) {
    this.floaters.push({ x, y, amount, color, life: 0.8, maxLife: 0.8 });
  }

  announce(text, sub) {
    this.floaters.push({ x: 480, y: 200, amount: text, color: '#ffffff', life: 1.1, maxLife: 1.1, big: true, sub });
  }

  update(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) { f.y -= 45 * dt; f.life -= dt; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);
    if (this.flashWhite > 0) this.flashWhite -= dt;
  }

  draw(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.kind === 'hit') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 12);
        ctx.fillRect(-p.size, -p.size / 3, p.size * 2, p.size * 2 / 3);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    for (const f of this.floaters) {
      const alpha = Math.max(0, f.life / f.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = f.color;
      ctx.textAlign = 'center';
      if (f.big) {
        ctx.font = '900 54px Trebuchet MS, sans-serif';
        ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 8;
        ctx.strokeText(f.amount, f.x, f.y);
        ctx.fillText(f.amount, f.x, f.y);
        if (f.sub) {
          ctx.font = '700 20px Trebuchet MS, sans-serif';
          ctx.fillStyle = '#ffe9a8';
          ctx.fillText(f.sub, f.x, f.y + 34);
        }
      } else {
        ctx.font = '900 24px Trebuchet MS, sans-serif';
        ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 5;
        ctx.strokeText(String(f.amount), f.x, f.y);
        ctx.fillText(String(f.amount), f.x, f.y);
      }
    }
    ctx.globalAlpha = 1;
    if (this.flashWhite > 0) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.7, this.flashWhite * 2)})`;
      ctx.fillRect(0, 0, 960, 540);
    }
  }
}
