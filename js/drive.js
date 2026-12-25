// THE DARK DRIVES. The same game twice, with different buildings.

const FORWARD = 2.6, BACKWARD = -1.3;   // meters per second

const ROOM_ONE = [
  ...box(0, 0, 24, 14),
  seg(6, 0, 6, 9), seg(11, 4.5, 11, 14), seg(16, 0, 16, 9.5),
  ...box(2.6, 6, 1.2, 1.2), ...box(8, 7, 1, 1), ...box(13, 3, 1, 1.6), ...box(19, 8, 1.4, 1.4),
];

// The openings that LOOK easiest here are the glass one and the mirror.
const ROOM_TWO = [
  ...box(0, 0, 24, 14),
  seg(7, 0, 7, 3), seg(7, 3, 7, 6, 'glass'), seg(7, 6, 7, 10.5), seg(7, 13, 7, 14),
  seg(14, 0, 14, 1), seg(14, 3.5, 14, 7.5), seg(14, 7.5, 14, 11.5, 'mirror'), seg(14, 11.5, 14, 14),
  ...box(3, 8, 1, 1), ...box(10, 6, 1.2, 1.2),
  ...box(17.5, 5, .4, 5.5, 'low'), ...box(20, 4, 1, 1),
];

function darkDrive(name, world, start, goal, winText) {
  const msg = $(name + '-msg'), lightsButton = $(name + '-lights');
  const keys = {};
  let car, trail, bumps, won, lights, flash, clock, sinceScan, stuck;

  function reset() {
    car = { ...start, v: 0 };
    trail = []; bumps = 0; won = false; flash = 0; clock = 0; sinceScan = 1; stuck = false;
    setLights(false);
    msg.textContent = 'Hold the mouse where you want to go, or use the arrow keys.';
  }
  function setLights(on) {
    lights = on;
    lightsButton.textContent = on ? 'Turn the lights off' : 'Turn the lights on';
  }

  // Returns the speed the driver wants and which way to steer.
  function readControls(s) {
    let want = 0, steer = 0;
    // The car is always in the middle of the screen, so measure from there.
    const dx = s.pointer.x - s.W / 2, dy = s.pointer.y - s.H / 2;
    if (s.pointer.down && Math.hypot(dx, dy) > 0.35) {
      const off = wrap(Math.atan2(dy, dx) - car.h);
      const behind = Math.abs(off) >= 2.2;
      want = behind ? BACKWARD : FORWARD;
      steer = behind ? -wrap(off + Math.PI) : off;
    }
    if (keys.ArrowUp) want = FORWARD;
    if (keys.ArrowDown) want = BACKWARD;
    if (keys.ArrowLeft) steer = -0.4;
    if (keys.ArrowRight) steer = 0.4;
    return { want, steer };
  }

  const s = stage('c-' + name, 14, 7.5, (dt, s) => {
    const { g } = s;
    // 1. What does the driver want?
    const { want, steer } = readControls(s);

    // 2. Move, unless that would put us inside a wall.
    if (!won) {
      car.v += clamp(want - car.v, -8 * dt, 5 * dt);
      const before = { ...car };
      moveCar(car, steer, dt);
      if (touching(car.x, car.y, CAR_R, world)) {
        Object.assign(car, before); car.v = 0;
        if (!stuck) { bumps++; flash = 1; msg.textContent = `Bump. That's ${bumps}. Back up and try again.`; }
        stuck = true;
      } else if (Math.abs(car.v) > 0.5) stuck = false;
      if (want) clock += dt;
      if (Math.hypot(car.x - goal.x, car.y - goal.y) < 0.8) {
        won = true; setLights(true);
        msg.textContent = `You made it in ${clock.toFixed(0)} seconds with ${bumps} bump${bumps === 1 ? '' : 's'}. ${winText}`;
      }
    }

    // 3. Look around 15 times a second. Old dots fade out over a second.
    sinceScan += dt;
    if (sinceScan > 1 / 15) {
      sinceScan = 0;
      trail.push({ age: 0, dots: scan(car.x, car.y, car.h, 240, world) });
    }
    for (const t of trail) t.age += dt;
    trail = trail.filter(t => t.age < 1);

    // 4. Draw, with the car always in the middle.
    g.save();
    g.translate(s.W / 2 - car.x, s.H / 2 - car.y);
    if (lights) drawWalls(s, world, 0.75);
    trail.forEach((t, i) => drawDots(s, t.dots, i === trail.length - 1 ? 1 : 0.16 * (1 - t.age)));
    g.strokeStyle = '#3ddc84'; g.lineWidth = 4 * s.px;
    g.beginPath(); g.arc(goal.x, goal.y, 0.6, 0, 7); g.stroke();
    drawCar(s, car, flash > 0 ? '#ff5a4d' : '#fff');
    g.restore();
    flash -= dt * 3;

    // An arrow near the edge points to the ring when it is off screen.
    const dx = goal.x - car.x, dy = goal.y - car.y;
    if (Math.abs(dx) > s.W / 2 || Math.abs(dy) > s.H / 2) {
      const k = Math.min((s.W / 2 - .4) / Math.abs(dx || 1e-6), (s.H / 2 - .4) / Math.abs(dy || 1e-6));
      g.save(); g.translate(s.W / 2 + dx * k, s.H / 2 + dy * k); g.rotate(Math.atan2(dy, dx));
      g.fillStyle = '#3ddc84'; g.beginPath(); g.moveTo(.22, 0); g.lineTo(-.16, -.17); g.lineTo(-.16, .17); g.fill();
      g.restore();
    }
  });

  s.canvas.addEventListener('keydown', e => {
    if (e.key.startsWith('Arrow')) { keys[e.key] = true; e.preventDefault(); }
  });
  s.canvas.addEventListener('keyup', e => { keys[e.key] = false; });
  s.canvas.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  lightsButton.onclick = () => setLights(!lights);
  $(name + '-reset').onclick = reset;
  reset();
}

darkDrive('dark', ROOM_ONE, { x: 2, y: 2, h: 0 }, { x: 22, y: 12 }, 'The lights are on now, so you can see what the dots were.');
darkDrive('final', ROOM_TWO, { x: 2, y: 4.5, h: 0 }, { x: 22, y: 7.5 }, 'Blue is glass, purple is the mirror, orange is the curb.');
$('c-dark').focus({ preventScroll: true });
