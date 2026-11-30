// Lantern Clash — canvas renderer: lantern-festival stage, two procedurally
// drawn fighters (fox vs heron, distinct silhouettes and colours), HUD with
// health bars, meters, round pips, timer, and the menu / pause / winner screens.

import { VIEW, FLOOR_Y, STAGE, MAX_HEALTH, MAX_METER, SPECIAL_COST } from './config.js';
import { POSE } from './fighters.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
  }

  drawStage(ctx, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, 540);
    sky.addColorStop(0, STAGE.skyTop);
    sky.addColorStop(0.55, STAGE.skyMid);
    sky.addColorStop(1, STAGE.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 960, 540);
    // Moon and stars.
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.arc(820, 78, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.arc(810, 70, 28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 40; i++) {
      const sx = (i * 137) % 960, sy = (i * 71) % 180;
      ctx.globalAlpha = 0.3 + ((i * 37) % 10) / 18;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    // Distant rooftops.
    ctx.fillStyle = '#241338';
    for (const [x, w, h] of [[40, 180, 90], [260, 220, 120], [560, 200, 100], [790, 160, 80]]) {
      ctx.fillRect(x, 330 - h, w, h);
      ctx.beginPath(); ctx.moveTo(x - 12, 330 - h); ctx.lineTo(x + w / 2, 300 - h); ctx.lineTo(x + w + 12, 330 - h); ctx.closePath(); ctx.fill();
    }
    // Hanging lanterns, swaying gently.
    for (let i = 0; i < 7; i++) {
      const lx = 70 + i * 140;
      const sway = Math.sin(t * 1.2 + i * 1.7) * 6;
      const ly = 118 + (i % 2) * 26;
      ctx.strokeStyle = '#2a1a2e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx + sway, ly - 16); ctx.stroke();
      const glow = ctx.createRadialGradient(lx + sway, ly, 4, lx + sway, ly, 42);
      const warm = i % 2 === 0;
      glow.addColorStop(0, warm ? 'rgba(255,150,60,0.55)' : 'rgba(90,200,255,0.45)');
      glow.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx + sway - 42, ly - 42, 84, 84);
      ctx.fillStyle = warm ? '#ff9a3d' : '#57c8e8';
      ctx.beginPath(); ctx.ellipse(lx + sway, ly, 15, 19, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = warm ? '#ffd27a' : '#c8f2ff';
      ctx.beginPath(); ctx.ellipse(lx + sway, ly, 8, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7a2d1d';
      ctx.fillRect(lx + sway - 5, ly - 22, 10, 5);
      ctx.fillRect(lx + sway - 5, ly + 18, 10, 5);
    }
    // Wooden platform.
    ctx.fillStyle = STAGE.platformTop;
    ctx.fillRect(0, FLOOR_Y, 960, 14);
    ctx.fillStyle = STAGE.platform;
    ctx.fillRect(0, FLOOR_Y + 14, 960, 540 - FLOOR_Y - 14);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let x = 0; x < 960; x += 80) ctx.fillRect(x, FLOOR_Y + 14, 3, 74);
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(0, FLOOR_Y + 12, 960, 3);
  }

  drawFighter(ctx, f, t) {
    const d = f.def;
    const bob = f.pose === POSE.IDLE ? Math.sin(t * 3 + (f.facing === 1 ? 0 : 2)) * 2 : 0;
    const walkBob = f.pose === POSE.WALK ? Math.abs(Math.sin(f.walkPhase)) * 3 : 0;
    const lift = -bob - walkBob;
    const flash = f.flash > 0;
    ctx.save();
    ctx.translate(f.x, f.y + lift);
    ctx.scale(f.facing, 1);
    if (f.pose === POSE.KO) {
      ctx.rotate(-Math.PI / 2 * 0.9);
      ctx.translate(0, -6);
    }
    const body = flash ? '#ffffff' : d.color;
    const dark = flash ? '#eeeeee' : d.dark;
    const light = flash ? '#ffffff' : d.light;
    // Shadow is drawn by the caller on the floor; here the body.
    // Legs.
    ctx.fillStyle = dark;
    const legSwing = f.pose === POSE.WALK ? Math.sin(f.walkPhase) * 10 : 0;
    ctx.fillRect(-14, -46, 11, 46 + (f.pose === POSE.WALK ? 0 : 0));
    ctx.fillRect(4, -46, 11, 46);
    if (f.pose === POSE.KICK) {
      ctx.fillStyle = body;
      ctx.fillRect(8, -58, 52, 13);
      ctx.fillStyle = light;
      ctx.fillRect(52, -60, 14, 15);
    } else if (f.pose === POSE.WALK) {
      ctx.fillRect(-14 + legSwing * 0.4, -46, 11, 46);
    }
    // Tail (fox) or wing (heron) behind the body.
    if (d.id === 'rin') {
      ctx.fillStyle = flash ? '#ffffff' : '#ff9a3d';
      ctx.beginPath();
      ctx.moveTo(-12, -78);
      ctx.quadraticCurveTo(-52, -88 - Math.sin(t * 4) * 5, -58, -52);
      ctx.quadraticCurveTo(-30, -48, -12, -58);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.ellipse(-52, -62, 9, 6, -0.5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.moveTo(-10, -84);
      ctx.quadraticCurveTo(-46, -96, -52, -58);
      ctx.quadraticCurveTo(-26, -56, -10, -62);
      ctx.closePath(); ctx.fill();
    }
    // Body / robe.
    ctx.fillStyle = body;
    roundRect(ctx, -20, -96, 42, 56, 12);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.fillRect(-20, -52, 42, 8);
    // Belt sash.
    ctx.fillStyle = d.accent;
    ctx.fillRect(-20, -58, 42, 7);
    // Arms / guard.
    if (f.pose === POSE.PUNCH) {
      ctx.fillStyle = body;
      ctx.fillRect(16, -88, 46, 12);
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.arc(66, -82, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = body;
      ctx.fillRect(14, -70, 22, 10);
    } else if (f.pose === POSE.BLOCK) {
      ctx.fillStyle = body;
      ctx.fillRect(10, -92, 12, 44);
      ctx.fillStyle = light;
      ctx.fillRect(20, -92, 8, 44);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      roundRect(ctx, 18, -98, 12, 56, 6); ctx.fill();
    } else if (f.pose === POSE.SPECIAL) {
      ctx.fillStyle = body;
      ctx.fillRect(14, -86, 30, 11);
      ctx.fillStyle = d.accent;
      ctx.beginPath(); ctx.arc(52, -80, 11 + Math.sin(t * 10) * 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(52, -80, 5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = body;
      ctx.fillRect(12, -88, 12, 38);
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.arc(18, -48, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = body;
      ctx.fillRect(-24, -86, 12, 34);
    }
    // Head.
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(4, -112, 17, 0, Math.PI * 2); ctx.fill();
    if (d.id === 'rin') {
      // Fox ears.
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.moveTo(-10, -122); ctx.lineTo(-14, -142); ctx.lineTo(0, -128); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(12, -124); ctx.lineTo(18, -143); ctx.lineTo(24, -124); ctx.closePath(); ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.moveTo(-10, -126); ctx.lineTo(-12, -136); ctx.lineTo(-4, -129); ctx.closePath(); ctx.fill();
      // Snout.
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.ellipse(16, -108, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a1c10';
      ctx.beginPath(); ctx.arc(22, -109, 2.5, 0, Math.PI * 2); ctx.fill();
    } else {
      // Heron crest + long beak.
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.moveTo(-6, -126); ctx.lineTo(-26, -140); ctx.lineTo(-2, -118); ctx.closePath(); ctx.fill();
      ctx.fillStyle = d.accent;
      ctx.beginPath(); ctx.moveTo(-8, -124); ctx.lineTo(-24, -134); ctx.lineTo(-4, -118); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath(); ctx.moveTo(14, -114); ctx.lineTo(38, -108); ctx.lineTo(14, -104); ctx.closePath(); ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.ellipse(2, -98, 10, 12, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Eye (determined / hit).
    ctx.fillStyle = f.pose === POSE.HIT ? '#ff2222' : '#1d1026';
    ctx.beginPath(); ctx.arc(10, -116, 3, 0, Math.PI * 2); ctx.fill();
    if (f.pose === POSE.HIT) {
      ctx.strokeStyle = '#ff2222'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(4, -122); ctx.lineTo(16, -110); ctx.moveTo(16, -122); ctx.lineTo(4, -110); ctx.stroke();
    }
    ctx.restore();
    // Floor shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(f.x, FLOOR_Y + 8, 34, 6, 0, 0, Math.PI * 2); ctx.fill();
  }

  drawProjectile(ctx, p) {
    const c = p.def.color;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(0, 0, p.w / 2 + 8, p.h / 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, 0, p.w / 4, p.h / 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.def.accent;
    ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.ellipse(-p.owner.facing * 22, 0, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  healthBar(ctx, x, y, w, health, color, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x - 2, y - 2, w + 4, 22, 6); ctx.fill();
    ctx.fillStyle = '#3a0d0d';
    ctx.fillRect(x, y, w, 18);
    const pct = Math.max(0, health / MAX_HEALTH);
    const fillW = w * pct;
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, '#ffdf6b');
    grad.addColorStop(0.5, '#ff8a2a');
    grad.addColorStop(1, '#ff3b30');
    ctx.fillStyle = pct < 0.25 ? '#ff3b30' : grad;
    if (flip) ctx.fillRect(x + w - fillW, y, fillW, 18);
    else ctx.fillRect(x, y, fillW, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 1; i < 4; i++) ctx.fillRect(x + (w / 4) * i - 1, y, 2, 18);
  }

  meterBar(ctx, x, y, w, meter, color, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x - 2, y - 2, w + 4, 12, 5); ctx.fill();
    ctx.fillStyle = '#101c2e';
    ctx.fillRect(x, y, w, 8);
    const fillW = w * (meter / MAX_METER);
    ctx.fillStyle = meter >= SPECIAL_COST ? color : '#5a7a9a';
    if (flip) ctx.fillRect(x + w - fillW, y, fillW, 8);
    else ctx.fillRect(x, y, fillW, 8);
    if (meter >= SPECIAL_COST) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10px Trebuchet MS, sans-serif';
      if (flip) { ctx.textAlign = 'right'; ctx.fillText('SPECIAL READY', x - 8, y + 9); }
      else { ctx.textAlign = 'left'; ctx.fillText('SPECIAL READY', x + w + 8, y + 9); }
    }
  }

  drawHUD(ctx, game) {
    const { p1, p2 } = game;
    ctx.textAlign = 'left';
    ctx.font = '900 26px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 5;
    ctx.strokeText('RIN', 28, 52); ctx.fillText('RIN', 28, 52);
    ctx.textAlign = 'right';
    ctx.strokeText('SORA', 932, 52); ctx.fillText('SORA', 932, 52);
    ctx.textAlign = 'right';
    ctx.font = '700 13px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffc46b';
    ctx.fillText('EMBER FOX', 368, 52);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9be8f2';
    ctx.fillText('TIDE HERON', 592, 52);
    this.healthBar(ctx, 28, 60, 340, p1.health, p1.def.color, false);
    this.healthBar(ctx, 592, 60, 340, p2.health, p2.def.color, true);
    this.meterBar(ctx, 28, 88, 200, p1.meter, p1.def.color, false);
    this.meterBar(ctx, 732, 88, 200, p2.meter, p2.def.color, true);
    // Timer.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, 428, 44, 104, 52, 10); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '900 34px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(game.timer))), 480, 80);
    // Round pips.
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i < game.wins[0] ? '#ff7a2f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(392 + i * 18, 58, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < game.wins[1] ? '#2fb7c9' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(550 + i * 18, 58, 7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.font = '700 12px Trebuchet MS, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText(`ROUND ${game.round}`, 480, 112);
    // Controls hint during fight.
    ctx.font = '600 12px Trebuchet MS, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.textAlign = 'left';
    ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H special', 28, 528);
    ctx.textAlign = 'right';
    ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', 932, 528);
    ctx.textAlign = 'center';
    ctx.fillText('P pause · M sound', 480, 528);
  }

  drawMenu(ctx, game) {
    ctx.fillStyle = 'rgba(10,6,24,0.55)';
    ctx.fillRect(0, 0, 960, 540);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '900 64px Trebuchet MS, sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 8;
    ctx.strokeText('LANTERN CLASH', 480, 110);
    ctx.fillText('LANTERN CLASH', 480, 110);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px Trebuchet MS, sans-serif';
    ctx.fillText('Two fighters. One rooftop. First to 2 rounds takes the lantern.', 480, 146);
    // Fighter cards.
    this.fighterCard(ctx, 250, 190, game.p1.def, 'PLAYER 1', game.swap);
    this.fighterCard(ctx, 710, 190, game.p2.def, 'PLAYER 2', game.swap);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '900 30px Trebuchet MS, sans-serif';
    ctx.fillText('VS', 480, 268);
    ctx.font = '600 14px Trebuchet MS, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText('Click a card to swap fighters · or press 1 / 2', 480, 312);
    // Start button.
    const btn = { x: 330, y: 340, w: 300, h: 56 };
    ctx.fillStyle = '#ff7a2f';
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12); ctx.fill();
    ctx.fillStyle = '#7a2d1d';
    roundRect(ctx, btn.x, btn.y + 44, btn.w, 12, 6); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px Trebuchet MS, sans-serif';
    ctx.fillText('▶  START FIGHT', 480, 377);
    ctx.font = '600 15px Trebuchet MS, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('P1 — A/D move · W jump · S block · F punch · G kick · H special', 480, 432);
    ctx.fillText('P2 — Arrow keys move/jump/block · , punch · . kick · / special', 480, 456);
    ctx.fillText('Special costs 50 meter — build meter by hitting and taking hits.', 480, 480);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '600 12px Trebuchet MS, sans-serif';
    ctx.fillText('Sound: M · Pause: P · First to 2 rounds wins the match', 480, 512);
    game.menuButton = btn;
  }

  fighterCard(ctx, cx, y, def, label, swapped) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, cx - 110, y, 220, 108, 12); ctx.fill();
    ctx.strokeStyle = def.color; ctx.lineWidth = 3;
    roundRect(ctx, cx - 110, y, 220, 108, 12); ctx.stroke();
    ctx.fillStyle = def.color;
    ctx.beginPath(); ctx.arc(cx, y + 34, 24, 0, Math.PI * 2); ctx.fill();
    // Mini portrait: fox ears / heron beak + crest, so the card reads as the fighter.
    if (def.id === 'rin') {
      ctx.beginPath(); ctx.moveTo(cx - 16, y + 20); ctx.lineTo(cx - 20, y + 2); ctx.lineTo(cx - 6, y + 14); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + 16, y + 20); ctx.lineTo(cx + 20, y + 2); ctx.lineTo(cx + 6, y + 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = def.light;
      ctx.beginPath(); ctx.ellipse(cx + 12, y + 38, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = def.dark;
      ctx.beginPath(); ctx.moveTo(cx - 8, y + 16); ctx.lineTo(cx - 26, y + 4); ctx.lineTo(cx - 4, y + 24); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath(); ctx.moveTo(cx + 14, y + 32); ctx.lineTo(cx + 36, y + 36); ctx.lineTo(cx + 14, y + 40); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#1d1026';
    ctx.beginPath(); ctx.arc(cx + 8, y + 28, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(def.name, cx, y + 72);
    ctx.font = '700 14px Trebuchet MS, sans-serif';
    ctx.fillStyle = def.light;
    ctx.fillText(def.title, cx, y + 92);
    ctx.font = '700 12px Trebuchet MS, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText(label, cx, y + 14);
    void swapped;
  }

  drawBanner(ctx, text, sub, color) {
    ctx.textAlign = 'center';
    ctx.font = '900 58px Trebuchet MS, sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 10;
    ctx.strokeText(text, 480, 220);
    ctx.fillStyle = color || '#ffffff';
    ctx.fillText(text, 480, 220);
    if (sub) {
      ctx.font = '700 22px Trebuchet MS, sans-serif';
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(sub, 480, 258);
    }
  }

  drawWinner(ctx, game) {
    ctx.fillStyle = 'rgba(10,6,24,0.6)';
    ctx.fillRect(0, 0, 960, 540);
    const winner = game.wins[0] > game.wins[1] ? game.p1 : game.p2;
    ctx.textAlign = 'center';
    ctx.fillStyle = winner.def.color;
    ctx.font = '900 60px Trebuchet MS, sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 9;
    ctx.strokeText(`${winner.def.name} WINS!`, 480, 200);
    ctx.fillText(`${winner.def.name} WINS!`, 480, 200);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px Trebuchet MS, sans-serif';
    ctx.fillText(`${winner.def.title} takes the lantern — ${game.wins[0]} : ${game.wins[1]}`, 480, 242);
    ctx.fillStyle = '#ff7a2f';
    roundRect(ctx, 330, 290, 300, 56, 12); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px Trebuchet MS, sans-serif';
    ctx.fillText('↻  REMATCH  (R)', 480, 327);
    ctx.font = '600 15px Trebuchet MS, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('Press R or click REMATCH to fight again · Esc for menu', 480, 386);
    game.rematchButton = { x: 330, y: 290, w: 300, h: 56 };
  }

  drawPause(ctx) {
    ctx.fillStyle = 'rgba(10,6,24,0.65)';
    ctx.fillRect(0, 0, 960, 540);
    this.drawBanner(ctx, 'PAUSED', 'Press P or click to resume', '#ffffff');
  }

  render(game, dt) {
    this.time += dt;
    const ctx = this.ctx;
    ctx.save();
    if (game.effects.shake > 0) {
      ctx.translate((Math.random() - 0.5) * game.effects.shake, (Math.random() - 0.5) * game.effects.shake);
    }
    this.drawStage(ctx, this.time);
    if (game.screen === 'menu') {
      this.drawFighter(ctx, game.p1, this.time);
      this.drawFighter(ctx, game.p2, this.time);
      this.drawMenu(ctx, game);
    } else {
      this.drawFighter(ctx, game.p1, this.time);
      this.drawFighter(ctx, game.p2, this.time);
      for (const p of game.projectiles) this.drawProjectile(ctx, p);
      game.effects.draw(ctx);
      this.drawHUD(ctx, game);
      if (game.screen === 'intro') this.drawBanner(ctx, `ROUND ${game.round}`, game.bannerSub || 'FIGHT!', '#ffe9a8');
      else if (game.screen === 'roundEnd') this.drawBanner(ctx, game.bannerText, game.bannerSub, '#ffffff');
      else if (game.screen === 'over') this.drawWinner(ctx, game);
      else if (game.screen === 'paused') this.drawPause(ctx);
    }
    ctx.restore();
  }
}
