// ---------- 1. One pulse, one stopwatch ----------
{
  const LIGHT = 0.299792;                 // meters per nanosecond
  const msg = $('ping-msg');
  const rounds = [40, 22, 57];            // echo times to match, in nanoseconds
  let wall = 4, t = null, fired = 0, round = -1;

  const s = stage('c-ping', 12, 3.2, (dt, s) => {
    const { g } = s, y = 1.5, x0 = 0.8, end = x0 + wall;
    g.strokeStyle = '#34413c'; g.lineWidth = s.px;
    for (let m = 0; m <= 10; m++) {
      g.beginPath(); g.moveTo(x0 + m, 2.5); g.lineTo(x0 + m, 2.62); g.stroke();
      if (m % 2 === 0) text(s, m + ' m', x0 + m, 2.95, '#93a19b', 13);
    }
    g.fillStyle = '#e9eee9'; g.fillRect(end, 0.5, 0.14, 2);
    text(s, '↔', end + 0.07, 0.4, '#e9eee9', 18);
    g.fillStyle = '#fff'; g.fillRect(x0 - .45, y - .2, .45, .4);

    if (t !== null) {
      t += dt * 18;                       // nanoseconds of light per second of animation
      const traveled = t * LIGHT;
      const done = traveled >= 2 * wall;
      const at = traveled < wall ? x0 + traveled : x0 + 2 * wall - traveled;
      if (!done) {
        g.fillStyle = traveled < wall ? '#ff5a4d' : '#ffb84d';
        g.beginPath(); g.arc(at, y, .1, 0, 7); g.fill();
      }
      text(s, Math.min(t, 2 * wall / LIGHT).toFixed(1) + ' ns', x0 + .1, .55, '#fff', 20, 'left');
      if (done) { t = null; landed(); }
    }
  });

  function ask() { msg.textContent = `Your turn. An echo came back after ${rounds[round]} ns. Put the wall where it must have been, then fire.`; }
  function landed() {
    const ns = 2 * wall / LIGHT; fired++;
    const result = `${ns.toFixed(1)} ns there and back.`;
    if (round < 0) {
      if (fired < 2) msg.textContent = result + ' Move the wall and fire again.';
      else { round = 0; ask(); }
    } else if (round < rounds.length) {
      const off = ns - rounds[round];
      if (Math.abs(off) < 2) {
        round++;
        if (round < rounds.length) { ask(); msg.textContent = 'Got it. ' + msg.textContent; }
        else msg.textContent = `You got all three. A real lidar does this thousands of times per second.`;
      } else msg.textContent = `${result} You want ${rounds[round]}, so the wall is too ${off > 0 ? 'far' : 'close'}.`;
    } else msg.textContent = result;
  }
  const drag = () => { if (s.pointer.down && t === null) wall = clamp(s.pointer.x - 0.8, 0.5, 10); };
  s.onDown = s.onMove = drag;
  $('ping-fire').onclick = () => { if (t === null) t = 0; };
  msg.textContent = 'Drag the wall, then fire.';
}

// ---------- 2. Gaps between beams ----------
{
  const slider = $('beams-n'), msg = $('beams-msg');
  const me = { x: 3, y: 3.5 }, person = { x: 6, y: 3 };
  const room = [...box(.2, .2, 14.6, 6.6), ...box(11.8, .2, 1, 1.4), ...box(8, 5.6, 2, 1.2)];
  let dots = [], hits = 0, solved = false;

  function rescan() {
    const n = +slider.value, R = 0.15;
    dots = scan(me.x, me.y, 0, n, [...room, ...ring(person.x, person.y, R)]);
    hits = dots.filter(p => Math.hypot(p.x - person.x, p.y - person.y) < R + .06).length;
    $('beams-no').textContent = n;
    const far = Math.hypot(person.x - me.x, person.y - me.y);
    const gap = 2 * Math.PI * far / n;      // arc length between neighboring beams
    const facts = `${hits} dot${hits === 1 ? '' : 's'} on the person, ${far.toFixed(1)} m away. Beams are ${(gap * 100).toFixed(0)} cm apart there, and ${(14400 / n).toFixed(0)} spins per second. `;
    if (far > 8 && hits >= 4) solved = true;
    msg.textContent = facts + (solved ? 'That\'s enough, but now it spins a lot slower.' : 'Try to get 4 dots on them from more than 8 m away.');
  }
  const s = stage('c-beams', 15, 7, (dt, s) => {
    const { g } = s;
    g.strokeStyle = 'rgba(255,90,77,.13)'; g.lineWidth = s.px;
    g.beginPath(); for (const p of dots) { g.moveTo(me.x, me.y); g.lineTo(p.x, p.y); } g.stroke();
    g.strokeStyle = hits ? '#fff' : '#ff5a4d'; g.lineWidth = 1.5 * s.px;
    g.beginPath(); g.arc(person.x, person.y, .15, 0, 7); g.stroke();
    text(s, hits ? 'drag me' : "can't see me", person.x, person.y - .35, hits ? '#fff' : '#ff8a80', 14);
    drawDots(s, dots, 1, 2);
    drawCar(s, { ...me, h: 0 });
  });
  s.onDown = s.onMove = () => {
    if (!s.pointer.down) return;
    person.x = clamp(s.pointer.x, .6, 14.4); person.y = clamp(s.pointer.y, .6, 6.4); rescan();
  };
  slider.oninput = rescan; rescan();
}

// ---------- 3. Moving during the spin ----------
{
  const v = $('skew-v'), hz = $('skew-hz'), real = $('skew-true'), fix = $('skew-fix');
  const N = 720, end = { x: 7.5, y: 3.5 };
  const room = [...box(1, .4, 13, 6.2), ...box(4, 1.3, .9, .9), ...box(10, 1.3, .9, .9), ...box(4, 4.8, .9, .9), ...box(10, 4.8, .9, .9)];
  let dots = [];

  function rescan() {
    const moved = v.value / hz.value;
    dots = [];
    for (let i = 0; i < N; i++) {
      const a = -Math.PI + 2 * Math.PI * i / N;
      const x = end.x - moved * (1 - i / N);              // where the car REALLY was for this beam
      const d = fire(x, end.y, a, room);
      if (d === null) continue;
      const from = fix.checked ? x : end.x;               // where it ASSUMES it was
      dots.push({ x: from + d * Math.cos(a), y: end.y + d * Math.sin(a), d });
    }
    $('skew-vo').textContent = v.value + ' m/s';
    $('skew-hzo').textContent = hz.value;
    $('skew-msg').textContent = fix.checked
      ? `The car still moved ${moved.toFixed(2)} m, but each dot is now drawn from where it was really measured.`
      : `The car moved ${moved.toFixed(2)} m during this one spin. ` + (moved > .3 ? (real.checked ? 'White lines are the real walls.' : 'Turn on the real walls to see how wrong the dots are.') : 'The room looks nearly right.');
  }
  stage('c-skew', 15, 7, (dt, s) => {
    if (real.checked) drawWalls(s, room, .45);
    drawDots(s, dots, 1, 2);
    drawCar(s, { ...end, h: 0 });
  });
  for (const el of [v, hz, fix, real]) el.oninput = rescan;
  rescan();
}

// ---------- 4. Fooling it ----------
{
  const X = 10.5, msg = $('fool-msg');
  const ITEMS = {
    'Cardboard box': { world: box(X, 2, .6, 1), answer: 'stop',
      why: 'Cardboard scatters light in every direction, so some of it comes back to the car.' },
    'Glass door': { world: [seg(X, .6, X + 1.4, 4.4, 'glass')], answer: 'crash',
      why: 'The light went through the glass and measured the wall behind it. Glass mostly shows up only when the beam hits it straight on, and this door is at an angle.' },
    'Tilted mirror': { world: [seg(X - .8, 1.2, X + 1.4, 3.4, 'mirror')], answer: 'crash',
      why: 'The light bounced off the mirror and hit the side wall. The car doesn\'t know it bounced, so it thinks that wall is straight ahead and farther away.' },
    'Black box': { world: box(X, 2, .6, 1, 'black'), answer: 'crash',
      why: 'Black paint absorbs most of the light, so the car didn\'t pick up the box until it was too close to stop.' },
    'Low curb': { world: box(X, 1.5, .4, 2, 'low'), answer: 'crash',
      why: 'The laser scans at one height and the curb is lower than that. A lot of real lidars have several beams at different angles so they can see low things.' },
    'Fog': { world: [], fog: { x: X, y: 2.5, r: 1.3 }, answer: 'phantom',
      why: 'Light bounced off the water droplets, so the car thought something solid was there.' },
  };
  const right = {};
  let name = 'Cardboard box', car, state = 'ready', guess, dots = [];
  const tunnel = box(.2, .2, 17.6, 4.6);

  function choose(n) {
    name = n; state = 'ready'; dots = []; car = { x: 1, y: 2.5, h: 0, v: 0 };
    for (const b of $('fool-items').children) b.setAttribute('aria-pressed', b.dataset.n === n);
    for (const b of $('fool-guess').querySelectorAll('button')) b.disabled = false;
    msg.textContent = 'What will the car do?';
  }
  function finish(result) {
    state = 'done';
    right[name] = right[name] || guess === result;
    const b = [...$('fool-items').children].find(b => b.dataset.n === name);
    b.textContent = name + ' ✓';
    const tried = Object.keys(right).length, good = Object.values(right).filter(Boolean).length;
    const label = { stop: 'It stopped in time.', crash: 'It crashed.', phantom: 'It stopped for nothing.' }[result];
    msg.textContent = `${label} ${guess === result ? 'You called it.' : 'Not what you guessed.'} ${ITEMS[name].why}` +
      (tried === 6 ? ` You called ${good} of 6.` : ' Pick another.');
  }

  for (const n in ITEMS) {
    const b = document.createElement('button');
    b.textContent = n; b.dataset.n = n; b.onclick = () => choose(n);
    $('fool-items').append(b);
  }
  for (const b of $('fool-guess').querySelectorAll('button')) b.onclick = () => {
    guess = b.dataset.g; state = 'driving'; car.v = 5;
    for (const o of $('fool-guess').querySelectorAll('button')) o.disabled = true;
    msg.textContent = 'Driving…';
  };

  stage('c-fool', 18, 5, (dt, s) => {
    const { g } = s, item = ITEMS[name], world = [...tunnel, ...item.world];
    if (item.fog) {
      g.fillStyle = 'rgba(200,215,210,.2)';
      g.beginPath(); g.arc(item.fog.x, item.fog.y, item.fog.r, 0, 7); g.fill();
    }
    drawWalls(s, world, .5);
    if (state === 'driving' || state === 'braking') {
      dots = scan(car.x, car.y, 0, 360, world, { fog: item.fog });
      // The brake rule: three dots in the lane, closer than 2.9 m.
      const inPath = dots.filter(p => p.x > car.x && p.x - car.x < 2.9 && Math.abs(p.y - car.y) < .3);
      if (inPath.length >= 3) state = 'braking';
      if (state === 'braking') car.v = Math.max(0, car.v - 6 * dt);
      car.x += car.v * dt;
      if (touching(car.x, car.y, CAR_R, world)) finish('crash');
      else if (car.v === 0) finish(item.fog ? 'phantom' : 'stop');
    }
    drawDots(s, dots, 1, 2);
    drawCar(s, car, state === 'braking' ? '#ffb84d' : '#fff');
  });
  choose(name);
}
