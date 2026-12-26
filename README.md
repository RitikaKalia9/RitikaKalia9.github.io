<div align="center">

# 🌌 Ritika Kalia — Portfolio

**An interactive 3D universe where every world is a chapter of my work.**

[![Live site](https://img.shields.io/badge/Live-Visit_my_universe-d1a3ff?style=for-the-badge)](https://ritikakalia9.github.io/)
![Three.js](https://img.shields.io/badge/Three.js-r128-ff8fc0?style=for-the-badge&logo=threedotjs&logoColor=white)
![No build step](https://img.shields.io/badge/Build_step-None-f0a080?style=for-the-badge)

<img src="docs/screenshots/home.png" alt="Homepage with a spiral galaxy and planets" width="100%">

</div>

---

## ✨ Highlights

- **Cinematic intro:** a fly-through of three nested black holes, ending in a particle ring and title card.
- **Six worlds:** About, Stack, Research, Work, Journey and Contact orbit a black hole.
- **Card tornado:** click a world to open its cards; Work and Research are split into categories.
- **Time-wheel transitions:** a glittering particle ring carries you between pages.
- **Pip, your guide:** tips, a "best 3 projects" tour and a recruiter quick view.
- **Graceful fallback:** a classic scrolling view and a 2D night sky when WebGL is unavailable.

## 📸 Screenshots

| Intro | Title ring |
|:---:|:---:|
| <img src="docs/screenshots/intro.png" alt="Black hole intro"> | <img src="docs/screenshots/ring.png" alt="Particle ring"> |
| **3D universe** | **Card tornado** |
| <img src="docs/screenshots/universe.png" alt="Six worlds around a black hole"> | <img src="docs/screenshots/tornado.png" alt="Cards swirling in a tornado"> |
| **Journey** | **Time wheel** |
| <img src="docs/screenshots/journey.png" alt="Journey timeline"> | <img src="docs/screenshots/wheel.png" alt="Time wheel transition"> |

## 🚀 Run locally

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/` (or `/space.html` for the 3D universe). On Windows, use `python` instead of `python3`.

## 🗂️ Project structure

| Path | Purpose |
|---|---|
| `index.html`, `classic.html` | Scrolling portfolio; also the fallback when WebGL is unavailable |
| `space.html` | 3D universe (Three.js r128 from unpkg) |
| `js/cards-data.js` | All card content and categories; edit this to change the worlds |
| `js/tornado.js`, `css/tornado.css` | Card tornado |
| `js/loader.js` | Black hole intro |
| `js/universe.js` | Homepage galaxy and planets |
| `js/extras.js` | Scroll progress bar and comet cursor trail |
| `css/theme-cosmic.css` | Site-wide colours and fonts |

## 🧚 Pip, the guide

| File | Role |
|---|---|
| `js/guide.js`, `js/pip-home.js` | The guide fairy and her tips (universe and portfolio) |
| `js/pip-warp.js` | Time-wheel transition on navigation clicks |
| `js/pip-extras.js` | Cursor follow, star trail, quick replies, tour, quick view (`index.html#quick`), phone menu |
| `js/pip-sound.js` | Optional synthesised sound, off by default |
| `js/space-fallback.js` | 2D night sky when WebGL is unavailable |
| `css/guide.css`, `css/extras.css` | Styles |

## 🙏 Credits

Built with [Three.js](https://threejs.org/). Distant planet textures, when added, are by [Solar System Scope](https://www.solarsystemscope.com/textures/) (CC BY 4.0).
