// Keyboard + mouse input, translated into pitch coordinates.
// `justPressed` holds keys pressed since the last simulation step so a
// tap of Space fires exactly one shot; the game clears it each frame.
// Touch taps on the canvas count as clicks (shoot / confirm).

export class GameInput {
  constructor(canvas) {
    this.keys = new Set();
    this.justPressed = new Set();
    this.mouse = { x: 640, y: 360, down: false, clicked: false };
    this.canvas = canvas;
    this.attach();
  }

  attach() {
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) this.justPressed.add(event.code);
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.down = false;
    });
    this.canvas.addEventListener('mousemove', (event) => {
      const p = this.toPitch(event);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
    });
    this.canvas.addEventListener('mousedown', (event) => {
      const p = this.toPitch(event);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.down = true;
      this.mouse.clicked = true;
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
    this.canvas.addEventListener('touchstart', (event) => {
      const touch = event.changedTouches[0];
      const p = this.toPitch(touch);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.clicked = true;
      event.preventDefault();
    }, { passive: false });
    this.canvas.addEventListener('touchmove', (event) => {
      const touch = event.changedTouches[0];
      const p = this.toPitch(touch);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      event.preventDefault();
    }, { passive: false });
  }

  toPitch(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  // Movement vector from WASD / arrow keys, normalised.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    if (x === 0 && y === 0) return { x: 0, y: 0 };
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  pressed(code) {
    return this.justPressed.has(code);
  }

  shootRequested() {
    return this.justPressed.has('Space') || this.mouse.clicked;
  }

  passRequested() {
    return this.justPressed.has('KeyF') || this.justPressed.has('KeyE');
  }

  confirmRequested() {
    return this.justPressed.has('Enter') || this.mouse.clicked;
  }

  endFrame() {
    this.justPressed.clear();
    this.mouse.clicked = false;
  }
}
