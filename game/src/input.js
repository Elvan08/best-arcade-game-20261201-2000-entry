// Keyboard and mouse state, polled by the game loop. The loop asks three
// questions: which way is held, was dash just pressed, was a confirm key just
// pressed. Edge presses are latched until the loop reads them, so a tap inside
// one frame is never lost and a held key never double-fires.

const HELD = new Set();
const LATCHED = new Set();

const DASH_KEYS = new Set(['Space', 'ShiftLeft', 'ShiftRight', 'KeyJ']);
const CONFIRM_KEYS = new Set(['Enter', 'Space']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

let mouseX = 0;
let mouseY = 0;
let mouseDown = false;

export function attachInput(canvas, toStage) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      HELD.add(e.code);
      LATCHED.add(e.code);
    }
  });
  window.addEventListener('keyup', (e) => HELD.delete(e.code));
  window.addEventListener('blur', () => { HELD.clear(); mouseDown = false; });

  const track = (e) => {
    const p = toStage(e.clientX, e.clientY);
    mouseX = p.x;
    mouseY = p.y;
  };
  canvas.addEventListener('pointermove', track);
  canvas.addEventListener('pointerdown', (e) => {
    track(e);
    mouseDown = true;
    LATCHED.add('MouseDash');
  });
  window.addEventListener('pointerup', () => { mouseDown = false; });
}

function takeLatch(codes, extra) {
  let hit = extra === true;
  for (const code of codes) if (LATCHED.delete(code)) hit = true;
  return hit;
}

export const input = {
  // Held direction as a unit-ish vector; diagonals are normalised by the caller.
  axis() {
    let x = 0;
    let y = 0;
    if (HELD.has('ArrowLeft') || HELD.has('KeyA')) x -= 1;
    if (HELD.has('ArrowRight') || HELD.has('KeyD')) x += 1;
    if (HELD.has('ArrowUp') || HELD.has('KeyW')) y -= 1;
    if (HELD.has('ArrowDown') || HELD.has('KeyS')) y += 1;
    return { x, y };
  },
  mouseHeld: () => mouseDown,
  mousePos: () => ({ x: mouseX, y: mouseY }),
  dashPressed: () => takeLatch(DASH_KEYS, LATCHED.delete('MouseDash')),
  confirmPressed: () => takeLatch(CONFIRM_KEYS, false),
  pausePressed: () => takeLatch(PAUSE_KEYS, false),
  mutePressed: () => takeLatch(MUTE_KEYS, false),
  // Screenshot scenes and restarts start from a clean slate.
  reset() {
    HELD.clear();
    LATCHED.clear();
    mouseDown = false;
  },
};
