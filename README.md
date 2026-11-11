# Stark Focus Clock & Timer

> Minimalist digital clock, Pomodoro focus timer, and precision stopwatch with synthesized Web Audio soundscapes and zero external dependencies.

[![Live Demo](https://img.shields.io/badge/Live-Demo-f59e0b?style=flat-square)](https://phoenixdevellopment75-web.github.io/My-favourite-clock-timer/)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg?style=flat-square)](https://opensource.org/licenses/Apache-2.0)
[![Tech: Pure HTML/CSS/JS](https://img.shields.io/badge/Stack-Vanilla_Web-emerald?style=flat-square)](#)

---

## ⚡ Features

- **Precision Clock**: Live time with milliseconds/centiseconds, date, local timezone display, and 12h/24h format toggling.
- **Focus Pomodoro Timer**: Preset durations (25m Focus, 50m Deep Work, 5m Rest, 15m Break) + quick minute adjusters (`-5m`, `-1m`, `+1m`, `+5m`). Features a circular SVG progress arc and harmonic chime alarms.
- **Precision Stopwatch**: Millisecond-accurate stopwatch with split/lap time tracking and clearable lap history drawer.
- **Synthesized Web Audio (100% Offline)**:
  - Gentle acoustic chimes and button clicks generated dynamically via Web Audio API oscillators.
  - **8Hz Alpha-Wave Focus Drone**: Built-in binaural beats to help you stay in a flow state while studying or writing code.
- **Dual Stark Themes**:
  - **Obsidian Dark**: Stealth obsidian slate with amber and emerald accents.
  - **Editorial Cream**: Warm tactile paper theme with high-contrast typography.
- **Zen / Fullscreen Mode**: Expand to full display with a single click or press `F` for an ambient desk clock setup.
- **Zero Heavy Assets**: Pure SVG icons and native system monospace typography. Zero font CDNs, zero layout shifting (`tabular-nums`), and lightning-fast load times.

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
| --- | --- |
| <kbd>Space</kbd> | Start / Pause Timer & Stopwatch |
| <kbd>R</kbd> | Reset current mode |
| <kbd>L</kbd> | Record Lap (Stopwatch mode) |
| <kbd>1</kbd> / <kbd>2</kbd> / <kbd>3</kbd> | Switch directly to Clock, Timer, or Stopwatch |
| <kbd>M</kbd> | Cycle through modes |
| <kbd>A</kbd> | Toggle 8Hz Ambient Focus Audio Drone |
| <kbd>T</kbd> | Toggle Light / Dark Theme |
| <kbd>F</kbd> | Toggle Zen Fullscreen |

---

## 🚀 Running Locally

No installation or build steps required. Simply open `index.html` in any modern web browser or serve it with Python:

```bash
# Python 3
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

---

## 👤 Author

**Phoenix**  
- Portfolio: [phoenixdevellopment75-web.github.io](https://phoenixdevellopment75-web.github.io/)  
- GitHub: [@phoenixdevellopment75-web](https://github.com/phoenixdevellopment75-web)  
- Contact: `phoenixdevellopment75@gmail.com`

---

## 📄 License

Licensed under the Apache License, Version 2.0.
