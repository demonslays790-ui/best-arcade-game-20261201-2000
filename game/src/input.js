// PRISM DIVE — keyboard and mouse input. One state object the world
// reads each step: `keys` held this frame, `pressed` edge-triggered once,
// `clicked` for the mouse, and the pointer position for mouse steering.
// createVirtualInput gives the screenshot pilot the same shape to drive.

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash',
  Enter: 'start', KeyR: 'restart',
  KeyP: 'pause', KeyM: 'mute',
};

export function createVirtualInput() {
  return {
    keys: new Set(),
    pressed: new Set(),
    clicked: false,
    mouseX: 640,
    mouseY: 560,
    mouseActive: false,
  };
}

export function createInput(canvas) {
  const input = createVirtualInput();
  let lastMouseMove = 0;

  window.addEventListener('keydown', (e) => {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (action === 'dash' || action === 'up' || action === 'down') e.preventDefault();
    if (!e.repeat) input.pressed.add(action);
    if (action === 'left' || action === 'right' || action === 'up' || action === 'down') {
      input.keys.add(action);
    }
    input.muted = action === 'mute' ? !input.muted : input.muted;
    if (action === 'pause') input.paused = !input.paused;
  });
  window.addEventListener('keyup', (e) => {
    const action = KEYMAP[e.code];
    if (action) input.keys.delete(action);
  });
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * 1280;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * 720;
    input.mouseActive = true;
    lastMouseMove = performance.now();
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * 1280;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * 720;
    input.mouseActive = true;
    input.clicked = true;
  });
  // Mouse steering fades out 1.5 s after the pointer stops, so the keys
  // take over cleanly.
  setInterval(() => {
    if (performance.now() - lastMouseMove > 1500) input.mouseActive = false;
  }, 500);
  input.muted = false;
  input.paused = false;
  return input;
}
