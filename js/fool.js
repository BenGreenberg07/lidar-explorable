// FOOLING IT. Six obstacles, and a guess about each one.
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
