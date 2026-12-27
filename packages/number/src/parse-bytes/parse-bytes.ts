import type { ParseBytesArgumentsType } from "./parse-bytes.type.js";
import { multiplyDecimals } from "../utils/decimal.util.js";

/**
 * A number, which may group thousands with commas, then `B`, `bytes`, `kB`,
 * `KiB`, `K`, `Ki`, `kilobytes`, `kibibytes` and so on.
 */
const sizePattern =
    /^((?:[1-9]\d{0,2}(?:,\d{3})+|\d+)(?:\.\d+)?|\.\d+)\s*(?:([kmgtpe])(i?)(b?)|b|bytes?|(kilo|mega|giga|tera|peta|exa|kibi|mebi|gibi|tebi|pebi|exbi)bytes?)$/i;

/**
 * Reads a byte size as a number of bytes.
 *
 * The units are `B` or `byte`, `kB` or `kilobyte` to `EB` in steps of 1000, and
 * `KiB`, `Ki` or `kibibyte` to `EiB` in steps of 1024, in any letter case. So
 * `Mb` is read as megabytes, as people type it in size settings, not as
 * megabits. The single letters `K` to `E`, as `du`, Docker and nginx write
 * sizes, are steps of 1024. Commas may group thousands, as in `1,024 KB`; a
 * decimal comma is not read. Text without a unit, with a negative number or
 * with any other unit gives `undefined`.
 *
 * @example
 * parseBytes("1.5 MB") // 1500000
 * parseBytes("1 KiB") // 1024
 * parseBytes({ text: "4GB", binary: true }) // 4294967296
 * parseBytes("10M") // 10485760
 * @see {@link formatBytes} Writes a number of bytes.
 */
export function parseBytes(
    input: string | ParseBytesArgumentsType,
): number | undefined {
    const { text, binary = false } =
        typeof input === "string" ? { text: input } : input;
    const match = sizePattern.exec(text.trim());
    if (match === null) return undefined;

    const [, amount = "", letter = "", marker = "", unit = "", word = ""] =
        match;
    const prefix = (letter || word).charAt(0).toLowerCase();
    const power = prefix === "" ? 0 : "kmgtpe".indexOf(prefix) + 1;
    const isBinary =
        binary ||
        marker !== "" ||
        (letter !== "" && unit === "") ||
        word.toLowerCase().endsWith("bi");
    const step = isBinary ? 1024 : 1000;

    return multiplyDecimals(Number(amount.replaceAll(",", "")), step ** power);
}
