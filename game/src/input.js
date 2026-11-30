// Lantern Clash — keyboard + mouse input. Two players share one keyboard;
// the mouse drives the menu buttons, fighter swap, pause and mute.

export const P1_KEYS = {
  left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], block: ['KeyS'],
  punch: ['KeyF'], kick: ['KeyG'], special: ['KeyH'],
};
export const P2_KEYS = {
  left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], block: ['ArrowDown'],
  punch: ['Comma', 'Numpad1'], kick: ['Period', 'Numpad2'], special: ['Slash', 'Numpad3'],
};

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false };
    this.onKey = null;
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Slash'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
      if (this.onKey) this.onKey(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => { this.down.clear(); });
  }

  attachCanvas(canvas) {
    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
      this.mouse.clicked = true;
    });
  }

  held(codes) { return codes.some((c) => this.down.has(c)); }
  wasPressed(codes) { return codes.some((c) => this.pressed.has(c)); }
  anyPressed(codes) { return codes.some((c) => this.pressed.has(c)); }

  /** Per-player intent for this frame: -1/0/1 move, jump/block/attack edges. */
  playerIntent(keys) {
    const left = this.held(keys.left);
    const right = this.held(keys.right);
    return {
      move: (right ? 1 : 0) - (left ? 1 : 0),
      jump: this.wasPressed(keys.jump),
      block: this.held(keys.block),
      punch: this.wasPressed(keys.punch),
      kick: this.wasPressed(keys.kick),
      special: this.wasPressed(keys.special),
    };
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
