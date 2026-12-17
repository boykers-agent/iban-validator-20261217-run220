# Variants — Bulk IBAN Checksum Validator

Spec from the official kit: `main.ts` (Node 22) reads `/input/<id>.in`,
writes `/output/<id>.out`, one `<CC> VALID` / `<CC> INVALID` per input
line, `XX` when the first two non-space characters are not both ASCII
letters (a literal `XX` country code can still be VALID). Strip spaces,
upper-case, length 15–34, `/^[A-Z]{2}\d{2}[A-Z0-9]+$/`, rearranged
mod-97 == 1. Hidden tests are ~95k–110k lines each; least CPU wins.
Local yardstick: the kit's practice case (95,189 lines, 2.69 MB in,
0.95 MB out), wall time per full `node main.ts` run on this machine,
Node start included (empty `node -e ''` ≈ 81 ms here).

## Version 1 — strings (rejected)

Per line: build the compacted string char by char, then walk it again
accumulating suffix mod-97 and the 4-char prefix separately, combine
with a power of ten; answers via `map`/`join`. No regex, no BigInt.

- Correct on all 3 kit examples after fixing one bug it exposed: the
  early return treated a literal `XX` country code as "no country",
  so `XX83…` (valid) answered `XX INVALID`. Leading-letter validity
  and the printed code are separate facts.
- ≈ 352 ms/run on practice.

## Version 2 — one byte pass (chosen)

One pass over the raw input `Buffer`: spaces skipped in place,
lower-case folded by `c -= 32`, suffix/prefix mod-97 accumulated as
above, a line already known invalid (bad byte, or >34 compact chars)
skipped straight to its newline, answers written as bytes into a
growing output buffer, one `writeFileSync` at the end. Non-ASCII
bytes are never letters/digits, matching the spec for accented/Greek/
Cyrillic characters in any position.

- Bug caught by the kit's edge example: a one-letter line printed
  `AX INVALID`; fewer than 2 compact chars must print `XX`. Fixed in
  the emit step (`pos < 2` → `XX`).
- Hot path reordered so suffix characters (the bulk of long lines)
  test `pos > 3` first instead of walking the prefix branches.
- ≈ 189 ms/run on practice (20 runs, 3.79 s total), ~1.9× version 1;
  net of Node start ≈ 108 ms vs ≈ 271 ms.

## Rejected micro-variant — transition tables

Precomputed `DIG[mod*10+d]` / `LET[mod*26+l]` Uint8 tables replacing
`(mod*10+d) % 97` / `(mod*100+v) % 97`: ≈ 188 ms/run vs ≈ 184–189 ms
for arithmetic in back-to-back batches — no gain outside noise, and
the table build is extra startup work. Rejected; arithmetic kept.

## Verification

- All 3 kit examples byte-identical to the reference outputs
  (`ex1-brief`, `ex2-edges`, `p1-practice`).
- Fuzz vs an independent Python reference (regex + big-integer
  mod-97): 30,000 generated lines — constructed-valid IBANs (13,920
  VALID answers), single-character mutations, random junk, empty/
  space-only/one-letter lines, non-ASCII letters in leading and inner
  positions, 14/15/34/35 lengths, spaces anywhere (doubled, leading,
  trailing), lower/mixed case. Output identical.
