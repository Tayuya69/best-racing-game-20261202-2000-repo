// Input: keyboard (WASD / arrows) and mouse. One job: turn both into one
// driving intent, and report clicks for the menus.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: null,      // {x, y} consumed once by the game loop
    pressed: new Set(), // keys pressed since last read, consumed once
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (!e.repeat) state.pressed.add(e.key.toLowerCase());
    keys.add(e.key.toLowerCase());
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = e.clientX - rect.left;
    state.mouseY = e.clientY - rect.top;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = e.clientX - rect.left;
    state.mouseY = e.clientY - rect.top;
    state.mouseDown = true;
    state.clicked = { x: state.mouseX, y: state.mouseY };
  });
  window.addEventListener('pointerup', () => { state.mouseDown = false; });

  // Driving intent for this frame. Mouse held = throttle, steer toward pointer.
  state.drive = (playerAngle, canvasWidth) => {
    const up = keys.has('arrowup') || keys.has('w');
    const down = keys.has('arrowdown') || keys.has('s');
    const left = keys.has('arrowleft') || keys.has('a');
    const right = keys.has('arrowright') || keys.has('d');
    let mouseSteer = 0;
    if (state.mouseDown) {
      const centre = canvasWidth / 2;
      mouseSteer = Math.max(-1, Math.min(1, (state.mouseX - centre) / 220));
    }
    return {
      throttle: up || state.mouseDown,
      brake: down,
      steer: (left ? -1 : 0) + (right ? 1 : 0),
      mouseSteer,
    };
  };

  state.wasPressed = (key) => {
    const hit = state.pressed.has(key.toLowerCase());
    if (hit) state.pressed.delete(key.toLowerCase());
    return hit;
  };
  state.takeClick = () => {
    const c = state.clicked;
    state.clicked = null;
    return c;
  };
  state.clearPressed = () => state.pressed.clear();
  return state;
}
