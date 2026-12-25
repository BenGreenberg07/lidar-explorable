// MY REAL CAR. Plays back lidar scans recorded on the RoboRacer car.
// js/realdata.js holds the numbers; tools/export_lap.py made it.

// Unpack one recording. The car's map has y pointing up and the screen has it
// pointing down, so every y and every angle gets flipped here, once.
function unpack(run) {
  const bytes = Uint8Array.from(atob(run.cm), c => c.charCodeAt(0));
  const cm = new Uint16Array(bytes.buffer);
  const frames = run.t.map((t, i) => ({
    t, x: run.x[i], y: -run.y[i], h: -run.yaw[i], v: run.v[i], target: -run.target[i], i,
  }));
  for (const f of frames) {
    f.dots = () => {
      const out = [];
      for (let k = 0; k < run.beams; k++) {
        const d = cm[f.i * run.beams + k] / 100;
        if (!d) continue;                                  // 0 means no echo came back
        const a = f.h - (REAL.first + k * REAL.step);
        out.push({ x: f.x + d * Math.cos(a), y: f.y + d * Math.sin(a), d });
      }
      return out;
    };
  }
  return { frames, length: run.t.at(-1) };
}
// The last scan taken at or before time t.
function frameAt(run, t) {
  let found = run.frames[0];
  for (const f of run.frames) if (f.t <= t) found = f;
  return found;
}

// Drawn to scale: the lidar (black dot) sits near the front bumper.
function drawRealCar(s, f, color = '#fff') {
  const { g } = s;
  g.save(); g.translate(f.x, f.y); g.rotate(f.h);
  g.fillStyle = color; g.beginPath(); g.roundRect(-.4, -.15, .45, .3, .06); g.fill();
  g.fillStyle = '#0d1412'; g.beginPath(); g.arc(-.03, 0, .06, 0, 7); g.fill();
  g.restore();
}

// ---------- The lap, with four stops where you pick the direction ----------
{
  const lap = unpack(REAL.lap), STOPS = [3.0, 4.0, 9.5, 12.5];
  const slider = $('lap-t'), msg = $('lap-msg'), play = $('lap-play'), go = $('lap-go');
  const VIEW = { x: 20, y: 8.2 };                          // shifts the map onto the canvas
  let t = 0, playing = false, stop = 0, asking = false, mine = null, errors = [];

  // Every dot so far, painted once onto a hidden canvas so the track builds up.
  const paper = document.createElement('canvas'), ink = paper.getContext('2d'), K = 60;
  paper.width = 26.5 * K; paper.height = 11 * K;
  let painted = -1;
  function paintUpTo(i) {
    if (i < painted) { ink.clearRect(0, 0, paper.width, paper.height); painted = -1; }
    ink.fillStyle = 'rgba(205,220,212,.2)';
    while (painted < i) {
      painted++;
      for (const p of lap.frames[painted].dots()) ink.fillRect((p.x + VIEW.x) * K, (p.y + VIEW.y) * K, 2, 2);
    }
  }

  function setPlaying(on) { playing = on; play.textContent = on ? 'Pause' : 'Play'; }
  function ask() {
    asking = true; mine = null; setPlaying(false); play.disabled = true; go.hidden = true;
    msg.textContent = `Stop ${stop + 1} of 4. Where would you aim? Click a spot on the track.`;
  }
  function restart() {
    t = 0; stop = 0; asking = false; mine = null; errors = []; go.hidden = true; play.disabled = false;
    setPlaying(false); msg.textContent = 'Press play. It will stop four times and ask you where to aim.';
  }

  const s = stage('c-lap', 26.5, 11, (dt, s) => {
    const { g } = s;
    if (playing) {
      t += dt;
      if (stop < 4 && t >= STOPS[stop]) { t = STOPS[stop]; ask(); }
      if (t >= lap.length) {
        t = lap.length; setPlaying(false);
        msg.textContent = 'End of the lap.';
        if (errors.length === 4) {
          const average = (errors[0] + errors[1] + errors[2] + errors[3]) / 4;
          msg.textContent += ` On average you aimed ${average.toFixed(0)}° away from my code.`;
        }
      }
      slider.value = t;
    }
    const f = frameAt(lap, t);
    $('lap-to').textContent = `${f.v.toFixed(1)} m/s`;
    paintUpTo(f.i);
    g.drawImage(paper, 0, 0, s.W, s.H);
    g.save(); g.translate(VIEW.x, VIEW.y);
    drawDots(s, f.dots(), 1, 1.6);
    const ray = (a, color) => {
      g.strokeStyle = color; g.lineWidth = 3 * s.px;
      g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x + 2.5 * Math.cos(f.h + a), f.y + 2.5 * Math.sin(f.h + a)); g.stroke();
    };
    if (mine !== null) { ray(f.target, '#3ddc84'); ray(mine, '#fff'); }
    drawRealCar(s, f);
    if (asking && mine === null) {
      g.strokeStyle = '#fff'; g.lineWidth = 2 * s.px; g.beginPath(); g.arc(f.x, f.y, .7, 0, 7); g.stroke();
    }
    g.restore();
  });

  s.onDown = () => {
    if (!asking || mine !== null) return;
    const f = frameAt(lap, t);
    mine = wrap(Math.atan2(s.pointer.y - VIEW.y - f.y, s.pointer.x - VIEW.x - f.x) - f.h);
    const off = Math.abs(wrap(mine - f.target)) * 180 / Math.PI;
    errors.push(off);
    msg.textContent = `White is you, green is my code. You were ${off.toFixed(0)}° apart.`;
    go.hidden = false;
  };
  go.onclick = () => { stop++; asking = false; mine = null; go.hidden = true; play.disabled = false; msg.textContent = ''; setPlaying(true); };
  play.onclick = () => { if (t >= lap.length) restart(); setPlaying(!playing); if (playing) msg.textContent = ''; };
  slider.max = lap.length;
  slider.oninput = () => {                                 // scrubbing skips the questions
    t = +slider.value; asking = false; mine = null; go.hidden = true; play.disabled = false; setPlaying(false);
    stop = STOPS.filter(q => q <= t).length; errors = [];
    msg.textContent = 'Drag to look around, or press play.';
  };
  restart();
}

// ---------- The hairpin, old code against new code ----------
{
  const runs = [{ name: 'v4', ...unpack(REAL.v4) }, { name: 'v5', ...unpack(REAL.v5) }];
  const W = 13, H = 6.4, HALF = W / 2;
  let t = 0, playing = false;
  stage('c-hair', W, H, (dt, s) => {
    const { g } = s;
    if (playing) t = Math.min(t + dt * $('hair-speed').value, runs[0].length);
    if (t >= runs[0].length) playing = false;
    runs.forEach((run, n) => {
      const f = frameAt(run, t), done = t >= run.length;
      g.save();
      g.beginPath(); g.rect(n * HALF, 0, HALF - .04, H); g.clip();
      g.translate(n * HALF + .1, 3.55);
      drawDots(s, f.dots(), 1, 2);
      g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1.5 * s.px; g.beginPath();
      for (const p of run.frames) { if (p.i > f.i) break; g.lineTo(p.x, p.y); }
      g.stroke();
      drawRealCar(s, f, f.v < -.05 ? '#ffb84d' : '#fff');
      g.restore();
      const state = done ? 'through' : f.v < -.05 ? 'reversing' : '';
      text(s, `${run.name}   ${Math.min(t, run.length).toFixed(1)} s   ${state}`, n * HALF + .25, .45, done ? '#3ddc84' : '#fff', 16, 'left');
    });
    g.fillStyle = '#f3f5f1'; g.fillRect(HALF - .04, 0, .04, H);
  });
  $('hair-play').onclick = () => { t = 0; playing = true; };
}
