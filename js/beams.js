// GAPS BETWEEN BEAMS. Drag the person and count the dots on them.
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
