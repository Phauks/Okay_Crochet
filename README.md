# Okay Crochet

Turns crochet patterns into plain English, walks you through them, and shows the piece growing stitch by stitch in 3D.

Only a spike so far, in `spike/`: a working mockup in Svelte 5, TypeScript, Threlte and Three.js.

```
spike/src/lib/core/      pure TypeScript, no Svelte or DOM
  pattern.ts             the pattern as data
  parse.ts               written instructions to data (US and UK terms)
  work.ts                works each stitch and checks the counts
  english.ts             data to plain English
  shape.ts               where every stitch sits in 3D
spike/src/lib/features/  the add, check and make screens
```

In `spike/`: `npm install --legacy-peer-deps`, then `npm run dev`, `npm test`, `npm run check` or `npm run build` (one HTML file in `dist/`). npm 10 crashed resolving peer dependencies without that flag.

The sample patterns were written for this project. No code comes from CrochetPARADE or other GPL projects.
