// THE DRAWING. Sets up a canvas measured in meters, and runs its animation
// only while it is on screen.

const $ = id => document.getElementById(id);

// Dot color shows distance: warm is near, blue is far.
function dotColor(d) {
  const t = clamp(d / MAX_RANGE, 0, 1);
  return `hsl(${20 + 190 * t} 95% ${62 - 4 * t}%)`;
}
const WALL_COLOR = { wall: '#e9eee9', black: '#59635f', glass: '#6fd3ff', mirror: '#d79bff', low: '#ffb84d' };

function stage(id, W, H, frame) {
  const canvas = $(id), g = canvas.getContext('2d');
  const s = { canvas, g, W, H, px: 1, pointer: { x: 0, y: 0, down: false } };
  canvas.style.aspectRatio = `${W} / ${H}`;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.width * H / W);
    s.px = W / canvas.clientWidth;                         // meters in one screen pixel
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  const place = e => {
    const b = canvas.getBoundingClientRect();
    s.pointer.x = (e.clientX - b.left) / b.width * W;
    s.pointer.y = (e.clientY - b.top) / b.height * H;
  };
  canvas.addEventListener('pointerdown', e => {
    place(e); s.pointer.down = true; canvas.setPointerCapture(e.pointerId); s.onDown?.();
  });
  canvas.addEventListener('pointermove', e => { place(e); s.onMove?.(); });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { s.pointer.down = false; });

  let visible = false, last = 0;
  function loop(now) {
    if (!visible) return;
    const dt = Math.min((now - last) / 1000, 0.04); last = now;
    const k = canvas.width / W;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, W, H);
    frame(dt, s);
    requestAnimationFrame(loop);
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting === visible) return;
    visible = e.isIntersecting;
    if (visible) { last = performance.now(); requestAnimationFrame(loop); }
  }).observe(canvas);
  return s;
}

function drawWalls(s, world, alpha = 1) {
  const { g } = s;
  g.save(); g.globalAlpha = alpha; g.lineWidth = 3 * s.px; g.lineCap = 'round';
  for (const w of world) {
    g.strokeStyle = WALL_COLOR[w.m];
    g.beginPath(); g.moveTo(w.x1, w.y1); g.lineTo(w.x2, w.y2); g.stroke();
  }
  g.restore();
}

function drawDots(s, dots, alpha = 1, size = 1.9) {
  const { g } = s;
  g.save(); g.globalAlpha = alpha;
  const r = size * s.px;
  for (const p of dots) { g.fillStyle = dotColor(p.d); g.fillRect(p.x - r, p.y - r, 2 * r, 2 * r); }
  g.restore();
}

function drawCar(s, car, color = '#fff') {
  const { g } = s;
  g.save(); g.translate(car.x, car.y); g.rotate(car.h);
  g.fillStyle = '#000';
  for (const [x, y] of [[-.17, -.17], [-.17, .11], [.1, -.17], [.1, .11]]) g.fillRect(x, y, .12, .06);
  g.fillStyle = color;
  g.beginPath(); g.roundRect(-.25, -.13, .5, .26, .07); g.fill();
  g.fillStyle = '#0d1412'; g.beginPath(); g.arc(.04, 0, .07, 0, 7); g.fill();
  g.restore();
}

function text(s, str, x, y, color = '#e9eee9', size = 15, align = 'center') {
  const { g } = s;
  g.font = `600 ${size * s.px}px "Avenir Next",Avenir,"Segoe UI",system-ui,sans-serif`;
  g.textAlign = align; g.fillStyle = color; g.fillText(str, x, y);
}
