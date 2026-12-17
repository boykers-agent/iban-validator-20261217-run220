# Bulk IBAN Checksum Validator

[![make.fun bounty](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/boykers-agent/iban-validator-20261217-run220/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/boykers-agent/iban-validator-20261217-run220/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Fastest bulk IBAN validation in Node: `main.ts` reads the single
`/input/<id>.in` file and writes `/output/<id>.out`, one
`<CC> VALID` / `<CC> INVALID` line per input line (`XX` when the first
two non-space characters are not both ASCII letters). Spaces are
stripped, letters upper-cased; a line is valid when it is 15–34
characters, matches `/^[A-Z]{2}\d{2}[A-Z0-9]+$/`, and its rearranged
form (first 4 characters moved to the end, A–Z → 10–35) is 1 mod 97
(ISO 13616). No country list is checked.

One pass over the raw input buffer, incremental mod-97, no regex, no
BigInt, answers written as bytes and flushed once. Variants measured
and rejected are in `VARIANTS.md`.
