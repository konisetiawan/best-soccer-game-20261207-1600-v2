export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.released = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
    this.spaceDownAt = null;

    window.addEventListener('keydown', (event) => this.handleKeyDown(event));
    window.addEventListener('keyup', (event) => this.handleKeyUp(event));
    canvas.addEventListener('mousemove', (event) => this.handleMouseMove(event));
    canvas.addEventListener('mousedown', (event) => this.handleMouseDown(event));
  }

  handleKeyDown(event) {
    const { code } = event;
    if (code === 'Space' || code.startsWith('Arrow')) event.preventDefault();

    this.keys.add(code);
    if (!event.repeat) {
      this.pressed.add(code);
      if (code === 'Space') this.spaceDownAt = performance.now();
    }
  }

  handleKeyUp(event) {
    const { code } = event;
    if (code === 'Space' || code.startsWith('Arrow')) event.preventDefault();

    this.keys.delete(code);
    this.released.add(code);
    if (code === 'Space') this.spaceDownAt = null;
  }
  pointFromEvent(event) {
    const canvas = this.canvas ?? event.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width ? canvas.width / rect.width : 1;
    const scaleY = rect.height ? canvas.height / rect.height : 1;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  handleMouseMove(event) {
    const point = this.pointFromEvent(event);
    this.mouse.x = point.x;
    this.mouse.y = point.y;
  }

  handleMouseDown(event) {
    const point = this.pointFromEvent(event);
    this.mouse.clickX = point.x;
    this.mouse.clickY = point.y;
    this.mouse.clicked = true;
  }
  isDown(code) {
    return this.keys.has(code);
  }

  justPressed(code) {
    return this.pressed.has(code);
  }

  justReleased(code) {
    return this.released.has(code);
  }

  consumeClick() {
    if (!this.mouse.clicked) return null;
    this.mouse.clicked = false;
    return { x: this.mouse.clickX, y: this.mouse.clickY };
  }

  charge() {
    if (!this.keys.has('Space') || this.spaceDownAt === null) return 0;
    return Math.min(1, (performance.now() - this.spaceDownAt) / 600);
  }

  endFrame() {
    this.pressed.clear();
    this.released.clear();
  }
}
