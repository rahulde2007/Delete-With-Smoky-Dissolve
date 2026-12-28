<h1 align="center">Delete With Smoky Dissolve</h1>

<p align="center">An interactive delete animation that shreds an image into a smoky, canvas-rendered dissolve on a pure-black dark theme.</p>

<div align="center">

[![HTML5](https://img.shields.io/badge/HTML5-orange?logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-blue?logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-yellow?logo=javascript&logoColor=222)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)

</div>

## Features

- Delete button trigger with a full image shred and dissolve
- Canvas-based displacement warp and box-blur rendering
- Gravity, sway, spin, spread, churn, and smoke fade effects
- Automatic image respawn after the dissolve sequence
- High-DPI canvas rendering with reduced-motion fallback
- Pure-black page background
- Centered `#141414` component container
- Responsive desktop and mobile layout

## Tech Stack

- HTML5
- CSS3
- JavaScript
- Canvas 2D

## Project Setup

Open `index.html` in a modern browser, or use a local server:

```bash
cd "Delete With Smoky Dissolve"
python -m http.server 4173
```

Visit `http://localhost:4173`.

## Integration Guide

Include the stylesheet and script, then keep the component markup and IDs used by the animation:

```html
<link rel="stylesheet" href="style.css">

<main class="component-shell">
  <div class="smoky-stage pv1y" id="skeleton">
    <div class="pv2c" id="pv2c">
      <img alt="" src="path/to/your-image.jpg">
      <button type="button" class="pv1m" id="pv1m" aria-label="Delete image">
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path d="M1.5 1.5L8.5 8.5M8.5 1.5L1.5 8.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path>
        </svg>
      </button>
    </div>
    <canvas class="pv1l" id="pv1l" aria-hidden="true"></canvas>
  </div>
</main>

<script src="script.js"></script>
```

Keep `.pv2c`, `.pv1m`, `.pv1l`, `#pv2c`, `#pv1m`, `#pv1l`, and `#skeleton` intact. The standalone image is embedded in `index.html`, so the demo works offline.

## Customization

Edit the smoke and dissolve variables declared on `#skeleton` in `style.css`:

- `--pv2d` sets the image card size.
- `--pv2k` sets the dissolve duration.
- `--pv19` sets gravity.
- `--pv2g` sets warp strength.
- `--pv2b` sets maximum blur.
- `--pv2f` sets horizontal sway.
- `--pv2e` sets rotation.
- `--pv1x` sets smoke churn.
- `--pv1n` sets final spread.
- `--pv14` sets warp duration.
- `--pv1a` sets the respawn delay.
- `--pvz`, `--pvy`, `--pvc`, and `--pv8` set warp, blur, gravity, and dissolve easing.
- `.component-shell` controls the centered `#141414` container, size, and border radius.

```css
#skeleton {
  --pv2d: 120px;
  --pv2k: 550ms;
  --pv19: 150;
  --pv2g: 30;
  --pv2b: 12px;
  --pv2f: 0px;
  --pv2e: 3deg;
  --pv1x: 30;
  --pv1n: 0;
  --pv14: 2000ms;
  --pv1a: 800ms;
}
```

The primary animation function is `initPro6()` in `script.js`. Its canvas path uses `prepare()`, `remap()`, `boxH()`, `boxV()`, and `dissolve()` to render the shred and smoke effect.

<div align="center">

<h2 align="center">Author</h2>

<p align="center"><strong>RAHUL DE</strong></p>

<h2 align="center">License</h2>

<p align="center"><a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License: MIT"></a></p>

<p align="center"><strong>Created with ❤️ by RAHUL DE</strong></p>

</div>
