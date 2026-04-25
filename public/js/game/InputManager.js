export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();

    // Touch joystick state
    this.touchActive = false;
    this.touchId = null;
    this.touchDx = 0;
    this.touchDy = 0;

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

    this._setupTouch();
  }

  _isTouchDevice() {
    return ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  }

  _setupTouch() {
    if (!this._isTouchDevice()) return;

    this.joystick = document.getElementById('touchJoystick');
    this.stick = document.getElementById('joystickStick');
    if (!this.joystick) return;

    this.joystick.style.display = 'block';

    const MAX = 50; // max stick offset in px

    const getCenter = () => {
      const rect = this.joystick.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    };

    this._onTouchStart = (e) => {
      // Only capture touches that started on the joystick area
      for (const t of e.changedTouches) {
        const target = t.target;
        if (this.joystick.contains(target) || target === this.joystick) {
          if (this.touchId === null) {
            this.touchId = t.identifier;
            this.touchActive = true;
            this._updateStick(t, getCenter(), MAX);
            e.preventDefault();
          }
        }
      }
    };

    this._onTouchMove = (e) => {
      if (!this.touchActive) return;
      for (const t of e.changedTouches) {
        if (t.identifier === this.touchId) {
          this._updateStick(t, getCenter(), MAX);
          e.preventDefault();
        }
      }
    };

    this._onTouchEnd = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.touchId) {
          this.touchActive = false;
          this.touchId = null;
          this.touchDx = 0;
          this.touchDy = 0;
          this.stick.style.transform = 'translate(-50%, -50%)';
        }
      }
    };

    // Listen on joystick for start, document for move/end so dragging off works
    this.joystick.addEventListener('touchstart', this._onTouchStart, { passive: false });
    document.addEventListener('touchmove', this._onTouchMove, { passive: false });
    document.addEventListener('touchend', this._onTouchEnd);
    document.addEventListener('touchcancel', this._onTouchEnd);
  }

  _updateStick(touch, center, max) {
    let dx = touch.clientX - center.x;
    let dy = touch.clientY - center.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > max) {
      dx = (dx / dist) * max;
      dy = (dy / dist) * max;
    }
    this.stick.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;

    // Normalize to -1..1, with deadzone
    const deadzone = 0.15;
    let nx = dx / max;
    let ny = dy / max;
    const mag = Math.sqrt(nx * nx + ny * ny);
    if (mag < deadzone) {
      this.touchDx = 0;
      this.touchDy = 0;
    } else {
      this.touchDx = nx;
      this.touchDy = ny;
    }
  }

  getInput() {
    let dx = 0;
    let dy = 0;

    if (this.keys.has('w') || this.keys.has('arrowup')) dy = -1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy = 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx = -1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx = 1;

    // Touch joystick takes priority if active
    if (this.touchActive && (this.touchDx !== 0 || this.touchDy !== 0)) {
      dx = this.touchDx;
      dy = this.touchDy;
    }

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

    if (this.joystick) {
      this.joystick.style.display = 'none';
      this.joystick.removeEventListener('touchstart', this._onTouchStart);
      document.removeEventListener('touchmove', this._onTouchMove);
      document.removeEventListener('touchend', this._onTouchEnd);
      document.removeEventListener('touchcancel', this._onTouchEnd);
    }
  }
}
