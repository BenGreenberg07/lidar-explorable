"""Cut small pieces out of the RoboRacer recordings and save them as js/realdata.js.

Usage: python3 tools/export_lap.py path/to/roboracer-demo/build

Keeps every 4th beam. Distances are stored in whole centimeters; 0 means no echo.
"""
import base64, json, sys
import numpy as np

folder = sys.argv[1]
BEAMS = slice(None, None, 4)

def cut(name, start, end, every):
    d = np.load(f'{folder}/{name}.npz')
    i = np.flatnonzero((d['t'] >= start) & (d['t'] <= end))[::every]
    cm = np.nan_to_num(np.round(d['r'][i][:, BEAMS] * 100), nan=0).astype('<u2')
    row = lambda k, n: [round(float(a), n) for a in d[k][i]]
    return dict(t=[round(float(a) - start, 3) for a in d['t'][i]], x=row('x', 3), y=row('y', 3),
                yaw=row('yaw', 4), v=row('v', 2), target=row('target', 3),
                beams=cm.shape[1], cm=base64.b64encode(cm.tobytes()).decode())

def hairpin(name, after):
    """From entering the hairpin (x rises past 0.5 m) to leaving it (x falls back below 0.5 m)."""
    d = np.load(f'{folder}/{name}.npz'); t, x = d['t'], d['x']
    a = np.flatnonzero((t[1:] > after) & (x[:-1] < .5) & (x[1:] >= .5))[0]
    b = np.flatnonzero((t[1:] > t[a] + 1) & (x[:-1] > .5) & (x[1:] <= .5))[0]
    back = d['v'][a:b] < -.05
    print(name, f'{t[a]:.1f} to {t[b]:.1f} s =', round(float(t[b] - t[a]), 1), 's, reversing', round(100 * back.mean()), '%')
    return float(t[a]), float(t[b])

angles = np.load(f'{folder}/v5_155026.npz')['ang'][BEAMS]
out = dict(first=round(float(angles[0]), 5), step=round(float(angles[1] - angles[0]), 6),
           lap=cut('v5_155026', 129, 147.5, 2),
           v4=cut('gap_155635', *hairpin('gap_155635', 25), 4),
           v5=cut('v5_155026', *hairpin('v5_155026', 129), 2))
js = 'const REAL = ' + json.dumps(out, separators=(',', ':')) + ';\n'
open(__file__.replace('tools/export_lap.py', 'js/realdata.js'), 'w').write(js)
print(len(js) // 1000, 'KB')
