export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();

    this._onKeyDown = (e) => {
      this.keys.add(e.key.toLowerCase());
      if (e.key === 'Tab') e.preventDefault();
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.key.toLowerCase());
    };
    this._onContextMenu = (e) => e.preventDefault();

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('contextmenu', this._onContextMenu);
  }

  getInput() {
    let dx = 0;
    let dy = 0;

    if (this.keys.has('w') || this.keys.has('arrowup')) dy = -1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy = 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx = -1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx = 1;

    // No mouse aim or shooting - it's all automatic on the server
    return { dx, dy };
  }

  isTabPressed() {
    return this.keys.has('tab');
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('contextmenu', this._onContextMenu);
  }
}
