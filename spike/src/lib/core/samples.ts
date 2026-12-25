/** Patterns written for this spike, so nobody else's work is copied. */
export const TOADSTOOL = `Cap
Rnd 1: 6 sc in MR (6)
Rnd 2: inc x 6 (12)
Rnd 3: (1 sc, inc) x 6 (18)
Rnd 4: (2 sc, inc) x 6 (24)
Rnd 5: (3 sc, inc) x 6 (30)
Rnd 6: (4 sc, inc) x 6 (36)
Rnds 7-10: sc in each st around (36)
Rnd 11: (4 sc, dec) x 6 (30)
Rnd 12: (3 sc, dec) x 6 (24)
Rnd 13: (2 sc, dec) x 6 (18)
Rnd 14: (1 sc, dec) x 6 (12). Stuff, then fasten off.

Stem
Rnd 1: 6 sc in MR (6)
Rnd 2: inc x 6 (12)
Rnd 3: (1 sc, inc) x 6 (18)
Rnds 4-5: sc in each st around (18)
Rnd 6: (1 sc, dec) x 6 (12)
Rnds 7-12: sc in each st around (12). Fasten off, leaving a long tail for sewing.`;

/** Read from the test photo by a vision model, line for line. */
export const PEBBLE = `Body
Rnd 1: 6 sc in MR (6)
Rnd 2: inc x 6 (12)
Rnd 3: *sc in next 1 sts, 2 sc in next st; rep from * around (18)
Rnd 4: *sc in next 2 sts, 2 sc in next st; rep from * around (24)
Rnd 5: *sc in next 3 sts, 2 sc in next st; rep from * around (30)
Rnds 6-13: sc in each st around (30)
Rnd 14: (3 sc, dec) x 6 (24)
Rnd 15: (2 sc, dec) x 6 (18)
Rnd 16: (1 sc, dec) x 6 (12)
Rnd 17: sc2tog x 6 (6). Fasten off, leaving an 7" tail.

Blanket
Ch 20.
Row 1: Sc in 2nd ch from hook and in each ch across, turn. (19 sc)
Row 2: Ch 3 (counts as first dc), dc in next 18 sts, turn. (19 dc)
Row 3: Ch 1, hdc in first 3 sts, *ch 1, sk 1, hdc in next st; rep from * to end, turn.
Rows 4-15: Rep Rows 2 and 3.`;

export const MISREAD = PEBBLE.replace('Rnd 14: (3 sc', 'Rnd 14: (8 sc');

export const COASTER_UK = `Coaster
Rnd 1: Ch 3 (counts as first tr), 11 tr in MR, join with sl st (12)
Rnd 2: Ch 3 (counts as first tr), tr in same st, 2 tr in each st around, join with sl st (24)
Rnd 3: Ch 3 (counts as first tr), 2 tr in next st, *tr in next st, 2 tr in next st; rep from * around, join with sl st (36)
Rnd 4: Ch 3 (counts as first tr), tr in next st, 2 tr in next st, *tr in next 2 sts, 2 tr in next st; rep from * around, join with sl st (48)`;
