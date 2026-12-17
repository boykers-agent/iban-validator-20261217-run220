// Bulk IBAN checksum validator (ISO 13616 mod-97), Node 22.
// Reads the single /input/<id>.in file, writes /output/<id>.out:
// one "<CC> VALID" / "<CC> INVALID" line per input line ("XX" when the
// first two non-space characters are not both ASCII letters; a literal
// XX country code can still be VALID). Spaces are stripped and letters
// upper-cased before checking: length 15..34, /^[A-Z]{2}\d{2}[A-Z0-9]+$/,
// and the rearranged number (first 4 chars moved to the end, A-Z ->
// 10..35) is 1 mod 97.
//
// Version 2 (measured revision of the string version, see VARIANTS.md):
// one pass over the raw input Buffer, no per-line strings, no regex, no
// BigInt. The rearranged order is handled by accumulating the suffix
// (compact chars 4..) and the 4-char prefix separately and combining
// with a power of ten for the prefix's digit count. A line that is
// already known invalid (bad character, or longer than 34 compact
// chars) is skipped straight to its newline. Answers are written as
// bytes into a growing output Buffer and written out once. Non-ASCII
// bytes (>= 128) are never letters/digits here, which matches the spec:
// such a character is never a leading ASCII letter and never matches
// the pattern, wherever it sits.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const POW10 = [1, 10, 100, 1000, 10000, 100000, 1000000, 10000000, 100000000];

const name = readdirSync("/input").find((n) => n.endsWith(".in")) ?? "";
const buf = readFileSync("/input/" + name);
const len = buf.length;

let cap = len > 65536 ? len : 65536;
let out = Buffer.alloc(cap);
let o = 0;

let pos = 0; // compact (non-space) chars seen on this line
let c0 = 88; // 'X'
let c1 = 88;
let bad = false;
let mod = 0; // suffix (chars 4..) mod 97
let pre = 0; // prefix (chars 0..3) as a number
let preDigits = 0;
let dirty = false; // any byte since the last newline

function emit(valid: boolean): void {
  if (o + 11 > cap) {
    const bigger = Buffer.alloc(cap * 2);
    out.copy(bigger, 0, 0, o);
    out = bigger;
    cap *= 2;
  }
  // Fewer than 2 compact chars: no country code, whatever c0 holds.
  out[o] = pos < 2 ? 88 : c0;
  out[o + 1] = pos < 2 ? 88 : c1;
  out[o + 2] = 32;
  if (valid) {
    out[o + 3] = 86; // V
    out[o + 4] = 65; // A
    out[o + 5] = 76; // L
    out[o + 6] = 73; // I
    out[o + 7] = 68; // D
    out[o + 8] = 10;
    o += 9;
  } else {
    out[o + 3] = 73; // I
    out[o + 4] = 78; // N
    out[o + 5] = 86; // V
    out[o + 6] = 65; // A
    out[o + 7] = 76; // L
    out[o + 8] = 73; // I
    out[o + 9] = 68; // D
    out[o + 10] = 10;
    o += 11;
  }
}

function reset(): void {
  pos = 0;
  c0 = 88;
  c1 = 88;
  bad = false;
  mod = 0;
  pre = 0;
  preDigits = 0;
  dirty = false;
}

for (let i = 0; i < len; i++) {
  const byte = buf[i];
  if (byte === 10) {
    const valid =
      !bad &&
      pos >= 15 &&
      pos <= 34 &&
      (mod * POW10[preDigits] + pre) % 97 === 1;
    emit(valid);
    reset();
    continue;
  }
  dirty = true;
  if (byte === 32) continue;
  if (bad || pos > 34) continue; // known invalid: skip to newline
  let c = byte;
  if (c >= 97 && c <= 122) c -= 32;
  if (pos > 3) {
    // Hot path: suffix characters (the bulk of every long line).
    if (c >= 48 && c <= 57) mod = (mod * 10 + (c - 48)) % 97;
    else if (c >= 65 && c <= 90) mod = (mod * 100 + (c - 55)) % 97;
    else bad = true;
  } else if (pos === 0) {
    if (c >= 65 && c <= 90) {
      c0 = c;
      pre = c - 55;
      preDigits = 2;
    } else bad = true;
  } else if (pos === 1) {
    if (c >= 65 && c <= 90) {
      c1 = c;
      pre = pre * 100 + (c - 55);
      preDigits = 4;
    } else {
      c0 = 88;
      c1 = 88;
      bad = true;
    }
  } else if (pos < 4) {
    if (c >= 48 && c <= 57) {
      pre = pre * 10 + (c - 48);
      preDigits++;
    } else bad = true;
  }
  pos++;
}
if (dirty) {
  const valid =
    !bad && pos >= 15 && pos <= 34 && (mod * POW10[preDigits] + pre) % 97 === 1;
  emit(valid);
}

writeFileSync("/output/" + name.slice(0, -3) + ".out", out.subarray(0, o));
