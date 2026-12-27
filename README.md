# Okay Crochet

Turns crochet patterns into plain English, walks you through them one stitch at a time, and shows the piece growing in 3D. For crochet.trevorgoldsmith.dev.

SvelteKit as a static app, Svelte 5, TypeScript, Threlte and Three.js, on one Cloudflare Worker, set up like [Grimbinder](https://github.com/Phauks/Grimbinder).

- **No AI, and nothing to pay.** Photos are read on the device by Tesseract, PDFs by pdf.js. Nothing is uploaded.
- **Patterns are saved on the device**, in IndexedDB, with corrections and your place.
- **A library to search**, with favorites and categories of your own. Its patterns were written for this app. Every pattern shows its finished piece, drawn from its own stitches.
- **The camera checks each photo** for blur, glare, darkness and distance before it's read, on the device.
- **Making works like a music player.** Play shows a round being made and the skip buttons, slider and list look around. One press says a round is done, because hands are full of yarn in between. The screen stays on.
- **Granny squares, bobbles, puffs and popcorns** are read, explained and shown in 3D, corners, holes and bumps included.
- **Post stitches and ribbing** (FPdc, BPdc and the like) are read, explained and drawn around the post of the stitch below.
- **Parts come together in 3D**, one finishing step at a time, in the places the pattern's words give. It says when to put the stuffing in, before the opening gets small.
- **Patterns in several sizes** ask which one you're making. The instructions, counts, yarn and 3D piece follow, and so do choices such as "Option 1" and "Option 2".
- **A gauge check** compares a swatch you've measured with the pattern's, says whether it'll come out too big or small, and gives each part's size in your own stitches.
- **Any line can be changed at any time**, even mid-piece. The counts, the words, the 3D piece and your place follow. The words as they first arrived are kept.
- **Any yarn can be any color**, for the whole pattern, one part, or from any round on, whatever the pattern says. The choice is kept beside the pattern's words, never in them.
- **Plain English or abbreviations**, switched anywhere. Both are worked out from the same data.
- **Links go through this app's own Worker** (`worker/link.ts`), because a browser may not read another site. It passes the page along and keeps nothing; the pattern is found on the device.
- **It works offline** once it has been opened. The photo and PDF reader (about 8 MB) is stored the first time it's used.

```
src/lib/core/            pure TypeScript, no Svelte or DOM (ESLint enforces it)
  reading/               photos and words on a page back into lines, for any craft
  library/               a saved pattern, your colors for it, and searching
  crochet/               everything that knows crochet
    parse.ts             written instructions to data (US and UK terms)
    sizes.ts             settles a pattern written for several sizes or options for the ones chosen
    gauge.ts             reads a pattern's gauge and compares a swatch with it
    work.ts              works each stitch and checks the counts
    english.ts           data to plain English
    shape.ts             where every stitch sits in 3D
    strand.ts            the one length of yarn that runs through them all, loop by loop
    amount.ts            how much yarn a pattern takes, from the length of that strand
    join.ts              which part goes where in each finishing step, from its words
    filling.ts           when a part gets its stuffing
    yarn.ts              which yarn each row is in, and the colour to draw it, from the pattern's words
    catalogue/           the patterns that come with the app, and links to free ones elsewhere
    lessons.ts           how to make each stitch and simple fabric, with a practice piece
src/lib/features/        the screens
src/routes/              their addresses
src/service-worker.ts    keeps the app on the device
worker/                  answers addresses that aren't a file
```

## Commands

`npm install`, then `npm run dev`. `npm run verify` runs the type check, lint and unit tests. `npm run build` and then `npm run e2e` runs the browser tests against the build.

`npm run pictures` draws the finished pieces in `static/finished` again, after a change to a pattern in `catalogue/own.ts` or to how stitches are drawn. Add ids to draw only those.

The library, sample and practice patterns were written for this project. No code comes from CrochetPARADE or other GPL projects.
