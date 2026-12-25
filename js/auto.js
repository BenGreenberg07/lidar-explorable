// THE SELF-DRIVING CAR. It sees only dots, never the real walls.
{
  const W = 18, H = 9;
  const track = [...box(.2, .2, 17.6, 8.6), ...box(3.6, 3.4, 10.8, 2.2),
                 seg(.2, 2, 2, .2), seg(16, .2, 17.8, 2), seg(17.8, 7, 16, 8.8), seg(2, 8.8, .2, 7)];
  const slider = $('auto-r'), msg = $('auto-msg');
  let boxes = [], car, dots = [], plan, crashed, laps, turned, best = 0;

  function restart() {
    car = { x: 6, y: 1.8, h: 0, v: 0 }; crashed = 0; laps = 0; turned = 0; plan = { a: 0, clear: 6 };
  }

  // For each direction: how far until a dot comes within `room` of the path?
  function choosePath(room) {
    let pick = { a: 0, clear: 0, score: -Infinity };
    for (let i = -30; i <= 30; i++) {
      const a = i * Math.PI / 60;                         // -90 to +90 degrees
      const cx = Math.cos(car.h + a), cy = Math.sin(car.h + a);
      let clear = 6;
      for (const p of dots) {
        const dx = p.x - car.x, dy = p.y - car.y;
        const along = dx * cx + dy * cy;                  // how far down the path the dot is
        const side = Math.abs(dx * cy - dy * cx);         // how far off to the side
        if (along > 0 && side < room) clear = Math.min(clear, along);
      }
      const score = clear - 1.2 * Math.abs(a);            // prefer not to swerve
      if (score > pick.score) pick = { a, clear, score };
    }
    return pick;
  }

  const s = stage('c-auto', W, H, (dt, s) => {
    const { g } = s, world = [...track, ...boxes.flatMap(b => box(b.x - .25, b.y - .25, .5, .5, b.m))];
    const room = +slider.value;
    if (crashed > 0) {
      crashed -= dt; if (crashed <= 0) restart();
    } else {
      dots = scan(car.x, car.y, car.h, 180, world, { spread: Math.PI * 1.2 });
      plan = choosePath(room);
      const speed = clamp(plan.clear * 1.3, 0, 3.2);
      car.v += clamp((plan.clear < .45 ? 0 : speed) - car.v, -7 * dt, 4 * dt);
      const before = Math.atan2(car.y - H / 2, car.x - W / 2);
      moveCar(car, plan.a, dt);
      turned += wrap(Math.atan2(car.y - H / 2, car.x - W / 2) - before);
      if (Math.abs(turned) >= 2 * Math.PI * (laps + 1)) { laps++; if (boxes.length >= 3) best = Math.max(best, laps); }
      if (touching(car.x, car.y, CAR_R, world)) { crashed = 1.4; car.v = 0; }
    }
    drawWalls(s, world, .45);
    drawDots(s, dots, 1, 2);
    if (plan && crashed <= 0) {
      const a = car.h + plan.a;
      g.strokeStyle = 'rgba(61,220,132,.22)'; g.lineWidth = 2 * room; g.lineCap = 'round';
      g.beginPath(); g.moveTo(car.x, car.y); g.lineTo(car.x + plan.clear * Math.cos(a), car.y + plan.clear * Math.sin(a)); g.stroke();
    }
    drawCar(s, car, crashed > 0 ? '#ff5a4d' : '#fff');

    const n = boxes.length;
    let status = `Laps: ${laps}. `;
    if (car.v < .05 && plan.clear < .45) status = 'Stuck: no direction looks safe. ';
    if (crashed > 0) status = 'Crash. ';
    let goal = 'Find a distance that gets it all the way around.';
    if (n < 3) goal = `Goal: finish a lap with three obstacles on the track. You have ${n}.`;
    if (best) goal = 'It finished a lap around three obstacles. Now try glass.';
    const line = status + goal;
    if (msg.textContent !== line) msg.textContent = line;
  });

  s.onDown = () => {
    const { x, y } = s.pointer;
    const old = boxes.findIndex(b => Math.hypot(b.x - x, b.y - y) < .45);
    if (old >= 0) boxes.splice(old, 1);
    else if (Math.hypot(car.x - x, car.y - y) > .8) boxes.push({ x, y, m: $('auto-mat').value });
  };
  slider.oninput = () => { $('auto-ro').textContent = (+slider.value).toFixed(2) + ' m'; restart(); };
  $('auto-clear').onclick = () => { boxes = []; restart(); };
  slider.oninput();
}
