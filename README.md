# NEON SNAKE 3D

A neon-styled 3D Snake game built with Three.js. Glowing grid, bloom post-processing, smooth interpolated movement, particle bursts, and a crisp arcade HUD.

**Works on Windows, macOS, and Linux.** No account, no API keys, no environment variables needed.

---

## Requirements

You only need **one** of these:

| Runtime | Minimum version | Check with |
|---|---|---|
| [Node.js](https://nodejs.org/) | 20.19+ or 22.12+ | `node --version` |
| [Bun](https://bun.sh/) | 1.0+ | `bun --version` |

You also need any modern browser with WebGL (Chrome, Edge, Firefox, Safari).

---

## Install the runtime

### Windows

**Option A — Node.js (recommended)**
1. Download the **LTS** installer from [nodejs.org](https://nodejs.org/).
2. Run the `.msi` and click *Next* through the defaults.
3. Open **PowerShell** or **Command Prompt** and verify: `node --version`.

**Option B — Bun**
1. Open PowerShell and run: `powershell -c "irm bun.sh/install.ps1 | iex"`
2. Verify: `bun --version`.

### macOS

**Option A — Node.js**
1. Download the macOS installer from [nodejs.org](https://nodejs.org/) and open it, **or** use Homebrew: `brew install node`.
2. Verify: `node --version`.

**Option B — Bun**
```bash
curl -fsSL https://bun.sh/install | bash
```
Verify: `bun --version`.

### Linux

**Option A — Node.js via NodeSource (Debian/Ubuntu)**
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
```

Fedora / Arch: `sudo dnf install nodejs` or `sudo pacman -S nodejs`.

**Option B — Bun**
```bash
curl -fsSL https://bun.sh/install | bash
```

Verify with `node --version` or `bun --version`.

---

## Run the game

### 1. Get the code

```bash
git clone https://github.com/0xM4NGL1/neon-snake-3d.git
cd neon-snake-3d
```

No git? Download the ZIP from the GitHub page and unzip it, then open a terminal in that folder.

### 2. Install dependencies

**With npm (Node.js):**
```bash
npm install
```

**With Bun:**
```bash
bun install
```

Either one works. `package-lock.json` is included for npm; `bun.lock` for Bun.

### 3. Start the dev server

**npm:**
```bash
npm run dev
```

**Bun:**
```bash
bun run dev
```

Open the URL Vite prints — usually **http://localhost:5173**.

### 4. Build for production

```bash
npm run build
# or
bun run build
```

Output goes to `dist/`. To preview the built version:

```bash
npm run preview
# or
bun run preview
```

---

## Controls

| Action | Input |
|---|---|
| Steer | Arrow keys or W A S D |
| Steer (mobile) | Swipe on the screen, or the on-screen d-pad |
| Start / restart | Click **START GAME**, or press Enter / Space |
| Eat the magenta orb | Grow +10 points, speed increases |
| Avoid | The walls and your own tail |

Your best score is saved locally in the browser.

---

## Deploy to Vercel

### Easiest — import the GitHub repo

1. Go to [vercel.com/new](https://vercel.com/new) and sign in.
2. Import `0xM4NGL1/neon-snake-3d`.
3. Vercel auto-detects **Vite** — leave the defaults:
   - Build command: `npm run build` (or `bun run build`)
   - Output directory: `dist`
4. Click **Deploy**. No environment variables needed.

After that, every push to `main` auto-deploys.

### From the terminal (Vercel CLI)

```bash
npm i -g vercel   # or: bun add -g vercel
vercel login
vercel            # preview deploy
vercel --prod     # production deploy
```

### Serve the built files anywhere

`dist/` is pure static files — upload it to Netlify, GitHub Pages, Cloudflare Pages, or any web server. For GitHub Pages, set Vite's `base` to your repo name if needed.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `command not found: node/npm/bun` | Runtime not installed or not on PATH. Install it and restart your terminal. |
| Black screen | Your browser needs WebGL. Enable hardware acceleration or try Chrome/Edge. |
| Port 5173 in use | Vite will pick another port — check the terminal output for the actual URL. |
| `npm install` fails | Delete `node_modules` and `package-lock.json`, then run `npm install` again. |
| Blank page after deploy | Make sure output directory is `dist` and build command is `npm run build`. |
| Old version showing | Hard-refresh the browser (Ctrl/Cmd + Shift + R). |

---

## Project structure

```
neon-snake-3d/
├── index.html          # page shell, HUD, overlays
├── src/
│   ├── main.js         # Three.js scene + game logic
│   └── style.css       # neon UI, scanlines, responsive layout
├── package.json
├── package-lock.json   # npm users
├── bun.lock            # Bun users
└── dist/               # production build (generated)
```

---

## Tech stack

### Core

| Tech | Version | What it does |
|---|---|---|
| [Three.js](https://threejs.org/) | 0.180 | 3D engine — scene, camera, lighting, meshes, materials, grid, particles |
| UnrealBloomPass | (Three.js addon) | Post-processing that creates the neon glow |
| EffectComposer, RenderPass, OutputPass | (Three.js addons) | Render pipeline that runs the bloom and tone mapping |
| [Vite](https://vite.dev/) | 7 | Dev server and production build tool |

### Languages & browser APIs

| Tech | What it does |
|---|---|
| JavaScript (ES modules) | All game logic — `src/main.js` |
| CSS | Neon UI, CRT scanlines, vignette, responsive layout, mobile d-pad |
| HTML | Page shell, HUD, start / game-over overlays |
| WebAudio API | Beep sounds on eating and crashing (no audio files) |
| localStorage | Saves your best score in the browser |
| Pointer & Touch events | Swipe and on-screen d-pad controls |
| [Google Fonts](https://fonts.google.com/) | Orbitron + Rajdhani for the arcade look |

### Hosting & workflow

| Tech | What it does |
|---|---|
| Git + GitHub | Version control and public repo |
| Vercel | Hosting and auto-deploy from GitHub pushes |
| Bun / npm | Package managers — both lockfiles included (`bun.lock`, `package-lock.json`) |

No framework like React was needed — vanilla JavaScript is plenty for a game this size.

---

Made by Juliano Mangli — 0xM4NGL1 🤙🏾
