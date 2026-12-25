# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Portfolio — Prasanth Padmanabhan Menon

Single-file static portfolio site deployed to GitHub Pages at `https://prasanth23590.github.io/portfolio/`.

## Commands

```bash
# Local preview
python3 -m http.server 8765   # serves from this directory → http://localhost:8765

# Deploy
git add -A && git commit -m "..." && git push origin main
# GitHub Pages auto-deploys from main branch root /
```

## Architecture

`index.html` plus static assets, no framework. Nothing is loaded from other sites. The page must show its main content in under 500ms, so all effects load after the `load` event.

- **Design direction**: monochrome, inspired by the Dribbble "Alexfolio" template. No accent colour. Avoid cream + terracotta + serif, which reads as AI-generated.
- **Design tokens**: CSS custom properties in `:root`: `--light: #E3E3E1`, `--dark: #1A1A1A`, `--card: #222222`, `--grey: #8C8C8C`
- **Fonts**: Inter Tight (everything) + JetBrains Mono (bracketed year labels like `(2026)`), self-hosted as `inter-tight.woff2` and `jetbrains-mono.woff2`. Both are subsets (basic ASCII plus the characters on the page), so new accented or special characters need a fresh subset
- **Sections** (in order): hero (light; full-width name over greyscale photo with `mix-blend-mode: difference`) → statement (dark, ghost name behind) → #work (AI coding and PM work: 3 card pairs + list) → #education (light) → #career (light) → #writing (dark) → skills + patent (dark) → #contact (light, giant name sign-off) → footer
- **Photo**: `portrait.webp` is what the page uses. It has the greyscale and contrast baked in. It was made from `photo-cutout.webp` (background removed from `photo.jpeg` with rembg, BiRefNet portrait model)
- **Effects**: `glass.js` adds a moving grain gradient behind the hero, and a fluted glass pane over the hero and the sign-off name. It is built from `src/glass.js` (see below), using Paper Shaders (Apache-2.0, see `licenses/`). Gradient greys stay above 0.68 because the name is drawn as the inverse of its backdrop. Without WebGL2 the page simply shows without effects
- **Motion**: one short CSS load animation on the hero, plus the effects above. All of it holds still under `prefers-reduced-motion`

### Rebuilding glass.js

Edit `src/glass.js`, never `glass.js`. Run this outside the repo folder, with paths adjusted:

```bash
npm i @paper-design/shaders@0.0.84 esbuild
npx esbuild glass.js --bundle --minify --format=iife --legal-comments=none --outfile=out.js
```

Then put the attribution comment from the first line of the current `glass.js` back on top.

## Rules

- [`.claude/rules/content.md`](.claude/rules/content.md) — data sources, blog URLs, stats
