import { readAcceptLanguage } from "../utils/accept-language.util.js";
import type { AcceptLanguageEntryType } from "./parse-accept-language.type.js";

/**
 * Reads an `Accept-Language` header as language ranges, highest quality
 * first.
 *
 * Each entry is `{ tag, quality }`. Ties keep header order. Tags keep
 * their case as written. `*` is kept. A missing `q` is 1. An entry with
 * `q=0`, a bad `q` or a bad tag is left out. A tag is `*` or an RFC 7231
 * language range: one to eight letters, then zero or more `-` parts of
 * one to eight letters or digits. `q` is from 0 to 1 with at most three
 * decimal digits, and `.5` is read as `0.5`. A trailing `;` is passed
 * over. Unlike `negotiator`, `en_US`, `123` and `q=1.5` are
 * left out. Empty text returns `[]`. Nothing throws and no input is
 * mutated.
 *
 * @example
 * parseAcceptLanguage("en-US,en;q=0.9,fr;q=0.8")
 * // [{ tag: "en-US", quality: 1 }, { tag: "en", quality: 0.9 }, { tag: "fr", quality: 0.8 }]
 * parseAcceptLanguage("en;q=0") // []
 * parseAcceptLanguage("*") // [{ tag: "*", quality: 1 }]
 * @see {@link negotiateLanguage} Picks a supported tag for a header.
 */
export function parseAcceptLanguage(header: string): AcceptLanguageEntryType[] {
    return readAcceptLanguage(header, false);
}
