// MOVING DURING THE SPIN. Each beam is fired from a slightly different place.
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
