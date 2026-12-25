// THE LASER. Everything on the page uses the functions in this file.
// Units are meters, seconds and radians. y points DOWN, like the screen.
//
// A world is a list of wall segments: {x1, y1, x2, y2, m}. m is the material:
//   wall    normal, sends light back
//   black   soaks up light, so it only shows when it is close
//   glass   light goes through, unless it hits almost square-on
//   mirror  light bounces off and measures something else
//   low     shorter than the laser is high, so the beam passes over it

const MAX_RANGE = 12;     // the echo is too faint beyond this
const BLACK_RANGE = 1.4;  // same, for a black surface
const NOISE = 0.015;      // real distances jitter by a centimeter or two

const seg = (x1, y1, x2, y2, m = 'wall') => ({ x1, y1, x2, y2, m });

// Join a list of corners into a closed shape.
function closedShape(corners, m) {
  return corners.map(([x, y], i) => {
    const [nextX, nextY] = corners[(i + 1) % corners.length];
    return seg(x, y, nextX, nextY, m);
  });
}

function box(x, y, w, h, m = 'wall') {
  return closedShape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], m);
}

// A circle, as a ring of short segments.
function ring(x, y, r, m = 'wall', n = 12) {
  const corners = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * Math.PI;
    corners.push([x + r * Math.cos(a), y + r * Math.sin(a)]);
  }
  return closedShape(corners, m);
}

// How far along a ray is this segment? Infinity if the ray misses it.
function hitDistance(x, y, dx, dy, s) {
  const ex = s.x2 - s.x1, ey = s.y2 - s.y1;
  const det = dx * ey - dy * ex;
  if (Math.abs(det) < 1e-9) return Infinity;              // parallel
  const t = ((s.x1 - x) * ey - (s.y1 - y) * ex) / det;    // distance along the ray
  const u = ((s.x1 - x) * dy - (s.y1 - y) * dx) / det;    // position along the wall, 0 to 1
  return t > 1e-6 && u >= 0 && u <= 1 ? t : Infinity;
}

// Fire one beam. Returns the DISTANCE THE CAR BELIEVES, or null for no echo.
function fire(x, y, angle, world, fog) {
  let dx = Math.cos(angle), dy = Math.sin(angle), traveled = 0;

  // Fog: each bit of it has a chance of bouncing the light back early.
  if (fog) {
    for (let d = 0.2; d < MAX_RANGE; d += 0.2) {
      const inside = Math.hypot(x + dx * d - fog.x, y + dy * d - fog.y) < fog.r;
      if (inside && Math.random() < 0.12) return d;
    }
  }

  for (let bounce = 0; bounce < 6; bounce++) {
    let best = Infinity, wall = null;
    for (const s of world) {
      if (s.m === 'low') continue;                        // beam passes over it
      const t = hitDistance(x, y, dx, dy, s);
      if (t < best) { best = t; wall = s; }
    }
    if (!wall || traveled + best > MAX_RANGE) return null;
    traveled += best;
    x += dx * best; y += dy * best;

    // The wall's normal is the direction pointing straight out of it.
    const len = Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1);
    const nx = -(wall.y2 - wall.y1) / len, ny = (wall.x2 - wall.x1) / len;
    const facing = dx * nx + dy * ny;                     // 1 or -1 means square-on

    if (wall.m === 'glass' && Math.abs(facing) < 0.998) continue;   // straight through
    if (wall.m === 'mirror') {                            // bounce, and keep counting distance
      dx -= 2 * facing * nx; dy -= 2 * facing * ny;
      continue;
    }
    if (wall.m === 'black' && traveled > BLACK_RANGE) return null;
    return traveled + (Math.random() + Math.random() - 1) * NOISE * 2;
  }
  return null;
}

// Spin: fire n beams spread over `spread`, centered on `heading`.
// Each dot is placed where the car THINKS it is: straight out along the beam.
function scan(x, y, heading, n, world, { spread = 2 * Math.PI, fog = null } = {}) {
  const dots = [];
  for (let i = 0; i < n; i++) {
    const a = heading - spread / 2 + spread * i / n;
    const d = fire(x, y, a, world, fog);
    if (d !== null) dots.push({ x: x + d * Math.cos(a), y: y + d * Math.sin(a), d, a });
  }
  return dots;
}

// Shortest distance from a point to a wall. Used for bumping into things.
function distanceToWall(x, y, s) {
  const ex = s.x2 - s.x1, ey = s.y2 - s.y1;
  const t = Math.max(0, Math.min(1, ((x - s.x1) * ex + (y - s.y1) * ey) / (ex * ex + ey * ey)));
  return Math.hypot(x - s.x1 - t * ex, y - s.y1 - t * ey);
}
const touching = (x, y, r, world) => world.some(s => distanceToWall(x, y, s) < r);

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));   // keep angles between -pi and pi

// The car: a "bicycle model". The front wheels set how fast the heading turns.
const WHEELBASE = 0.32, CAR_R = 0.2;
function moveCar(car, steer, dt) {
  car.h += car.v / WHEELBASE * Math.tan(clamp(steer, -0.42, 0.42)) * dt;
  car.x += car.v * Math.cos(car.h) * dt;
  car.y += car.v * Math.sin(car.h) * dt;
}
