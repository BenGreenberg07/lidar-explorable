# How does a car see with lasers?

An interactive page about how lidar works. You drive a car using only the laser dots, see how the dots are measured, and try out things that confuse it.

## Run it

Open `index.html` in a browser. There is nothing to install.

## How it works

Plain HTML, CSS and JavaScript, drawn on canvas. No libraries, images or audio. The export tool is Python with NumPy, and you only need it to make new data from the recordings (they aren't in this repo).

| File | What it does |
|---|---|
| `js/lidar.js` | Fires a beam, finds the first wall it hits, and handles glass, mirrors, black paint and fog. Also moves the car. |
| `js/stage.js` | Sets up each canvas in meters and draws walls, dots and cars. |
| `js/drive.js` | The two drives in the dark. |
| `js/ping.js` | Timing one pulse. |
| `js/beams.js` | Gaps between beams. |
| `js/skew.js` | What happens when the car moves during a spin. |
| `js/fool.js` | The six obstacles and the guesses. |
| `js/mycar.js` | Plays back real scans from my RoboRacer car: one lap, and the same hairpin with two versions of my code. |
| `js/realdata.js` | The recorded numbers. Made by `tools/export_lap.py`, which keeps every fourth beam. |
| `js/auto.js` | The self-driving car, which picks the direction with the longest clear path. |

Simplifications: one flat slice of laser, perfect mirrors, a fixed cutoff for black surfaces, and made-up but reasonable values for noise and range.

## Credits

The code and text on this page were written mostly by Claude (Anthropic's AI), working with Ben Greenberg. The recordings are from Ben's RoboRacer car.
