# NEON SNAKE 3D

A neon-styled 3D Snake game built with Three.js. Glowing grid, bloom post-processing, smooth interpolated movement, particle bursts, and a crisp arcade HUD.

## Play

- **Arrow keys** or **WASD** to steer
- **Swipe** on touch devices, or use the on-screen d-pad
- Eat the magenta orb to grow and score
- Don't hit the walls or your own tail

## Run locally

```bash
bun install
bun run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

## Build

```bash
bun run build
```

Output lands in `dist/` — ready to deploy.

## Deploy to Vercel

This is a static Vite app — Vercel detects it automatically:

1. Import the GitHub repo into Vercel
2. Framework preset: **Vite**
3. Build command: `bun run build` (or `npm run build`)
4. Output directory: `dist`
5. Deploy

No environment variables needed.

## Built with

- [Three.js](https://threejs.org/) — 3D rendering
- UnrealBloomPass — neon glow
- [Vite](https://vite.dev/) — dev server and build

Made by Juliano Mangli — 0xM4NGL1 🤙🏾
