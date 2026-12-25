// ONE PULSE, ONE STOPWATCH. Drag the wall, fire, and time the echo.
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
