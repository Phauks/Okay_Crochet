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
  even-light.ts          evens out the light and straightens a photo
  page-lines.ts          puts the words read off a page back in order, column by column
spike/src/lib/features/  the add, check and make screens, and read-file.ts
```

The app uses no AI. Photos are read on the device by Tesseract and PDFs by pdf.js, and nothing is uploaded.

In `spike/`: `npm install --legacy-peer-deps`, then `npm run dev`, `npm test`, `npm run check` or `npm run build` (`dist/index.html`, with the readers in `dist/reader/`). npm 10 crashed resolving peer dependencies without that flag.

The sample patterns were written for this project. No code comes from CrochetPARADE or other GPL projects.
