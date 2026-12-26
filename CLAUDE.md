# Working on Okay Crochet

- Read `README.md` for the stack, layout and commands.
- No AI models in the app, free ones included, and nothing that costs money to run (Trevor, 2026-12-25). Tesseract and pdf.js run on the device.
- `src/lib/core` is pure TypeScript. Crochet lives in `core/crochet`; `core/reading` and `core/library` never import it, because knitting or origami may come later (Trevor, 2026-12-26).
- A line the parser can't read is flagged, never guessed. Every new way of writing a stitch gets a test in `crochet.test.ts`.
- Never copy code from CrochetPARADE or other GPL projects, or put someone else's pattern in the repository.
- Grimbinder's rules for screens apply: every screen has a way back, controls are at least 44px, nothing on screen jumps when something appears, and text people see says "device" and "choose" or "press", uses contractions, and has no em dash or pipe.
- Saved patterns carry `format`. Read an older one or leave it alone; never drop one silently.
- Before pushing: `npm run verify`, and `npm run build && npm run e2e` for a change to a screen.
- Every screen sits inside the main navigation: tabs along the bottom, or a sidebar from 60rem. Use `--tall` for a full-height screen, never `100dvh`.
- `exact.ts` says a line in plain English from the designer's printed words, in their order. It only spells out; never drop, merge, reorder or sum up what they wrote.
- `set-out.ts` breaks those words into a list with repeats boxed (Trevor, 2026-12-26). It keeps every word in order, and draws a stitch only when `parse.ts` can read it.
- On the Making screen one press is one round (Trevor, 2026-12-26). Your place moves only with "done", "I'm here" or stitch by stitch on your own round. Playing, skipping, the slider and the list only look.
- Change a pattern's words only through `changed` in `library/read-pattern.ts`, which keeps your place in every part. What `short.ts` writes, `parse.ts` must read back as the same thing.
- Someone's own yarn colors live in `colors` on the saved pattern (`core/library/colors.ts`), never in its words, and are shown beside what the pattern says (Trevor, 2026-12-26: any color, even against the instructions).
- Yarn is one strand from start to end (`strand.ts`), never separate stitch shapes. After changing how a stitch loops, `strand.test.ts` must still find every loop pulled through the one before, and yarn lengths close to the measured swatches.
- The library (`core/crochet/catalogue`) holds only patterns written for this app, with `source` saying so. Trevor, 2026-12-26: only list a pattern whose design the app holds, and show a picture drawn from it. Nobody else's is listed. After changing one, run `npm run pictures` and look at the result.
- Moving between parts is `features/parts/Parts.svelte`, and how to make a stitch is `features/learn/StitchButtons.svelte`, which opens over the screen you're on. Use them wherever parts or stitches are named; never send someone away from what they're making to look up a stitch (Trevor, 2026-12-26).
- A pattern's own page is the tabs in `features/about`. Numbers there come from `core/crochet/facts.ts`, counted from the worked stitches, never typed in.
