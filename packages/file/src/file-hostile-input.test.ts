import { describe, expect, it } from "vitest";
import {
    detectFileType,
    getImageDimensions,
    matchesFileAccept,
    splitFileName,
} from "./index.js";

/** Files made to be slow to read: each call must finish in time. */

const size = 1_000_000;

/** `start`, then `unit` repeated up to about a million bytes. */
function repeat(start: string, unit: string): Uint8Array {
    const text = start + unit.repeat(Math.ceil(size / unit.length));

    return Uint8Array.from(text, (character) => character.charCodeAt(0));
}

const files: [string, Uint8Array][] = [
    ["JPEG fill bytes", repeat("\xff\xd8", "\xff")],
    ["JPEG empty segments", repeat("\xff\xd8", "\xff\xe0\0\x02")],
    ["ZIP header starts", repeat("PK\x03\x04", "P")],
    ["ZIP headers", repeat("", `PK\x03\x04${"\0".repeat(26)}`)],
    ["ZIP closing records", repeat("PK\x03\x04", "PK\x05\x06")],
    ["empty boxes", repeat("\0\0\0\x0cftypheic", "\0\0\0\x08free")],
    ["SVG comments", repeat("", "<!---->")],
    ["SVG declarations", repeat("", "<!a>")],
    ["SVG open declarations", repeat("", "<!a[")],
    ["SVG spaces", repeat("<svg", " ")],
    ["SVG attributes", repeat("<svg", ' a="b"')],
    ["SVG long name", repeat("<svg ", "a")],
    ["SVG long length", repeat('<svg width="', "1")],
    ["PNG chunks", repeat("\x89PNG\r\n\x1a\n\0\0\0\0IHDR\0\0\0\0", "\0")],
    ["JPEG stray bytes", repeat("\xff\xd8\xff\xfe\0\x02", "a")],
    [
        "OLE2 chain that loops",
        repeat(`\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1${"\0".repeat(22)}\x09`, "\0"),
    ],
    ["TIFF", repeat("II*\0\x08\0\0\0\xff\xff", "\0")],
];

describe("hostile input", () => {
    it.each(files)("reads %s in time", (_, file) => {
        const start = performance.now();
        detectFileType(file);
        getImageDimensions(file);

        expect(performance.now() - start).toBeLessThan(1000);
    });

    it("reads long names and lists in time", () => {
        const text = ". ,/".repeat(size / 4);
        const start = performance.now();
        splitFileName(text);
        matchesFileAccept({ name: text, mimeType: text, accept: text });

        expect(performance.now() - start).toBeLessThan(2000);
    });
});
